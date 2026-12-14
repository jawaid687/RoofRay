/**
 * U8: rows for the Advanced detail tables. Everything comes from the yield engine's results;
 * a figure the engine did not produce is null and shown as "—", never filled in.
 */
import type { PlacedPanel } from '../types';
import type { MonthlyWeatherCorrection, ModuleTemperatureCorrection } from '../calculations/yieldModel';
import type { AnnualAnalysisOutput } from '../simulation/annualAnalysis';

export interface MonthDetail {
  /** Sunlight on flat ground, kWh/m²: NASA POWER, or the clear-sky model on the fallback. */
  sunKWhPerM2: number | null;
  cloudLossPercent: number | null;
  /** Sunlight-weighted cell temperature; null when temperature was not modelled. */
  cellTemperatureC: number | null;
  /** The diffuse share came from the clear-sky model, not from NASA. */
  diffuseFromModel: boolean;
  energyKWh: number | null;
  shadeLossPercent: number | null;
}

const sumMonth = (panels: readonly PlacedPanel[], key: 'monthlyKWh' | 'unshadedMonthlyKWh', month: number): number | null =>
  panels.length > 0 && panels.every((p) => p[key]?.length === 12)
    ? panels.reduce((total, p) => total + p[key]![month], 0)
    : null;

export function monthlyDetail(
  panels: readonly PlacedPanel[],
  weather: MonthlyWeatherCorrection,
  analysis: AnnualAnalysisOutput,
  temperature?: ModuleTemperatureCorrection
): MonthDetail[] {
  return Array.from({ length: 12 }, (_, m) => {
    const energy = sumMonth(panels, 'monthlyKWh', m);
    const unshaded = sumMonth(panels, 'unshadedMonthlyKWh', m);
    const attenuation = weather.monthlyCloudAttenuation?.[m];
    // A month with no sun (polar night) is marked modelled with a zero placeholder
    const sunUp = analysis.monthlyClearSkyGhiKWhPerM2[m] > 0;
    const excess = sunUp && temperature?.modelledMonths[m] ? temperature.monthlyWeightedTempExcessC[m] : null;
    return {
      sunKWhPerM2: weather.monthlyGlobalHorizontalKWhPerM2?.[m] ?? analysis.monthlyClearSkyGhiKWhPerM2[m] ?? null,
      cloudLossPercent: attenuation === undefined ? null : Math.max(0, (1 - attenuation) * 100),
      cellTemperatureC: excess === null ? null : 25 + excess,
      diffuseFromModel: weather.diffuseSourceMonths?.[m] === 'clear_sky_model',
      energyKWh: energy,
      shadeLossPercent: energy !== null && unshaded !== null && unshaded > 0 ? Math.max(0, (1 - energy / unshaded) * 100) : null,
    };
  });
}

export function panelDetail(panels: readonly PlacedPanel[]) {
  return panels.map((p, i) => ({
    number: i + 1,
    annualKWh: p.annualKWh ?? null,
    shadeLossPercent:
      p.annualKWh !== undefined && p.unshadedAnnualKWh ? Math.max(0, (1 - p.annualKWh / p.unshadedAnnualKWh) * 100) : null,
  }));
}
