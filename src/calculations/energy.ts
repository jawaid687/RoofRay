import { EnergyResult, IrradianceBasis, PanelType, PlacedPanel } from '../types';

/** Rated power used for capacity: the panel's own rating if usable, otherwise the selected type's. */
function effectiveWattage(panel: PlacedPanel, panelType: PanelType): number {
  const w = panel.wattage;
  return typeof w === 'number' && Number.isFinite(w) && w > 0 ? w : panelType.wattage;
}

/**
 * Computes deterministic solar energy generation and electricity demand coverage.
 */
export function calculateEnergyProfile(
  monthlyConsumptionKWh: number,
  panels: PlacedPanel[],
  panelType: PanelType
): EnergyResult {
  // panelType only supplies the wattage of panels that do not carry their own.
  const panelCount = panels.length;
  const annualConsumptionKWh = Math.max(1, Math.round(monthlyConsumptionKWh * 12));

  if (panelCount === 0) {
    return {
      monthlyConsumptionKWh,
      annualConsumptionKWh,
      installedCapacityKW: 0,
      panelCount: 0,
      annualGenerationKWh: 0,
      solarCoveragePercent: 0,
      surplusKWh: 0,
      deficitKWh: annualConsumptionKWh,
      averageCapacityFactorPercent: 0,
      monthlyGenerationKWh: new Array(12).fill(0),
      yieldBasis: 'unavailable',
      panelsWithoutYieldEstimate: 0,
    };
  }

  // System Size in kW: strictly sum of individual per-panel capacities (FR-8.1)
  const installedCapacityKW = Math.round(
    panels.reduce((sum, p) => sum + effectiveWattage(p, panelType) / 1000, 0) * 100
  ) / 100;

  // Annual Generation: strictly the sum of per-panel canonical yields (FR-8.1). Per-panel values
  // come from src/calculations/yieldModel.ts. A panel without a yield estimate (no irradiance
  // analysis) contributes 0 kWh and is counted, instead of being filled in with a generic figure.
  let annualGenerationKWh = 0;
  let panelsWithoutYieldEstimate = 0;
  const bases = new Set<IrradianceBasis>();
  let monthlyGenerationKWh: number[] | undefined = new Array(12).fill(0);
  for (const p of panels) {
    if (typeof p.annualKWh !== 'number' || !Number.isFinite(p.annualKWh)) {
      panelsWithoutYieldEstimate++;
      monthlyGenerationKWh = undefined;
      continue;
    }
    annualGenerationKWh += p.annualKWh;
    if (p.yieldBasis) bases.add(p.yieldBasis);
    if (monthlyGenerationKWh && Array.isArray(p.monthlyKWh) && p.monthlyKWh.length === 12) {
      for (let m = 0; m < 12; m++) monthlyGenerationKWh[m] += p.monthlyKWh[m];
    } else {
      monthlyGenerationKWh = undefined;
    }
  }
  if (monthlyGenerationKWh) {
    monthlyGenerationKWh = monthlyGenerationKWh.map((v) => Math.round(v * 10) / 10);
  }
  // A panel with kWh but no recorded basis counts as its own (unknown) basis.
  const estimatedCount = panelCount - panelsWithoutYieldEstimate;
  const labelledCount = panels.filter((p) => typeof p.annualKWh === 'number' && p.yieldBasis).length;
  const yieldBasis: EnergyResult['yieldBasis'] =
    estimatedCount === 0
      ? 'unavailable'
      : panelsWithoutYieldEstimate === 0 && bases.size === 1 && labelledCount === estimatedCount
        ? Array.from(bases)[0]
        : 'mixed';

  // Solar Coverage Percentage (capped at 100% for demand offset, surplus reported separately)
  const exactCoveragePercent = (annualGenerationKWh / annualConsumptionKWh) * 100;
  const solarCoveragePercent = Math.min(100, Math.round(exactCoveragePercent * 10) / 10);

  const surplusKWh = Math.max(0, annualGenerationKWh - annualConsumptionKWh);
  const deficitKWh = Math.max(0, annualConsumptionKWh - annualGenerationKWh);

  // Capacity factor = Annual Gen / (Capacity * 8760 hours)
  const capacityFactor = (annualGenerationKWh / (installedCapacityKW * 8760)) * 100;
  const averageCapacityFactorPercent = Math.round(capacityFactor * 10) / 10;

  return {
    monthlyConsumptionKWh,
    annualConsumptionKWh,
    installedCapacityKW,
    panelCount,
    annualGenerationKWh,
    solarCoveragePercent,
    surplusKWh,
    deficitKWh,
    averageCapacityFactorPercent,
    monthlyGenerationKWh,
    yieldBasis,
    panelsWithoutYieldEstimate,
  };
}
