/**
 * Canonical Solar Energy Yield Model (single source of truth for panel kWh).
 * Pure TypeScript: no React / Three.js imports, no network access.
 *
 * Every panel energy figure in RoofRay (automatic placement, manual placement, ghost preview,
 * best-spot ranking, optimizer sizing, energy totals and everything downstream of them) is
 * produced by `estimatePanelYield` below. Model version: YIELD_MODEL_VERSION (2 since E3).
 *
 * ── Model ────────────────────────────────────────────────────────────────────────────────
 *   E_m (kWh)  = P_STC (kW) / G_STC (1 kW/m²) × POA_m (kWh/m²) × f_m × IAM_m × f_T,m × (1 − L_sys)
 *   E_annual   = Σ_m E_m
 *
 *   P_STC   rated module power from the datasheet (area × efficiency is already inside it).
 *   POA_m   clear-sky plane-of-array irradiation of the month, averaged over the roof cells the
 *           panel covers. It comes from the annual raycast analysis, so shading is already in it
 *           (a shaded sample keeps only its diffuse component, all of it: no sky-view loss yet).
 *   f_m     monthly weather factor (see below). 1 when NASA POWER data is unavailable.
 *   IAM_m   glass-angle (reflection) factor, Martin–Ruiz, a_r 0.16 (provisional; moduleLosses.ts).
 *   f_T,m   module-temperature factor, Faiman, free-standing U values (moduleLosses.ts).
 *   L_sys   lumped system loss 14% (inverter, cables, mismatch, soiling, ageing; not temperature,
 *           angle or shading), SIMULATION_ASSUMPTIONS.systemLossFraction. The former performance
 *           ratio, which also stood in for temperature and angle losses, is gone, so nothing is
 *           counted twice.
 *
 * ── Glass angle per footprint (approximation) ─────────────────────────────────────────────
 *   The analysis stores, per month and unshaded: beam POA B_m, diffuse POA D_m and Σ beam×IAM_b(θ).
 *   IAM_b,m = Σ beam×IAM_b / Σ beam. A footprint's POA is B_cell + D_m (shaded samples keep the full
 *   diffuse), so B_cell = max(0, POA_cell − D_m) and
 *     IAM_m = (B_cell × IAM_b,m + D_m × F_d) / (B_cell + D_m),
 *   with F_d the Martin–Ruiz isotropic sky-diffuse factor at the panel tilt. Weighting the beam by
 *   IAM_b,m assumes the beam that shading blocks is spread evenly over the month's samples. The
 *   beam/diffuse split is the clear-sky model's (about 10% diffuse) until E4 uses NASA's split, so
 *   the diffuse share under clouds, and with it the angle loss, is understated.
 *
 * ── Module temperature (approximation) ───────────────────────────────────────────────────
 *   For each daylight sample k of the month's representative day:
 *     G_k = unshaded clear-sky POA_k (W/m²) × f_m          (scaled to all-sky)
 *     T_a,k = T2M + (T2M_RANGE / 2) × cos(2π (t_k − 15) / 24)  (assumed cosine, peak 15:00 local)
 *     T_mod,k = T_a,k + G_k / (U0 + U1 × WS2M)
 *   f_T,m = Σ G_k × (1 + γ (T_mod,k − 25)) / Σ G_k, with γ the panel type's power temperature
 *   coefficient (generic c-Si −0.40 %/K when the type gives none). Scaling each sample by the
 *   monthly f_m spreads clouds evenly over the day and the month (no separate clear and cloudy
 *   days). Shaded cells use the same f_T,m: conservative, since shaded cells run cooler. Low-light
 *   efficiency loss is not modelled (PVGIS includes it in l_tg). If T2M, T2M_RANGE or WS2M is
 *   missing for a month, or the weather basis is the clear-sky fallback, f_T,m = 1 for that month
 *   and temperatureModelledMonths says so. Inputs are never filled in.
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
 *
 * ── Fallback ─────────────────────────────────────────────────────────────────────────────
 *   If NASA POWER data is missing, invalid, incomplete or for another location, f_m = 1 for every
 *   month, f_T,m = 1 (temperature not modelled) and the result is labelled 'clear_sky_unadjusted'.
 *   The glass-angle factor still applies (it needs no weather data). Missing months are never
 *   filled in.
 */

import { SIMULATION_ASSUMPTIONS } from '../config/assumptions';
import type { IrradianceBasis } from '../types';
import type { AnnualAnalysisOutput } from '../simulation/annualAnalysis';
import type { SolarResourceData } from '../services/solarResourceService';
import { PANEL_TYPES } from '../data/panelTypes';
import {
  ambientTemperatureAtHourC,
  faimanModuleTemperatureC,
  martinRuizBeamIam,
  martinRuizSkyDiffuseIam,
} from './moduleLosses';

/**
 * Version of the yield model. Stamped on every result and placed panel; a stored estimate from an
 * older version is not reused. 1: one lumped performance ratio. 2 (E3): glass angle, module temperature, 14% system loss.
 */
export const YIELD_MODEL_VERSION = 2;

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

/** Monthly module-temperature inputs for one analysis and weather basis (γ is applied per panel). */
export interface ModuleTemperatureCorrection {
  /** Per month: true when T2M, T2M_RANGE and WS2M were all available and the basis is NASA POWER. */
  modelledMonths: boolean[];
  /**
   * Per month: irradiance-weighted mean of (T_mod − 25 °C) over the samples, Σ G (T_mod − 25) / Σ G.
   * f_T,m = 1 + γ × this value. Null when the month is not modelled.
   */
  monthlyWeightedTempExcessC: (number | null)[];
  u0: number;
  u1: number;
}

/** Overrides for sensitivity studies; the app always uses the SIMULATION_ASSUMPTIONS defaults. */
export interface YieldModelOptions {
  iamAngularLossCoefficient?: number;
  faimanU0?: number;
  faimanU1?: number;
  systemLossFraction?: number;
}

export interface PanelYieldContext {
  annualAnalysis: AnnualAnalysisOutput;
  weather: MonthlyWeatherCorrection;
  /** Module-temperature inputs. When absent, temperature is not modelled (f_T = 1). */
  temperature?: ModuleTemperatureCorrection;
  options?: YieldModelOptions;
}

export interface PanelYieldResult {
  annualKWh: number;            // rounded to whole kWh
  monthlyKWh: number[];         // 12 values, rounded to 0.1 kWh
  unshadedAnnualKWh: number;    // same panel without shading, rounded to whole kWh
  basis: IrradianceBasis;
  yieldModelVersion: number;    // YIELD_MODEL_VERSION
  /** Glass-angle factor IAM_m applied to the footprint's POA each month. */
  monthlyIamFactors: number[];
  /** Module-temperature factor f_T,m each month (1 where not modelled). */
  monthlyTemperatureFactors: number[];
  /** Per month: whether module temperature was modelled (false => f_T,m = 1). */
  temperatureModelledMonths: boolean[];
  /** Power temperature coefficient used (fraction per K) and where it came from. */
  tempCoeffPmaxPerK: number;
  tempCoeffSource: string;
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

/**
 * Monthly module-temperature inputs (Faiman, see header). Not modelled for a month (null) when the
 * weather basis is the clear-sky fallback or T2M, T2M_RANGE or WS2M is missing for it.
 */
export function buildModuleTemperatureCorrection(
  resource: SolarResourceData | null | undefined,
  analysis: Pick<AnnualAnalysisOutput, 'monthlySamples'>,
  weather: MonthlyWeatherCorrection,
  u0: number = SIMULATION_ASSUMPTIONS.faimanU0WPerM2K,
  u1: number = SIMULATION_ASSUMPTIONS.faimanU1WsPerM3K
): ModuleTemperatureCorrection {
  const modelledMonths: boolean[] = new Array(12).fill(false);
  const excess: (number | null)[] = new Array(12).fill(null);
  const samples = analysis.monthlySamples;
  if (
    weather.basis !== 'nasa_power_weather_adjusted' ||
    !resource ||
    !Array.isArray(resource.monthly) ||
    !Array.isArray(samples) ||
    samples.length !== 12
  ) {
    return { modelledMonths, monthlyWeightedTempExcessC: excess, u0, u1 };
  }
  const isFiniteNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
  const tRef = SIMULATION_ASSUMPTIONS.moduleReferenceTemperatureC;
  const peak = SIMULATION_ASSUMPTIONS.ambientTemperaturePeakHour;
  for (let m = 0; m < 12; m++) {
    const entry = resource.monthly.find((e) => e.month === m + 1);
    const meanC = entry?.ambientTempC;
    const rangeC = entry?.dailyTemperatureRangeC;
    const wind = entry?.windSpeed2mMS;
    const f = weather.monthlyFactors[m];
    const month = samples[m];
    if (!isFiniteNumber(meanC) || !isFiniteNumber(rangeC) || !isFiniteNumber(wind) || !isFiniteNumber(f) || !month) continue;
    let sumG = 0;
    let sumGExcess = 0;
    for (let k = 0; k < month.hours.length; k++) {
      const g = Math.max(0, month.unshadedPoaWPerM2[k] ?? 0) * Math.max(0, f);
      if (g <= 0) continue;
      const ta = ambientTemperatureAtHourC(meanC, rangeC, month.hours[k], peak);
      sumG += g;
      sumGExcess += g * (faimanModuleTemperatureC(ta, g, wind, u0, u1) - tRef);
    }
    modelledMonths[m] = true;
    // No irradiance (polar night or zero factor): the month yields 0 kWh whatever f_T is.
    excess[m] = sumG > 0 ? sumGExcess / sumG : 0;
  }
  return { modelledMonths, monthlyWeightedTempExcessC: excess, u0, u1 };
}

export function createPanelYieldContext(
  annualAnalysis: AnnualAnalysisOutput | null | undefined,
  resource: SolarResourceData | null | undefined,
  options?: YieldModelOptions
): PanelYieldContext | null {
  if (!annualAnalysis) return null;
  const weather = buildWeatherCorrection(resource, annualAnalysis);
  const temperature = buildModuleTemperatureCorrection(
    resource,
    annualAnalysis,
    weather,
    options?.faimanU0 ?? SIMULATION_ASSUMPTIONS.faimanU0WPerM2K,
    options?.faimanU1 ?? SIMULATION_ASSUMPTIONS.faimanU1WsPerM3K
  );
  return { annualAnalysis, weather, temperature, ...(options && { options }) };
}

/**
 * Power temperature coefficient for a panel. An explicit value wins; otherwise the catalogue type
 * with this rating (PlacedPanel stores only the wattage; catalogue wattages are unique); otherwise
 * the generic crystalline-silicon default.
 */
export function resolveTempCoefficient(
  ratedPowerW: number,
  explicit?: number
): { tempCoeffPmaxPerK: number; tempCoeffSource: string } {
  const valid = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v <= 0 && v > -0.02;
  if (valid(explicit)) return { tempCoeffPmaxPerK: explicit, tempCoeffSource: 'explicit' };
  const type = PANEL_TYPES.find((t) => t.wattage === ratedPowerW);
  if (type && valid(type.tempCoeffPmaxPerK)) {
    return { tempCoeffPmaxPerK: type.tempCoeffPmaxPerK, tempCoeffSource: type.tempCoeffSource ?? type.id };
  }
  return { tempCoeffPmaxPerK: SIMULATION_ASSUMPTIONS.genericTempCoeffPmaxPerK, tempCoeffSource: 'generic-c-Si-default' };
}

/** Monthly f_T,m for a panel's γ (1 where temperature is not modelled). */
export function getMonthlyTemperatureFactors(
  temperature: ModuleTemperatureCorrection | undefined,
  tempCoeffPmaxPerK: number
): number[] {
  return Array.from({ length: 12 }, (_, m) => {
    const excess = temperature?.modelledMonths[m] ? temperature.monthlyWeightedTempExcessC[m] : null;
    return typeof excess === 'number' ? Math.max(0, 1 + tempCoeffPmaxPerK * excess) : 1;
  });
}

/**
 * True when the analysis has the fields the version-2 model needs (beam/diffuse split, glass-angle
 * weighted beam and per-month samples). An older output shape gives no estimate rather than a
 * version-2 number without glass-angle and temperature losses.
 */
export function hasYieldModelInputs(analysis: AnnualAnalysisOutput): boolean {
  const months12 = (v: unknown) => Array.isArray(v) && v.length === 12 && v.every((x) => typeof x === 'number' && Number.isFinite(x));
  return (
    months12(analysis.monthlyClearSkyBeamPoaKWhPerM2) &&
    months12(analysis.monthlyClearSkyDiffusePoaKWhPerM2) &&
    months12(analysis.monthlyBeamIamWeightedPoaKWhPerM2) &&
    Number.isFinite(analysis.iamAngularLossCoefficient) &&
    Array.isArray(analysis.monthlySamples) &&
    analysis.monthlySamples.length === 12 &&
    analysis.monthlySamples.every((m) => !!m && Array.isArray(m.hours) && Array.isArray(m.unshadedPoaWPerM2) && Array.isArray(m.beamPoaWPerM2) && Array.isArray(m.cosIncidence))
  );
}

/**
 * Glass-angle factor per month for a footprint with monthly POA `monthlyPoa` (see header).
 * Returns 1 for every month when the analysis has no beam/diffuse split (older output shape);
 * estimatePanelYield never reaches that case (it checks hasYieldModelInputs first).
 */
export function getFootprintMonthlyIamFactors(
  monthlyPoa: readonly number[],
  analysis: AnnualAnalysisOutput,
  aR: number = SIMULATION_ASSUMPTIONS.iamAngularLossCoefficient
): number[] {
  const beam = analysis.monthlyClearSkyBeamPoaKWhPerM2;
  const diffuse = analysis.monthlyClearSkyDiffusePoaKWhPerM2;
  if (!Array.isArray(beam) || !Array.isArray(diffuse) || beam.length !== 12 || diffuse.length !== 12) {
    return new Array(12).fill(1);
  }
  const fd = martinRuizSkyDiffuseIam(analysis.panelTiltDeg, aR);
  const storedWeighted = analysis.iamAngularLossCoefficient === aR ? analysis.monthlyBeamIamWeightedPoaKWhPerM2 : undefined;
  return monthlyPoa.map((poa, m) => {
    let iamB = 1;
    if (Array.isArray(storedWeighted) && storedWeighted.length === 12) {
      if (beam[m] > 0) iamB = storedWeighted[m] / beam[m];
    } else {
      // Other a_r (sensitivity): recompute from the stored samples (same month weight, so it cancels).
      const month = analysis.monthlySamples?.[m];
      let sb = 0;
      let sbi = 0;
      if (month) {
        for (let k = 0; k < month.beamPoaWPerM2.length; k++) {
          sb += month.beamPoaWPerM2[k];
          sbi += month.beamPoaWPerM2[k] * martinRuizBeamIam(month.cosIncidence[k], aR);
        }
      }
      if (sb > 0) iamB = sbi / sb;
    }
    const d = Math.max(0, diffuse[m]);
    const b = Math.max(0, poa - d);
    return b + d > 0 ? (b * iamB + d * fd) / (b + d) : 1;
  });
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

export interface YieldLossFactors {
  /** IAM_m per month; 1 when omitted. */
  monthlyIamFactors?: readonly number[];
  /** f_T,m per month; 1 when omitted. */
  monthlyTemperatureFactors?: readonly number[];
  /** Lumped system loss; SIMULATION_ASSUMPTIONS.systemLossFraction when omitted. */
  systemLossFraction?: number;
}

/**
 * Pure yield formula. Kept separate so it can be tested with documented golden inputs.
 *   E_m = P_STC / G_STC × POA_m × f_m × IAM_m × f_T,m × (1 − L_sys)
 */
export function calculateYieldFromPoa(
  ratedPowerW: number,
  monthlyPoaKWhPerM2: readonly number[],
  monthlyFactors: readonly number[],
  losses: YieldLossFactors = {}
): number[] {
  if (!isPositiveFinite(ratedPowerW) || monthlyPoaKWhPerM2.length !== 12 || monthlyFactors.length !== 12) {
    return new Array(12).fill(0);
  }
  const loss = losses.systemLossFraction ?? SIMULATION_ASSUMPTIONS.systemLossFraction;
  const keep = Number.isFinite(loss) ? Math.min(1, Math.max(0, 1 - loss)) : 0;
  const kw = ratedPowerW / 1000;
  const factorAt = (arr: readonly number[] | undefined, m: number) => {
    if (!arr) return 1;
    const v = arr[m];
    return Number.isFinite(v) && v > 0 ? v : 0;
  };
  return monthlyPoaKWhPerM2.map((poa, m) => {
    const f = monthlyFactors[m];
    if (!Number.isFinite(poa) || poa <= 0 || !Number.isFinite(f) || f <= 0) return 0;
    return (kw * poa / SIMULATION_ASSUMPTIONS.stcIrradianceKWPerM2) * f
      * factorAt(losses.monthlyIamFactors, m) * factorAt(losses.monthlyTemperatureFactors, m) * keep;
  });
}

/**
 * Canonical per-panel energy estimate. Returns null when it cannot be computed (no covered
 * cells, the panel tilt differs from the tilt the analysis was run at, or the analysis lacks the
 * inputs of this model version).
 * tempCoeffPmaxPerK: the panel type's coefficient if known; otherwise resolved from the rating.
 */
export function estimatePanelYield(
  panel: { footprint: PanelFootprint; ratedPowerW: number; tiltDeg: number; tempCoeffPmaxPerK?: number },
  context: PanelYieldContext
): PanelYieldResult | null {
  const { annualAnalysis, weather, temperature, options } = context;
  // A panel without a usable rating has no estimate (counted as such), not an estimate of 0 kWh.
  if (!isPositiveFinite(panel.ratedPowerW)) return null;
  if (Math.abs(panel.tiltDeg - annualAnalysis.panelTiltDeg) > SIMULATION_ASSUMPTIONS.yieldTiltMatchToleranceDeg) {
    return null;
  }
  if (!hasYieldModelInputs(annualAnalysis)) return null;
  const poa = getFootprintMonthlyPoaKWhPerM2(panel.footprint, annualAnalysis);
  if (!poa) return null;

  const aR = options?.iamAngularLossCoefficient ?? SIMULATION_ASSUMPTIONS.iamAngularLossCoefficient;
  const unshadedPoa = annualAnalysis.monthlyUnshadedPoaKWhPerM2 ?? new Array(12).fill(0);
  const coeff = resolveTempCoefficient(panel.ratedPowerW, panel.tempCoeffPmaxPerK);
  const temperatureFactors = getMonthlyTemperatureFactors(temperature, coeff.tempCoeffPmaxPerK);
  const iam = getFootprintMonthlyIamFactors(poa, annualAnalysis, aR);
  const systemLossFraction = options?.systemLossFraction;

  const monthly = calculateYieldFromPoa(panel.ratedPowerW, poa, weather.monthlyFactors, {
    monthlyIamFactors: iam,
    monthlyTemperatureFactors: temperatureFactors,
    systemLossFraction,
  });
  // Unshaded reference: same panel with the location's unshaded POA and its own glass-angle factor.
  const unshaded = calculateYieldFromPoa(panel.ratedPowerW, unshadedPoa, weather.monthlyFactors, {
    monthlyIamFactors: getFootprintMonthlyIamFactors(unshadedPoa, annualAnalysis, aR),
    monthlyTemperatureFactors: temperatureFactors,
    systemLossFraction,
  });
  const annual = monthly.reduce((a, b) => a + b, 0);
  const unshadedAnnual = unshaded.reduce((a, b) => a + b, 0);

  return {
    annualKWh: Math.round(annual),
    monthlyKWh: monthly.map((v) => Math.round(v * 10) / 10),
    unshadedAnnualKWh: Math.round(unshadedAnnual),
    basis: weather.basis,
    yieldModelVersion: YIELD_MODEL_VERSION,
    monthlyIamFactors: iam,
    monthlyTemperatureFactors: temperatureFactors,
    temperatureModelledMonths: temperature ? [...temperature.modelledMonths] : new Array(12).fill(false),
    tempCoeffPmaxPerK: coeff.tempCoeffPmaxPerK,
    tempCoeffSource: coeff.tempCoeffSource,
  };
}
