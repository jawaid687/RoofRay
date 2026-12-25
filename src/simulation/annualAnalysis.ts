/**
 * Annual Solar Analysis Engine.
 * Pure TypeScript implementation with zero Three.js or React imports.
 *
 * Samples 12 representative days across daylight hours at 30-minute steps,
 * weights by clear-sky irradiance and cosine of incidence angle,
 * and computes per-cell annual and monthly exposure % and kWh/m². (PRD FR-6)
 * Also records, location-level and unshaded, the monthly beam/diffuse split, the clear-sky
 * horizontal beam, the glass-angle weighted beam (Martin–Ruiz) and each sample's hour and
 * irradiance, which the yield model uses for the beam/diffuse decomposition of NASA all-sky data,
 * the glass-angle and the module-temperature factors.
 *
 * Shading model of the clear-sky cell values (monthlyKWhPerM2, exposure scores): a sample whose
 * sun ray is blocked keeps the full isotropic diffuse; the cell values do NOT include the sky-view
 * loss. The sky-view factor (E4, skyViewFactor.ts) is computed once per cell, time-independent,
 * and stored on each cell; the yield model applies it to the diffuse component.
 */

import { Building, RoofCell, CellExposureClassification, SolarAnalysisResult } from '../types';
import { SIMULATION_ASSUMPTIONS } from '../config/assumptions';
import { calculateNOAASunPosition } from './sunPosition';
import { calculateClearSkyIrradiance, getDayOfYear } from './clearSky';
import { buildNeighborhoodOccluders, intersectRayBox, occludersAbove, OccluderBox } from './shadowRaycaster';
import { getRoofAreaM2, getRoofPlanes, roofPlaneAt } from './roofShape';
import { getEquatorFacingAzimuthDeg } from './panelOrientation';
import { martinRuizBeamIam } from '../calculations/moduleLosses';
import { buildSkyViewRaySet, computeSkyViewFactors } from './skyViewFactor';

/**
 * Version of the analysis output shape. Part of the in-memory cache key so an output without the
 * fields a newer yield model needs is never served from the cache. v2 (E3) added the beam/diffuse
 * split, the glass-angle weighted beam and the per-sample hours and irradiance. v3 (E4) added the
 * per-cell sky-view factor, the per-cell monthly beam fraction and the monthly clear-sky horizontal beam.
 */
export const ANNUAL_ANALYSIS_VERSION = 3;

/** The daylight samples of one representative day (sun above the horizon), in time order. */
export interface AnnualMonthSamples {
  /** Local clock hour of each sample (decimal hours, e.g. 12.5). */
  hours: number[];
  /** Unshaded clear-sky plane-of-array irradiance of each sample (W/m²). */
  unshadedPoaWPerM2: number[];
  /** Clear-sky beam plane-of-array irradiance of each sample (W/m²). */
  beamPoaWPerM2: number[];
  /** Cosine of the angle of incidence on the panel plane (0 when the sun is behind it). */
  cosIncidence: number[];
}

export interface AnnualCellResult {
  gridX: number;
  gridZ: number;
  localX: number;
  localZ: number;
  worldX: number;
  worldY: number;
  worldZ: number;
  annualExposureScore: number;    // 0.0 to 1.0 (unshaded weighted / potential weighted)
  annualKWhPerM2: number;         // Total kWh/m² per year
  monthlyKWhPerM2: number[];      // 12 monthly totals (Jan to Dec) in kWh/m²
  classification: CellExposureClassification;
  isObstacle: boolean;
  /**
   * Per month: share of the month's clear-sky beam POA that reaches this cell (sun ray unblocked),
   * Σ unblocked beam / Σ beam, 0..1; exactly 1 when no sample is blocked; 0 for obstacle cells.
   */
  monthlyBeamFraction: number[];
  /** Sky-view factor for isotropic diffuse, 0..1 (1 = unobstructed; 0 for obstacle cells). See skyViewFactor.ts. */
  skyViewFactor: number;
}

export interface AnnualAnalysisOutput {
  buildingId: string;
  cacheKey: string;
  executionTimeMs: number;
  totalSamples: number;
  totalCells: number;
  cells: AnnualCellResult[];
  averageAnnualExposure: number;  // 0.0 to 1.0
  averageAnnualKWhPerM2: number;  // Average annual insolation across roof
  monthlyAveragesKWhPerM2: number[]; // 12-month average kWh/m²
  excellentArea: number;          // m²
  goodArea: number;               // m²
  poorArea: number;               // m²
  obstacleArea: number;           // m²
  recommendedArea: number;        // m²
  totalRoofArea: number;          // m²
  // Inputs and location-level irradiance consumed by the canonical yield model
  latitude: number;
  longitude: number;
  panelTiltDeg: number;           // Plane-of-array tilt the analysis was run at
  panelAzimuthDeg: number;        // Plane-of-array azimuth the analysis was run at
  /** Unshaded clear-sky POA irradiation per month (kWh/m²/month), identical for every non-obstacle cell. */
  monthlyUnshadedPoaKWhPerM2: number[];
  /** Clear-sky global HORIZONTAL irradiation per month from the same model (kWh/m²/month). */
  monthlyClearSkyGhiKWhPerM2: number[];
  /** Clear-sky BEAM irradiation on the HORIZONTAL per month (kWh/m²/month), for the transposition ratio R_b. */
  monthlyClearSkyBeamHorizontalKWhPerM2: number[];
  /** Number of rays of the sky-view factor ray set (skyViewFactor.ts). */
  skyViewRayCount: number;
  /** Unshaded clear-sky BEAM plane-of-array irradiation per month (kWh/m²/month). */
  monthlyClearSkyBeamPoaKWhPerM2: number[];
  /** Clear-sky isotropic DIFFUSE plane-of-array irradiation per month (kWh/m²/month). Shaded samples keep all of it. */
  monthlyClearSkyDiffusePoaKWhPerM2: number[];
  /** Σ beam × Martin–Ruiz IAM_b(θ) per month at a_r = iamAngularLossCoefficient (kWh/m²/month). */
  monthlyBeamIamWeightedPoaKWhPerM2: number[];
  /** a_r used for monthlyBeamIamWeightedPoaKWhPerM2. */
  iamAngularLossCoefficient: number;
  /** Daylight samples of each month's representative day (12 entries), for the temperature model. */
  monthlySamples: AnnualMonthSamples[];
  /**
   * Sloped roofs only: the analysis of each slope at its own tilt and azimuth, with its own cells.
   * The fields above then describe the slope that gets the most sun, except the cells, areas and
   * averages, which cover the whole roof; exposure scores compare every cell with that best slope.
   */
  planes?: AnnualAnalysisOutput[];
}

export interface AnnualAnalysisParams {
  targetBuilding: Building;
  allBuildings: readonly Building[];
  cells: readonly RoofCell[];
  latitude: number;
  longitude: number;
  timezone: string;
  panelTiltDeg?: number;
  panelAzimuthDeg?: number;
  year?: number;
  onProgress?: (progress: number) => void;
  shouldCancel?: () => boolean;
}

// In-memory cache for annual analysis results (PRD FR-6.4)
const annualAnalysisCache = new Map<string, AnnualAnalysisOutput>();

export function getAnnualAnalysisCacheKey(
  buildingId: string,
  latitude: number,
  longitude: number,
  tiltDeg: number,
  azimuthDeg: number,
  year: number,
  timezone: string
): string {
  // The timezone is part of the key: sample times are local clock hours, which the temperature
  // model's daily cycle (peak 15:00 local) uses.
  return `v${ANNUAL_ANALYSIS_VERSION}_${buildingId}_${latitude.toFixed(3)}_${longitude.toFixed(3)}_${tiltDeg.toFixed(1)}_${azimuthDeg.toFixed(1)}_${year}_${timezone}`;
}

export function clearAnnualAnalysisCache(): void {
  annualAnalysisCache.clear();
}

/**
 * The yearly analysis of a roof. Flat roofs: at the given panel tilt and azimuth. Sloped roofs: one
 * analysis per slope, at the slope's own tilt and azimuth (panels lie flush), joined into one result.
 */
export function runAnnualAnalysisSync(params: AnnualAnalysisParams): AnnualAnalysisOutput {
  const { targetBuilding, cells, latitude, longitude, timezone, year = 2026, onProgress } = params;
  const slopes = getRoofPlanes(targetBuilding);
  const {
    panelTiltDeg = Math.min(45, Math.max(10, Math.abs(latitude))),
    panelAzimuthDeg = getEquatorFacingAzimuthDeg(latitude), // Face equator (canonical policy)
  } = params;
  const cacheKey = getAnnualAnalysisCacheKey(targetBuilding.id, latitude, longitude, panelTiltDeg, panelAzimuthDeg, year, timezone);
  const cached = annualAnalysisCache.get(cacheKey);
  if (cached) {
    onProgress?.(100);
    return cached;
  }

  let output: AnnualAnalysisOutput;
  if (slopes.length === 0) {
    output = analyzePlane({ ...params, panelTiltDeg, panelAzimuthDeg });
  } else {
    const slopeOf = cells.map((c) => roofPlaneAt(targetBuilding, c.localX, c.localZ));
    const used = slopes.map((slope, i) => ({ slope, cells: cells.filter((_, k) => slopeOf[k] === i) })).filter((s) => s.cells.length > 0);
    const planes = used.map(({ slope, cells: own }, i) =>
      analyzePlane({
        ...params,
        cells: own,
        panelTiltDeg: slope.tiltDeg,
        panelAzimuthDeg: slope.azimuthDeg,
        onProgress: (p) => onProgress?.(Math.round((i * 100 + p) / used.length)),
      })
    );
    output = joinPlanes(planes, targetBuilding, cells);
  }
  output = { ...output, cacheKey };
  annualAnalysisCache.set(cacheKey, output);
  return output;
}

const sumOf = (values: readonly number[]) => values.reduce((a, b) => a + b, 0);
const slopeStretch = (tiltDeg: number) => 1 / Math.cos((tiltDeg * Math.PI) / 180);

/** One result for a roof with several slopes (see AnnualAnalysisOutput.planes). */
function joinPlanes(planes: AnnualAnalysisOutput[], building: Building, cells: readonly RoofCell[]): AnnualAnalysisOutput {
  const best = planes.reduce((a, b) => (sumOf(b.monthlyUnshadedPoaKWhPerM2) > sumOf(a.monthlyUnshadedPoaKWhPerM2) ? b : a));
  const potential = sumOf(best.monthlyUnshadedPoaKWhPerM2);
  const totalRoofArea = getRoofAreaM2(building);
  const totalStretch = sumOf(planes.map((p) => p.cells.length * slopeStretch(p.panelTiltDeg)));

  const areas = { excellent: 0, good: 0, poor: 0, obstacle: 0 };
  const placed = new Map<string, AnnualCellResult>();
  let openArea = 0;
  let received = 0;
  const monthly = new Array(12).fill(0);
  for (const plane of planes) {
    // Every cell stands for its share of the sloped surface
    const cellArea = (totalRoofArea * slopeStretch(plane.panelTiltDeg)) / totalStretch;
    for (const cell of plane.cells) {
      const score = cell.isObstacle || potential <= 0 ? 0 : clamp(cell.annualKWhPerM2 / potential, 0, 1);
      const annualExposureScore = score > 0.9995 ? 1 : Math.round(score * 1000) / 1000;
      const classification: CellExposureClassification = cell.isObstacle
        ? 'obstacle'
        : score >= SIMULATION_ASSUMPTIONS.excellentExposureThreshold ? 'excellent'
        : score >= SIMULATION_ASSUMPTIONS.goodExposureThreshold ? 'good'
        : 'poor';
      areas[classification] += cellArea;
      if (!cell.isObstacle) {
        openArea += cellArea;
        received += cell.annualKWhPerM2 * cellArea;
        cell.monthlyKWhPerM2.forEach((v, m) => (monthly[m] += v * cellArea));
      }
      placed.set(`${cell.gridX},${cell.gridZ}`, { ...cell, annualExposureScore, classification });
    }
  }
  const tenth = (v: number) => Math.round(v * 10) / 10;
  const average = openArea > 0 ? received / openArea : 0;
  return {
    ...best,
    executionTimeMs: sumOf(planes.map((p) => p.executionTimeMs)),
    totalCells: cells.length,
    cells: cells.map((c) => placed.get(`${c.gridX},${c.gridZ}`)!),
    averageAnnualExposure: potential > 0 ? Math.round(clamp(average / potential, 0, 1) * 1000) / 1000 : 0,
    averageAnnualKWhPerM2: tenth(average),
    monthlyAveragesKWhPerM2: monthly.map((v) => (openArea > 0 ? tenth(v / openArea) : 0)),
    excellentArea: tenth(areas.excellent),
    goodArea: tenth(areas.good),
    poorArea: tenth(areas.poor),
    obstacleArea: tenth(areas.obstacle),
    recommendedArea: tenth(areas.excellent + areas.good),
    totalRoofArea: tenth(totalRoofArea),
    planes,
  };
}

/**
 * Executes annual solar irradiance and shading integration across 12 representative days for one
 * plane. Pure, high-performance algorithm using typed arrays and zero inner-loop heap allocations.
 */
function analyzePlane(params: AnnualAnalysisParams & { panelTiltDeg: number; panelAzimuthDeg: number }): AnnualAnalysisOutput {
  const startTime = performance.now();

  const {
    targetBuilding,
    allBuildings,
    cells,
    latitude,
    longitude,
    timezone,
    panelTiltDeg,
    panelAzimuthDeg,
    year = 2026,
    onProgress,
    shouldCancel,
  } = params;

  // Occluder bounds in single precision, like the cell origins they are compared with
  const lowest = cells.reduce((low, c) => Math.min(low, c.worldY), Infinity);
  const occluders: OccluderBox[] = occludersAbove(buildNeighborhoodOccluders(allBuildings, targetBuilding.id), lowest).map((o) => ({
    ...o,
    minX: Math.fround(o.minX),
    minY: Math.fround(o.minY),
    minZ: Math.fround(o.minZ),
    maxX: Math.fround(o.maxX),
    maxY: Math.fround(o.maxY),
    maxZ: Math.fround(o.maxZ),
  }));
  const numOccluders = occluders.length;

  const numCells = cells.length;
  // Flatten cell origins elevated 0.08m above roof plane
  const cellCoords = new Float32Array(numCells * 3);
  const isObstacleCell = new Uint8Array(numCells);

  for (let i = 0; i < numCells; i++) {
    cellCoords[i * 3 + 0] = cells[i].worldX;
    cellCoords[i * 3 + 1] = cells[i].worldY + 0.08;
    cellCoords[i * 3 + 2] = cells[i].worldZ;
    isObstacleCell[i] = cells[i].classification === 'obstacle' ? 1 : 0;
  }

  // Pre-allocate energy accumulation buffers (in kWh/m²)
  const receivedEnergyPerCell = new Float64Array(numCells);
  const potentialEnergyPerCell = new Float64Array(numCells);
  // 12 months x numCells
  const monthlyReceivedPerCell = new Float32Array(12 * numCells);
  // 12 months x numCells: clear-sky beam POA that reaches the cell (summed in the same order as
  // monthlyBeamPoa, so a never-blocked cell has exactly the location's sum)
  const monthlyUnblockedBeamPerCell = new Float64Array(12 * numCells);
  // Location-level monthly sums (kWh/m²/month), independent of shading
  const monthlyUnshadedPoa = new Float64Array(12);
  const monthlyClearSkyGhi = new Float64Array(12);
  const monthlyBeamPoa = new Float64Array(12);
  const monthlyBeamHorizontal = new Float64Array(12);
  const monthlyDiffusePoa = new Float64Array(12);
  const monthlyBeamIamPoa = new Float64Array(12);
  const aR = SIMULATION_ASSUMPTIONS.iamAngularLossCoefficient;
  const monthlySamples: AnnualMonthSamples[] = [];

  // 12 Representative days (15th of each month) with respective month day counts
  const daysInMonth = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  let totalSamplesEvaluated = 0;

  // Iterate over 12 months (representative 15th day)
  for (let m = 0; m < 12; m++) {
    if (shouldCancel?.()) {
      throw new Error('Annual analysis cancelled');
    }

    const monthNum = m + 1;
    const dayOfMonth = 15;
    const dayOfYear = getDayOfYear(monthNum, dayOfMonth, year);
    const monthWeight = daysInMonth[m]; // Scaler from representative day to entire month
    const samples: AnnualMonthSamples = { hours: [], unshadedPoaWPerM2: [], beamPoaWPerM2: [], cosIncidence: [] };
    monthlySamples.push(samples);

    // Sample daylight hours at 30-minute intervals (0.5 hour step)
    for (let timeDecimal = 4.5; timeDecimal <= 20.5; timeDecimal += 0.5) {
      const sun = calculateNOAASunPosition({
        latitude,
        longitude,
        date: { year, month: monthNum, day: dayOfMonth },
        time: timeDecimal,
        timezone,
      });

      // Only evaluate if sun is above the local horizon
      if (sun.elevationDeg <= 0.1) {
        continue;
      }

      totalSamplesEvaluated++;

      // Compute clear-sky plane-of-array irradiance
      const irradiance = calculateClearSkyIrradiance({
        solarElevationDeg: sun.elevationDeg,
        solarAzimuthDeg: sun.azimuthDeg,
        sunVector: sun.vectorToSun,
        dayOfYear,
        panelTiltDeg,
        panelAzimuthDeg,
      });

      // Energy per sample in kWh/m²: (W/m² * 0.5h / 1000 W/kW) * monthWeight
      const potentialEnergyIncrement = (irradiance.planeOfArrayTotalUnshadedWPerM2 * 0.5 * 0.001) * monthWeight;
      const diffuseEnergyIncrement = (irradiance.planeOfArrayTotalShadedWPerM2 * 0.5 * 0.001) * monthWeight;

      // Horizontal (tilt 0) evaluation of the same clear-sky model = modelled clear-sky GHI.
      // Used by the yield model to scale POA to NASA POWER all-sky GHI month by month.
      const horizontal = calculateClearSkyIrradiance({
        solarElevationDeg: sun.elevationDeg,
        solarAzimuthDeg: sun.azimuthDeg,
        sunVector: sun.vectorToSun,
        dayOfYear,
        panelTiltDeg: 0,
        panelAzimuthDeg,
      });
      monthlyUnshadedPoa[m] += potentialEnergyIncrement;
      const toKWh = 0.5 * 0.001 * monthWeight;
      const beamIncrement = irradiance.planeOfArrayBeamWPerM2 * toKWh;
      monthlyBeamPoa[m] += beamIncrement;
      monthlyDiffusePoa[m] += irradiance.planeOfArrayDiffuseWPerM2 * toKWh;
      monthlyBeamIamPoa[m] += irradiance.planeOfArrayBeamWPerM2 * martinRuizBeamIam(irradiance.cosIncidenceAngle, aR) * toKWh;
      samples.hours.push(timeDecimal);
      samples.unshadedPoaWPerM2.push(irradiance.planeOfArrayTotalUnshadedWPerM2);
      samples.beamPoaWPerM2.push(irradiance.planeOfArrayBeamWPerM2);
      samples.cosIncidence.push(irradiance.cosIncidenceAngle);
      monthlyClearSkyGhi[m] += (horizontal.planeOfArrayTotalUnshadedWPerM2 * 0.5 * 0.001) * monthWeight;
      monthlyBeamHorizontal[m] += horizontal.planeOfArrayBeamWPerM2 * toKWh;

      const [dx, dy, dz] = sun.vectorToSun;
      const invDx = Math.abs(dx) > 1e-9 ? 1.0 / dx : 1e9;
      const invDy = Math.abs(dy) > 1e-9 ? 1.0 / dy : 1e9;
      const invDz = Math.abs(dz) > 1e-9 ? 1.0 / dz : 1e9;

      // Slab test against occluders for each roof cell
      for (let i = 0; i < numCells; i++) {
        if (isObstacleCell[i] === 1) {
          continue;
        }

        potentialEnergyPerCell[i] += potentialEnergyIncrement;

        const ox = cellCoords[i * 3 + 0];
        const oy = cellCoords[i * 3 + 1];
        const oz = cellCoords[i * 3 + 2];

        let isBlocked = false;

        for (let o = 0; o < numOccluders; o++) {
          if (intersectRayBox(ox, oy, oz, invDx, invDy, invDz, occluders[o], 0.05, 500)) {
            isBlocked = true;
            break;
          }
        }

        const actualEnergyIncrement = isBlocked ? diffuseEnergyIncrement : potentialEnergyIncrement;
        if (!isBlocked) monthlyUnblockedBeamPerCell[m * numCells + i] += beamIncrement;
        receivedEnergyPerCell[i] += actualEnergyIncrement;
        monthlyReceivedPerCell[m * numCells + i] += actualEnergyIncrement;
      }
    }

    // Report progressive completion (e.g. 8% per month)
    onProgress?.(Math.round(((m + 1) / 12) * 100));
  }

  // Sky-view factor per cell: one time-independent hemisphere raycast (E4, skyViewFactor.ts).
  const skyRays = buildSkyViewRaySet(panelTiltDeg, panelAzimuthDeg);
  const skyView = computeSkyViewFactors(cellCoords, isObstacleCell, occluders, skyRays);

  // Construct structured per-cell results and totals
  const outputCells: AnnualCellResult[] = new Array(numCells);
  let totalReceivedSum = 0;
  let totalPotentialSum = 0;
  let nonObstacleCount = 0;

  const monthlyTotals = new Float64Array(12);

  let excellentArea = 0;
  let goodArea = 0;
  let poorArea = 0;
  let obstacleArea = 0;
  let recommendedArea = 0;

  const cellArea = SIMULATION_ASSUMPTIONS.roofGridResolution * SIMULATION_ASSUMPTIONS.roofGridResolution;
  const totalRoofArea = targetBuilding.width * targetBuilding.length;

  for (let i = 0; i < numCells; i++) {
    const isObs = isObstacleCell[i] === 1;
    const received = receivedEnergyPerCell[i];
    const potential = potentialEnergyPerCell[i];

    const monthly: number[] = new Array(12);
    const beamFraction: number[] = new Array(12);
    for (let m = 0; m < 12; m++) {
      const beamTotal = monthlyBeamPoa[m];
      const reached = monthlyUnblockedBeamPerCell[m * numCells + i];
      beamFraction[m] = isObs ? 0 : beamTotal > 0 ? (reached >= beamTotal ? 1 : Math.round((reached / beamTotal) * 10000) / 10000) : 1;
      const val = Math.round(monthlyReceivedPerCell[m * numCells + i] * 10) / 10;
      monthly[m] = val;
      if (!isObs) {
        monthlyTotals[m] += val;
      }
    }

    let exposureScore = 0;
    let classification: CellExposureClassification = 'poor';

    if (isObs) {
      classification = 'obstacle';
      obstacleArea += cellArea;
    } else {
      nonObstacleCount++;
      totalReceivedSum += received;
      totalPotentialSum += potential;

      exposureScore = potential > 0 ? clamp(received / potential, 0, 1) : 0;

      if (exposureScore >= SIMULATION_ASSUMPTIONS.excellentExposureThreshold) {
        classification = 'excellent';
        excellentArea += cellArea;
        recommendedArea += cellArea;
      } else if (exposureScore >= SIMULATION_ASSUMPTIONS.goodExposureThreshold) {
        classification = 'good';
        goodArea += cellArea;
        recommendedArea += cellArea;
      } else {
        classification = 'poor';
        poorArea += cellArea;
      }
    }

    outputCells[i] = {
      gridX: cells[i].gridX,
      gridZ: cells[i].gridZ,
      localX: cells[i].localX,
      localZ: cells[i].localZ,
      worldX: cells[i].worldX,
      worldY: cells[i].worldY,
      worldZ: cells[i].worldZ,
      annualExposureScore: Math.round(exposureScore * 1000) / 1000,
      annualKWhPerM2: Math.round(received * 10) / 10,
      monthlyKWhPerM2: monthly,
      classification,
      isObstacle: isObs,
      monthlyBeamFraction: beamFraction,
      skyViewFactor: isObs ? 0 : Math.round(skyView[i] * 10000) / 10000,
    };
  }

  const averageAnnualExposure =
    totalPotentialSum > 0 ? clamp(totalReceivedSum / totalPotentialSum, 0, 1) : 0;
  const averageAnnualKWhPerM2 =
    nonObstacleCount > 0 ? totalReceivedSum / nonObstacleCount : 0;

  const monthlyAveragesKWhPerM2: number[] = new Array(12);
  for (let m = 0; m < 12; m++) {
    monthlyAveragesKWhPerM2[m] =
      nonObstacleCount > 0 ? Math.round((monthlyTotals[m] / nonObstacleCount) * 10) / 10 : 0;
  }

  const executionTimeMs = Math.round(performance.now() - startTime);

  const output: AnnualAnalysisOutput = {
    buildingId: targetBuilding.id,
    cacheKey: '', // set by runAnnualAnalysisSync
    executionTimeMs,
    totalSamples: totalSamplesEvaluated,
    totalCells: numCells,
    cells: outputCells,
    averageAnnualExposure: Math.round(averageAnnualExposure * 1000) / 1000,
    averageAnnualKWhPerM2: Math.round(averageAnnualKWhPerM2 * 10) / 10,
    monthlyAveragesKWhPerM2,
    excellentArea: Math.round(excellentArea * 10) / 10,
    goodArea: Math.round(goodArea * 10) / 10,
    poorArea: Math.round(poorArea * 10) / 10,
    obstacleArea: Math.round(obstacleArea * 10) / 10,
    recommendedArea: Math.round(recommendedArea * 10) / 10,
    totalRoofArea: Math.round(totalRoofArea * 10) / 10,
    latitude,
    longitude,
    panelTiltDeg,
    panelAzimuthDeg,
    monthlyUnshadedPoaKWhPerM2: Array.from(monthlyUnshadedPoa, (v) => Math.round(v * 100) / 100),
    monthlyClearSkyGhiKWhPerM2: Array.from(monthlyClearSkyGhi, (v) => Math.round(v * 100) / 100),
    // Beam sums are stored unrounded: they form ratios (R_b, IAM_b), and small winter or high-latitude
    // totals must not round to 0.
    monthlyClearSkyBeamHorizontalKWhPerM2: Array.from(monthlyBeamHorizontal),
    skyViewRayCount: skyRays.count,
    monthlyClearSkyBeamPoaKWhPerM2: Array.from(monthlyBeamPoa),
    monthlyClearSkyDiffusePoaKWhPerM2: Array.from(monthlyDiffusePoa, (v) => Math.round(v * 100) / 100),
    monthlyBeamIamWeightedPoaKWhPerM2: Array.from(monthlyBeamIamPoa),
    iamAngularLossCoefficient: aR,
    monthlySamples,
  };

  return output;
}

/**
 * Converts AnnualAnalysisOutput to SolarAnalysisResult format to interface with legacy cards & optimization.
 */
export function convertAnnualOutputToSolarAnalysisResult(
  output: AnnualAnalysisOutput,
  targetBuilding: Building,
  gridCols: number,
  gridRows: number
): SolarAnalysisResult {
  const convertedCells: RoofCell[] = output.cells.map((c) => ({
    gridX: c.gridX,
    gridZ: c.gridZ,
    localX: c.localX,
    localZ: c.localZ,
    worldX: c.worldX,
    worldY: c.worldY,
    worldZ: c.worldZ,
    exposureScore: c.annualExposureScore,
    unblockedSamples: Math.round(c.annualExposureScore * 100),
    totalSamples: 100,
    classification: c.classification,
  }));

  const availableRoofArea = Math.max(0, output.totalRoofArea - output.obstacleArea);

  return {
    buildingId: targetBuilding.id,
    timestamp: Date.now(),
    gridResolution: SIMULATION_ASSUMPTIONS.roofGridResolution,
    cells: convertedCells,
    gridCols,
    gridRows,
    totalCells: output.totalCells,
    totalRoofArea: output.totalRoofArea,
    obstacleArea: output.obstacleArea,
    availableRoofArea: Math.round(availableRoofArea * 10) / 10,
    excellentArea: output.excellentArea,
    goodArea: output.goodArea,
    poorArea: output.poorArea,
    recommendedInstallationArea: output.recommendedArea,
    averageExposureScore: output.averageAnnualExposure,
  };
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}
