import { Building, PanelType, PlacedPanel, RoofCell, PanelOrientation } from '../types';
import { SIMULATION_ASSUMPTIONS } from '../config/assumptions';
import { estimatePanelYield, PanelYieldContext, type PanelFootprint } from '../calculations/yieldModel';
import { fitsOneSlope, getRoofPlanes, installedTiltAt, slopeGrid } from '../simulation/roofShape';

export interface PlacementCandidate {
  localX: number;
  localZ: number;
  width: number;
  length: number;
  orientation: PanelOrientation;
  exposureScore: number;
  coveredCellsCount: number;
  /** The panel seen from above. */
  footprint: PanelFootprint;
  tiltDegrees: number;
}

export interface PlacementResult {
  panels: PlacedPanel[];
  maxPossiblePanels: number;
  chosenOrientation: PanelOrientation;
  totalCapacityKW: number;
  averageExposureScore: number;
}

/**
 * Checks if a candidate panel box intersects with any roof obstacle (including buffer margin).
 */
function isPanelBlockedByObstacles(
  candidateMinX: number,
  candidateMaxX: number,
  candidateMinZ: number,
  candidateMaxZ: number,
  building: Building,
  buffer: number = SIMULATION_ASSUMPTIONS.obstacleBufferMargin
): boolean {
  for (const obs of building.roofObstacles) {
    const obsMinX = obs.relX - obs.width / 2 - buffer;
    const obsMaxX = obs.relX + obs.width / 2 + buffer;
    const obsMinZ = obs.relZ - obs.length / 2 - buffer;
    const obsMaxZ = obs.relZ + obs.length / 2 + buffer;

    // AABB intersection test
    const overlaps =
      candidateMinX < obsMaxX &&
      candidateMaxX > obsMinX &&
      candidateMinZ < obsMaxZ &&
      candidateMaxZ > obsMinZ;

    if (overlaps) return true;
  }
  return false;
}

/**
 * Computes average exposure score for cells covered by a candidate panel.
 * If any covered cell is an obstacle or classified as poor, rejects candidate.
 */
function evaluatePanelExposure(
  candidateMinX: number,
  candidateMaxX: number,
  candidateMinZ: number,
  candidateMaxZ: number,
  cells: RoofCell[]
): { isValid: boolean; avgExposure: number; count: number } {
  let sumExposure = 0;
  let count = 0;

  for (const cell of cells) {
    if (
      cell.localX >= candidateMinX &&
      cell.localX <= candidateMaxX &&
      cell.localZ >= candidateMinZ &&
      cell.localZ <= candidateMaxZ
    ) {
      if (cell.classification === 'obstacle' || cell.exposureScore < SIMULATION_ASSUMPTIONS.minimumViableExposureScore) {
        return { isValid: false, avgExposure: 0, count: 0 };
      }
      sumExposure += cell.exposureScore;
      count++;
    }
  }

  // If no cells are found under panel, fallback check
  if (count === 0) return { isValid: false, avgExposure: 0, count: 0 };

  const avgExposure = sumExposure / count;
  return { isValid: true, avgExposure, count };
}

/**
 * Generates all valid candidate panel slots for a given orientation.
 */
function generateCandidatesForOrientation(
  building: Building,
  cells: RoofCell[],
  panelType: PanelType,
  orientation: PanelOrientation
): PlacementCandidate[] {
  const panelW = orientation === 'portrait' ? panelType.width : panelType.length;
  const panelL = orientation === 'portrait' ? panelType.length : panelType.width;

  const margin = SIMULATION_ASSUMPTIONS.roofEdgeMargin;
  const gapX = SIMULATION_ASSUMPTIONS.panelSpacingX;
  const gapZ = SIMULATION_ASSUMPTIONS.panelSpacingZ;

  const usableMinX = -building.width / 2 + margin;
  const usableMaxX = building.width / 2 - margin;
  const usableMinZ = -building.length / 2 + margin;
  const usableMaxZ = building.length / 2 - margin;

  const candidates: PlacementCandidate[] = [];

  // Flat roofs: one grid from the corner. Sloped roofs: a grid on each slope.
  const spots: { x: number; z: number; width: number; length: number }[] = [];
  if (getRoofPlanes(building).length > 0) {
    spots.push(...slopeGrid(building, panelW, panelL, gapX, gapZ, margin));
  } else {
    for (let z = usableMinZ; z + panelL <= usableMaxZ + 0.01; z += panelL + gapZ) {
      for (let x = usableMinX; x + panelW <= usableMaxX + 0.01; x += panelW + gapX) {
        spots.push({ x: (x + (x + panelW)) / 2, z: (z + (z + panelL)) / 2, width: panelW, length: panelL });
      }
    }
  }

  for (const { x: centerX, z: centerZ, width, length } of spots) {
    const minX = centerX - width / 2;
    const maxX = centerX + width / 2;
    const minZ = centerZ - length / 2;
    const maxZ = centerZ + length / 2;
    if (!fitsOneSlope(building, { minX, maxX, minZ, maxZ }, margin)) continue;

    // 1. Check obstacle bounding boxes
    if (isPanelBlockedByObstacles(minX, maxX, minZ, maxZ, building)) {
      continue;
    }

    // 2. Check solar exposure over covered cells
    const { isValid, avgExposure, count } = evaluatePanelExposure(minX, maxX, minZ, maxZ, cells);
    if (!isValid) {
      continue;
    }

    candidates.push({
      localX: centerX,
      localZ: centerZ,
      width: panelW,
      length: panelL,
      orientation,
      exposureScore: Math.round(avgExposure * 100) / 100,
      coveredCellsCount: count,
      footprint: { minX, maxX, minZ, maxZ },
      tiltDegrees: installedTiltAt(building, centerX, centerZ),
    });
  }

  // Sort candidates by highest solar exposure first (greedy optimal ranking)
  candidates.sort((a, b) => b.exposureScore - a.exposureScore);

  return candidates;
}

export interface PlacementCandidateSets {
  portrait: PlacementCandidate[];
  landscape: PlacementCandidate[];
}

/**
 * Generates the ranked candidate slots for both orientations (roof setbacks, obstacle buffers
 * and exposure filtering applied). Each list is sorted best-exposure first.
 */
export function generatePlacementCandidates(
  building: Building,
  cells: RoofCell[],
  panelType: PanelType
): PlacementCandidateSets {
  return {
    portrait: generateCandidatesForOrientation(building, cells, panelType, 'portrait'),
    landscape: generateCandidatesForOrientation(building, cells, panelType, 'landscape'),
  };
}

/**
 * Chooses the orientation (and its ranked candidate list) that placeSolarPanels uses for a
 * given target count. Exported so sizing logic can evaluate exactly the layout that will be placed.
 */
export function selectPlacementOrientation(
  sets: PlacementCandidateSets,
  targetPanelCount?: number,
  preferredOrientation?: PanelOrientation
): { orientation: PanelOrientation; candidates: PlacementCandidate[] } {
  const portraitCandidates = sets.portrait;
  const landscapeCandidates = sets.landscape;
  if (preferredOrientation) {
    return {
      orientation: preferredOrientation,
      candidates: preferredOrientation === 'landscape' ? landscapeCandidates : portraitCandidates,
    };
  }
  // If target count is specified, choose orientation that achieves target with higher average exposure.
  // Otherwise, choose orientation that fits more total panels.
  if (targetPanelCount !== undefined) {
    const portraitMeetsTarget = portraitCandidates.length >= targetPanelCount;
    const landscapeMeetsTarget = landscapeCandidates.length >= targetPanelCount;

    if (landscapeMeetsTarget && !portraitMeetsTarget) {
      return { orientation: 'landscape', candidates: landscapeCandidates };
    }
    if (portraitMeetsTarget && !landscapeMeetsTarget) {
      return { orientation: 'portrait', candidates: portraitCandidates };
    }
    // Both meet target or neither does: compare average exposure of top target panels
    const count = Math.min(targetPanelCount, Math.min(portraitCandidates.length, landscapeCandidates.length));
    const avgP = portraitCandidates.slice(0, count).reduce((sum, c) => sum + c.exposureScore, 0) / (count || 1);
    const avgL = landscapeCandidates.slice(0, count).reduce((sum, c) => sum + c.exposureScore, 0) / (count || 1);
    return avgL > avgP
      ? { orientation: 'landscape', candidates: landscapeCandidates }
      : { orientation: 'portrait', candidates: portraitCandidates };
  }
  return landscapeCandidates.length > portraitCandidates.length
    ? { orientation: 'landscape', candidates: landscapeCandidates }
    : { orientation: 'portrait', candidates: portraitCandidates };
}

/** Canonical yield of a candidate slot (same function as manual placement), or null without analysis. */
export function estimateCandidateYield(
  cand: PlacementCandidate,
  panelType: PanelType,
  yieldContext?: PanelYieldContext | null
) {
  return yieldContext
    ? estimatePanelYield(
        {
          footprint: cand.footprint,
          ratedPowerW: panelType.wattage,
          tiltDeg: cand.tiltDegrees,
        },
        yieldContext
      )
    : null;
}

/**
 * Automatically places solar panels on the rooftop.
 * Compares portrait and landscape layouts, and clamps to targetPanelCount if specified.
 */
export function placeSolarPanels(
  building: Building,
  cells: RoofCell[],
  panelType: PanelType,
  targetPanelCount?: number,
  preferredOrientation?: PanelOrientation,
  yieldContext?: PanelYieldContext | null
): PlacementResult {
  const { orientation: chosenOrientation, candidates } = selectPlacementOrientation(
    generatePlacementCandidates(building, cells, panelType),
    targetPanelCount,
    preferredOrientation
  );

  const maxPossiblePanels = candidates.length;
  const countToPlace = targetPanelCount !== undefined
    ? Math.min(targetPanelCount, maxPossiblePanels)
    : maxPossiblePanels;

  const selectedCandidates = candidates.slice(0, countToPlace);

  const placedPanels: PlacedPanel[] = selectedCandidates.map((cand, index) => {
    // Canonical yield model (same function as manual placement). Without an annual irradiance
    // analysis the yield is left undefined rather than estimated from a fixed sun-hours figure.
    const yieldResult = estimateCandidateYield(cand, panelType, yieldContext);
    return {
      id: `panel-${building.id}-${index + 1}`,
      gridCol: index,
      gridRow: 0,
      localX: cand.localX,
      localZ: cand.localZ,
      width: cand.width,
      length: cand.length,
      orientation: cand.orientation,
      tiltDegrees: cand.tiltDegrees,
      wattage: panelType.wattage,
      exposureScore: cand.exposureScore,
      ...(yieldResult
        ? {
            annualKWh: yieldResult.annualKWh,
            monthlyKWh: yieldResult.monthlyKWh,
            unshadedAnnualKWh: yieldResult.unshadedAnnualKWh,
            unshadedMonthlyKWh: yieldResult.unshadedMonthlyKWh,
            yieldBasis: yieldResult.basis,
            yieldModelVersion: yieldResult.yieldModelVersion,
          }
        : {}),
    };
  });

  const totalCapacityKW = Math.round((placedPanels.length * panelType.wattage) / 10) / 100;
  const averageExposureScore = placedPanels.length > 0
    ? Math.round((placedPanels.reduce((sum, p) => sum + p.exposureScore, 0) / placedPanels.length) * 100) / 100
    : 0;

  return {
    panels: placedPanels,
    maxPossiblePanels,
    chosenOrientation,
    totalCapacityKW,
    averageExposureScore,
  };
}
