import { Building, OptimizationMode, PanelType, PlacedPanel, SolarAnalysisResult } from '../types';
import {
  placeSolarPanels,
  generatePlacementCandidates,
  selectPlacementOrientation,
  estimateCandidateYield,
  PlacementCandidate,
} from './panelPlacement';
import { PanelYieldContext } from '../calculations/yieldModel';

export interface OptimizationRunResult {
  mode: OptimizationMode;
  placedPanels: PlacedPanel[];
  maxPossiblePanels: number;
  targetPanelCount: number;
  orientationUsed: 'portrait' | 'landscape';
  description: string;
  /** Canonical annual generation (kWh) of the placed panels. */
  projectedAnnualKWh: number;
  /** 'need' mode only: the annual demand the system was sized for (kWh). */
  targetAnnualKWh?: number;
  /**
   * 'need' mode only. 'met': placed generation ≥ demand. 'exceeds_roof_capacity': the whole
   * viable roof cannot meet the demand (full roof placed, shortfall reported).
   * 'invalid_target': demand is zero, negative or not finite (nothing placed).
   */
  targetStatus?: 'met' | 'exceeds_roof_capacity' | 'invalid_target';
}

/**
 * Relative tolerance for "generation meets demand": absorbs floating-point rounding only
 * (e.g. a monthly figure ×12 not reproducing the annual sum bit-for-bit), never real shortfall.
 */
const DEMAND_MET_RELATIVE_EPSILON = 1e-9;

/**
 * Meet-My-Need sizing: the smallest panel count N whose ACTUAL placed layout (same orientation
 * choice, candidate ranking, setbacks, obstacles, shading and canonical yield as placeSolarPanels)
 * generates at least the annual demand. Returns null when even the full roof falls short.
 */
function findMinimumPanelsForDemand(
  building: Building,
  cells: SolarAnalysisResult['cells'],
  panelType: PanelType,
  annualDemandKWh: number,
  maxPossible: number,
  yieldContext: PanelYieldContext
): number | null {
  const sets = generatePlacementCandidates(building, cells, panelType);
  // Prefix sums of canonical yields per ranked candidate list (computed lazily, once per list).
  const prefix = new Map<PlacementCandidate[], number[]>();
  const prefixFor = (candidates: PlacementCandidate[]): number[] => {
    let sums = prefix.get(candidates);
    if (!sums) {
      sums = [0];
      for (const cand of candidates) {
        const y = estimateCandidateYield(cand, panelType, yieldContext);
        sums.push(sums[sums.length - 1] + (y ? y.annualKWh : 0));
      }
      prefix.set(candidates, sums);
    }
    return sums;
  };
  const threshold = annualDemandKWh * (1 - DEMAND_MET_RELATIVE_EPSILON);
  for (let n = 1; n <= maxPossible; n++) {
    const { candidates } = selectPlacementOrientation(sets, n);
    const sums = prefixFor(candidates);
    if (sums[Math.min(n, candidates.length)] >= threshold) return n;
  }
  return null;
}

/**
 * Executes deterministic optimization mode heuristics based on roof analysis and energy demand.
 */
export function runOptimization(
  building: Building,
  analysis: SolarAnalysisResult,
  panelType: PanelType,
  monthlyConsumptionKWh: number,
  mode: OptimizationMode,
  yieldContext: PanelYieldContext
): OptimizationRunResult {
  const cells = analysis.cells;
  const annualConsumptionKWh = monthlyConsumptionKWh * 12;

  // First, probe the roof to find absolute maximum physical placement capacity
  const maxProbe = placeSolarPanels(building, cells, panelType, undefined, undefined, yieldContext);
  const maxPossible = maxProbe.maxPossiblePanels;

  if (maxPossible === 0) {
    return {
      mode,
      placedPanels: [],
      maxPossiblePanels: 0,
      targetPanelCount: 0,
      orientationUsed: 'portrait',
      description: 'No suitable unobstructed rooftop areas available for panel installation.',
      projectedAnnualKWh: 0,
      ...(mode === 'need'
        ? {
            targetAnnualKWh: annualConsumptionKWh,
            targetStatus:
              Number.isFinite(annualConsumptionKWh) && annualConsumptionKWh > 0
                ? ('exceeds_roof_capacity' as const)
                : ('invalid_target' as const),
          }
        : {}),
    };
  }

  // Expected generation per panel per year (kWh): mean canonical yield of every viable slot,
  // so sizing uses the same location- and weather-aware model as the placed panels.
  const probeYields = maxProbe.panels
    .map((p) => p.annualKWh)
    .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
  if (probeYields.length === 0) {
    throw new Error('Panel yield could not be estimated: run the annual solar analysis first.');
  }
  const annualKWhPerPanel = probeYields.reduce((a, b) => a + b, 0) / probeYields.length;

  let targetPanelCount = maxPossible;
  let description = '';
  let targetStatus: OptimizationRunResult['targetStatus'];

  switch (mode) {
    case 'need': {
      // Size to the smallest integer panel count whose placed generation meets 100% of annual
      // demand. The previous heuristic divided demand by the MEAN yield of every viable slot and
      // rounded up, but placement fills the best-exposed slots first, so the placed panels
      // out-produce that mean and the system was oversized. No additional design margin is
      // applied: losses are already in the canonical yield (system loss, glass angle, module temperature, shading, weather).
      if (!Number.isFinite(annualConsumptionKWh) || annualConsumptionKWh <= 0) {
        targetPanelCount = 0;
        targetStatus = 'invalid_target';
        description = 'Enter a positive monthly electricity consumption to size the system to your demand.';
        break;
      }
      const needed = findMinimumPanelsForDemand(
        building,
        cells,
        panelType,
        annualConsumptionKWh,
        maxPossible,
        yieldContext
      );
      if (needed === null) {
        targetPanelCount = maxPossible;
        targetStatus = 'exceeds_roof_capacity';
        description = `Demand of ${monthlyConsumptionKWh.toLocaleString()} kWh/mo exceeds this roof's capacity: all ${maxPossible} viable panel positions are used and cannot fully meet it.`;
      } else {
        targetPanelCount = needed;
        targetStatus = 'met';
        description = `Sized to match ${monthlyConsumptionKWh.toLocaleString()} kWh/mo demand (${targetPanelCount} of ${maxPossible} maximum capacity).`;
      }
      break;
    }

    case 'max_generation': {
      // Maximize rooftop yield by filling every viable non-shaded slot
      targetPanelCount = maxPossible;
      description = `Maximized rooftop capacity: deploying all ${maxPossible} viable panel positions for peak energy yield.`;
      break;
    }

    case 'lowest_cost': {
      // Minimum entry configuration covering 35% - 50% baseline load with lowest initial capex
      const baselinePanels = Math.max(2, Math.round(annualConsumptionKWh * 0.45 / Math.max(10, annualKWhPerPanel)));
      targetPanelCount = Math.min(maxPossible, Math.max(2, Math.min(8, baselinePanels)));
      description = `Budget-optimized configuration (${targetPanelCount} panels) targeting low upfront capital with high solar ROI.`;
      break;
    }

    case 'balanced':
    default: {
      // Sweet-spot target: 85%-95% demand coverage to avoid exporting low-tariff excess
      const sweetSpotPanels = Math.round(annualConsumptionKWh * 0.88 / Math.max(10, annualKWhPerPanel));
      targetPanelCount = Math.max(2, Math.min(maxPossible, sweetSpotPanels));
      description = `Optimal balance: ${targetPanelCount} panels targeting 88% solar coverage without diminishing export returns.`;
      break;
    }
  }

  const finalPlacement = placeSolarPanels(building, cells, panelType, targetPanelCount, undefined, yieldContext);
  const projectedAnnualKWh = finalPlacement.panels.reduce((sum, p) => sum + (p.annualKWh ?? 0), 0);

  if (mode === 'need' && targetStatus === 'exceeds_roof_capacity') {
    const coveragePct = Math.round((projectedAnnualKWh / annualConsumptionKWh) * 1000) / 10;
    description += ` Projected ${Math.round(projectedAnnualKWh).toLocaleString()} of ${Math.round(annualConsumptionKWh).toLocaleString()} kWh/yr (${coveragePct}%).`;
  }

  return {
    mode,
    placedPanels: finalPlacement.panels,
    maxPossiblePanels: maxPossible,
    targetPanelCount,
    orientationUsed: finalPlacement.chosenOrientation,
    description,
    projectedAnnualKWh,
    ...(mode === 'need' ? { targetAnnualKWh: annualConsumptionKWh, targetStatus } : {}),
  };
}
