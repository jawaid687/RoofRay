/**
 * Canonical Solar Energy Yield Model (single source of truth for panel kWh).
 * Pure TypeScript: no React / Three.js imports, no network access.
 *
 * Every panel energy figure in RoofRay (automatic placement, manual placement, ghost preview,
 * best-spot ranking, optimizer sizing, energy totals and everything downstream of them) is
 * produced by `estimatePanelYield` below.
 *
 * ── Model ────────────────────────────────────────────────────────────────────────────────
 *   E_m (kWh)  = P_STC (kW) × POA_m (kWh/m²) / G_STC (1 kW/m²) × f_m × PR
 *   E_annual   = Σ_m E_m
 *
 *   P_STC   rated module power from the datasheet (area × efficiency is already inside it).
 *   POA_m   clear-sky plane-of-array irradiation of the month, averaged over the roof cells the
 *           panel covers. It comes from the annual raycast analysis, so shading is already in it
 *           (a shaded sample keeps only its diffuse component).
 *   f_m     monthly weather factor (see below). 1 when NASA POWER data is unavailable.
 *   PR      performance ratio (non-shading system losses), SIMULATION_ASSUMPTIONS.performanceRatio.
 *
 * ── Weather factor (approximation, not a tilted-plane weather model) ───────────────────────
 *   f_m = H_allsky,NASA,m / H_clearsky,model,m
 *       = (H_allsky,NASA,m / H_clearsky,NASA,m)        cloud attenuation
 *       × (H_clearsky,NASA,m / H_clearsky,model,m)     calibration of RoofRay's clear-sky model
 *   H are monthly global HORIZONTAL irradiation totals. NASA values are monthly-mean daily sums
 *   (kWh/m²/day) multiplied by the days in the month; the model value comes from the same
 *   clear-sky model and sampling the analysis uses for POA.
 *   Applying a horizontal ratio to tilted, partly shaded irradiation assumes the clear-sky
 *   transposition and beam/diffuse split also hold under clouds. Under clouds the diffuse share
 *   rises (clear-sky model: about 10% of POA; Erbs monthly estimate for Dhaka: 31–50%), so this
 *   overstates tilt gain and overstates shading losses. Audit 2026-12-14 (8 demo buildings,
 *   auto layouts): layout shading loss 4–14% would be about 3–10% with a cloudy-sky diffuse share
 *   in Dhaka (totals +1.3% to +4.8%), and up to +13% totals in London. Shaded samples also keep
 *   the full isotropic diffuse (no sky-view loss), which pulls the other way. Shading loss is
 *   therefore shown to whole percent only.
 *   No temperature or angle-of-incidence model: PR covers them. Unshaded results are 7–10% above
 *   PVGIS annually, and up to +22% in hot months (Dhaka Aug), −11% in Dhaka January.
 *
 * ── Fallback ─────────────────────────────────────────────────────────────────────────────
 *   If NASA POWER data is missing, invalid, incomplete or for another location, f_m = 1 for every
 *   month and the result is labelled 'clear_sky_unadjusted'. Missing months are never filled in.
 */

import { SIMULATION_ASSUMPTIONS } from '../config/assumptions';
import type { IrradianceBasis } from '../types';
import type { AnnualAnalysisOutput } from '../simulation/annualAnalysis';
import type { SolarResourceData } from '../services/solarResourceService';

export const DAYS_IN_MONTH_NON_LEAP = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const;

/** Fallback reason while the NASA POWER request has not returned yet (not a failure). */
export const NASA_NOT_LOADED_REASON = 'NASA POWER data not loaded';

/** Which basis note the UI shows for a set of yields. */
export type YieldBasisNote = 'weatherAdjusted' | 'clearSkyLoading' | 'clearSky' | 'mixed' | 'unavailable';

export function getYieldBasisNote(
  basis: IrradianceBasis | 'mixed' | 'unavailable' | undefined,
  fallbackReason: string | undefined
): YieldBasisNote {
  if (basis === 'nasa_power_weather_adjusted') return 'weatherAdjusted';
  if (basis === 'clear_sky_unadjusted') return fallbackReason === NASA_NOT_LOADED_REASON ? 'clearSkyLoading' : 'clearSky';
  if (basis === 'mixed') return 'mixed';
  return 'unavailable';
}

/** Resource coordinates are rounded to 0.01°; this tolerance matches a location to its resource. */
const LOCATION_MATCH_TOLERANCE_DEG = 0.006;

export interface MonthlyWeatherCorrection {
  basis: IrradianceBasis;
  /** f_m applied to POA for each month (Jan..Dec). All 1 for the clear-sky fallback. */
  monthlyFactors: readonly number[];
  /** NASA all-sky / NASA clear-sky GHI per month; null for the fallback. */
  monthlyCloudAttenuation: readonly number[] | null;
  /** NASA clear-sky / model clear-sky GHI per month; null for the fallback. */
  monthlyClearSkyCalibration: readonly number[] | null;
  sourceLabel: string;
  /** Why the fallback was used (only when basis is clear_sky_unadjusted). */
  fallbackReason?: string;
}

export interface PanelYieldContext {
  annualAnalysis: AnnualAnalysisOutput;
  weather: MonthlyWeatherCorrection;
}

export interface PanelYieldResult {
  annualKWh: number;            // rounded to whole kWh
  monthlyKWh: number[];         // 12 values, rounded to 0.1 kWh
  unshadedAnnualKWh: number;    // same panel without shading, rounded to whole kWh
  basis: IrradianceBasis;
}

export interface PanelFootprint {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export function clearSkyFallback(reason: string): MonthlyWeatherCorrection {
  return {
    basis: 'clear_sky_unadjusted',
    monthlyFactors: new Array(12).fill(1),
    monthlyCloudAttenuation: null,
    monthlyClearSkyCalibration: null,
    sourceLabel: 'Clear-sky model estimate (no weather adjustment)',
    fallbackReason: reason,
  };
}

function isPositiveFinite(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v) && v > 0;
}

/**
 * Builds the monthly weather correction for an analysis from NASA POWER climatology.
 * Returns the labelled clear-sky fallback whenever the data cannot be used as-is.
 */
export function buildWeatherCorrection(
  resource: SolarResourceData | null | undefined,
  analysis: Pick<AnnualAnalysisOutput, 'latitude' | 'longitude' | 'monthlyClearSkyGhiKWhPerM2'>
): MonthlyWeatherCorrection {
  if (!resource) return clearSkyFallback(NASA_NOT_LOADED_REASON);
  if (!resource.available) {
    return clearSkyFallback(`NASA POWER data unavailable${resource.error ? `: ${resource.error}` : ''}`);
  }
  if (
    Math.abs(resource.latitude - analysis.latitude) > LOCATION_MATCH_TOLERANCE_DEG ||
    Math.abs(resource.longitude - analysis.longitude) > LOCATION_MATCH_TOLERANCE_DEG
  ) {
    return clearSkyFallback('NASA POWER data is for a different location than the analysis');
  }
  const modelGhi = analysis.monthlyClearSkyGhiKWhPerM2;
  if (!Array.isArray(modelGhi) || modelGhi.length !== 12) {
    return clearSkyFallback('Analysis has no monthly clear-sky GHI');
  }
  if (!Array.isArray(resource.monthly) || resource.monthly.length !== 12) {
    return clearSkyFallback('NASA POWER data does not contain 12 months');
  }

  const factors: number[] = [];
  const cloud: number[] = [];
  const calibration: number[] = [];

  for (let m = 0; m < 12; m++) {
    const entry = resource.monthly.find((e) => e.month === m + 1);
    if (!entry) return clearSkyFallback(`NASA POWER month ${m + 1} missing`);
    const allSkyDaily = entry.allSkyIrradianceKWhM2Day;
    const clearSkyDaily = entry.clearSkyIrradianceKWhM2Day;
    if (!isPositiveFinite(allSkyDaily) || !isPositiveFinite(clearSkyDaily)) {
      return clearSkyFallback(`NASA POWER month ${m + 1} has a missing or non-positive value`);
    }
    if (allSkyDaily > clearSkyDaily) {
      return clearSkyFallback(`NASA POWER month ${m + 1}: all-sky exceeds clear-sky`);
    }
    const days = DAYS_IN_MONTH_NON_LEAP[m];
    const nasaAllSkyMonthly = allSkyDaily * days;
    const nasaClearSkyMonthly = clearSkyDaily * days;
    const modelClearSkyMonthly = modelGhi[m];

    cloud.push(allSkyDaily / clearSkyDaily);
    if (!isPositiveFinite(modelClearSkyMonthly)) {
      // Zero modelled irradiation (polar night): POA is also zero, so this month yields 0 kWh
      // whatever the factor. Use 0 instead of dividing by zero.
      calibration.push(0);
      factors.push(0);
      continue;
    }
    calibration.push(nasaClearSkyMonthly / modelClearSkyMonthly);
    factors.push(nasaAllSkyMonthly / modelClearSkyMonthly);
  }

  return {
    basis: 'nasa_power_weather_adjusted',
    monthlyFactors: factors,
    monthlyCloudAttenuation: cloud,
    monthlyClearSkyCalibration: calibration,
    sourceLabel: resource.source,
  };
}

export function createPanelYieldContext(
  annualAnalysis: AnnualAnalysisOutput | null | undefined,
  resource: SolarResourceData | null | undefined
): PanelYieldContext | null {
  if (!annualAnalysis) return null;
  return { annualAnalysis, weather: buildWeatherCorrection(resource, annualAnalysis) };
}

/**
 * Mean monthly POA irradiation (kWh/m²) over the analysis cells inside a footprint.
 * Uses the same inclusive containment test as placement. Returns null if no cell is covered.
 */
export function getFootprintMonthlyPoaKWhPerM2(
  footprint: PanelFootprint,
  analysis: AnnualAnalysisOutput
): number[] | null {
  const sums = new Array(12).fill(0);
  let count = 0;
  for (const cell of analysis.cells) {
    if (
      cell.localX >= footprint.minX &&
      cell.localX <= footprint.maxX &&
      cell.localZ >= footprint.minZ &&
      cell.localZ <= footprint.maxZ
    ) {
      count++;
      for (let m = 0; m < 12; m++) sums[m] += cell.monthlyKWhPerM2[m] ?? 0;
    }
  }
  if (count === 0) return null;
  return sums.map((s) => s / count);
}

/**
 * Pure yield formula. Kept separate so it can be tested with documented golden inputs.
 */
export function calculateYieldFromPoa(
  ratedPowerW: number,
  monthlyPoaKWhPerM2: readonly number[],
  monthlyFactors: readonly number[],
  performanceRatio: number = SIMULATION_ASSUMPTIONS.performanceRatio
): number[] {
  if (!isPositiveFinite(ratedPowerW) || monthlyPoaKWhPerM2.length !== 12 || monthlyFactors.length !== 12) {
    return new Array(12).fill(0);
  }
  const pr = Number.isFinite(performanceRatio) ? Math.max(0, performanceRatio) : 0;
  const kw = ratedPowerW / 1000;
  return monthlyPoaKWhPerM2.map((poa, m) => {
    const f = monthlyFactors[m];
    if (!Number.isFinite(poa) || poa <= 0 || !Number.isFinite(f) || f <= 0) return 0;
    return (kw * poa / SIMULATION_ASSUMPTIONS.stcIrradianceKWPerM2) * f * pr;
  });
}

/**
 * Canonical per-panel energy estimate. Returns null when it cannot be computed (no covered
 * cells, or the panel tilt differs from the tilt the analysis was run at).
 */
export function estimatePanelYield(
  panel: { footprint: PanelFootprint; ratedPowerW: number; tiltDeg: number },
  context: PanelYieldContext
): PanelYieldResult | null {
  const { annualAnalysis, weather } = context;
  // A panel without a usable rating has no estimate (counted as such), not an estimate of 0 kWh.
  if (!isPositiveFinite(panel.ratedPowerW)) return null;
  if (Math.abs(panel.tiltDeg - annualAnalysis.panelTiltDeg) > SIMULATION_ASSUMPTIONS.yieldTiltMatchToleranceDeg) {
    return null;
  }
  const poa = getFootprintMonthlyPoaKWhPerM2(panel.footprint, annualAnalysis);
  if (!poa) return null;

  const monthly = calculateYieldFromPoa(panel.ratedPowerW, poa, weather.monthlyFactors);
  const unshaded = calculateYieldFromPoa(
    panel.ratedPowerW,
    annualAnalysis.monthlyUnshadedPoaKWhPerM2 ?? new Array(12).fill(0),
    weather.monthlyFactors
  );
  const annual = monthly.reduce((a, b) => a + b, 0);
  const unshadedAnnual = unshaded.reduce((a, b) => a + b, 0);

  return {
    annualKWh: Math.round(annual),
    monthlyKWh: monthly.map((v) => Math.round(v * 10) / 10),
    unshadedAnnualKWh: Math.round(unshadedAnnual),
    basis: weather.basis,
  };
}
