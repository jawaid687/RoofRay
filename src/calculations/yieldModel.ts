/**
 * Canonical Solar Energy Yield Model (single source of truth for panel kWh).
 * Pure TypeScript: no React / Three.js imports, no network access.
 *
 * Every panel energy figure in RoofRay (automatic placement, manual placement, ghost preview,
 * best-spot ranking, optimizer sizing, energy totals and everything downstream of them) is
 * produced by `estimatePanelYield` below. Model version: YIELD_MODEL_VERSION (3 since E4).
 *
 * ── Model ────────────────────────────────────────────────────────────────────────────────
 *   E_m (kWh)  = P_STC (kW) / G_STC (1 kW/m²) × POA_m (kWh/m²) × IAM_m × f_T,m × (1 − L_sys)
 *   E_annual   = Σ_m E_m
 *
 *   P_STC   rated module power from the datasheet (area × efficiency is already inside it).
 *   POA_m   incident plane-of-array irradiation of the month on the panel footprint, built from
 *           beam, sky-diffuse and ground-reflected components (below), averaged over the covered
 *           roof cells.
 *   IAM_m   glass-angle (reflection) factor, Martin–Ruiz, a_r 0.16 (provisional; moduleLosses.ts),
 *           applied per component.
 *   f_T,m   module-temperature factor, Faiman, free-standing U values (moduleLosses.ts).
 *   L_sys   lumped system loss 14% (inverter, cables, mismatch, soiling, ageing; not temperature,
 *           angle or shading), SIMULATION_ASSUMPTIONS.systemLossFraction.
 *
 * ── Plane-of-array components, NASA POWER basis (E4, monthly average decomposition) ─────────
 *   Per month m and roof cell c:
 *     H_m   NASA all-sky global horizontal (ALLSKY_SFC_SW_DWN × days), kWh/m²
 *     D_m   NASA all-sky diffuse horizontal (ALLSKY_SFC_SW_DIFF × days); B_h,m = H_m − D_m
 *     R_b,m = clear-sky POA beam / clear-sky horizontal beam of the analysis samples
 *     s(c,m) beam-weighted unblocked fraction of the cell (analysis, monthlyBeamFraction)
 *     SVF(c) sky-view factor of the cell (analysis, skyViewFactor.ts)
 *   POA_c,m = B_h,m·R_b,m·s(c,m)                    beam      (× IAM_b,m)
 *           + D_m·(1 + cosβ)/2·SVF(c)               sky diffuse (× F_d)
 *           + H_m·ρ·(1 − cosβ)/2                    ground      (× F_g)
 *   ρ = groundReflectanceAlbedo 0.18; IAM_b,m = Σ beam×IAM_b(θ) / Σ beam over the month's clear-sky
 *   samples; F_d, F_g the Martin–Ruiz sky and ground diffuse factors at tilt β (pvlib
 *   martin_ruiz_diffuse). IAM_m = (beam·IAM_b + diffuse·F_d + ground·F_g) / POA.
 *   Each part of NASA's global horizontal is used once: the beam part only in the beam term, the
 *   diffuse part only in the sky term (no double counting). NASA totals are used directly, so the
 *   clear-sky model only supplies the beam transposition R_b, the beam time weighting and the
 *   shading pattern; no clear-sky calibration factor is needed.
 *   Approximations: isotropic sky (no circumsolar or horizon brightening; no Hay–Davies); R_b and
 *   s(c,m) are weighted by the clear-sky beam over the representative day (clouds assumed spread
 *   evenly over the day); monthly means are decomposed directly (no hourly Erbs on monthly means);
 *   the ground-reflected term is not shaded (nearby roofs, parapets and the ground are all taken as
 *   ρ-reflecting, unobstructed foreground); a shaded footprint keeps the location's IAM_b,m (the
 *   blocked beam is assumed spread evenly over the month's samples).
 *   Diffuse fallback per month: if D_m is missing or invalid (D_m > H_m, or D_m = 0 with H_m > 0),
 *   the clear-sky model's diffuse share of that month is used, D_m = H_m × D_h,clear / GHI_clear,
 *   and diffuseSourceMonths says 'clear_sky_model' for it. Monthly Erbs is not implemented.
 *   A month without any daylight sample in the analysis (polar night, model clear-sky GHI 0) gets
 *   no irradiance on either basis. The analysis stores its beam sums unrounded, so R_b and IAM_b
 *   stay finite for small winter totals.
 *
 * ── Clear-sky fallback basis (no usable NASA data) ─────────────────────────────────────────
 *   POA_c,m = B_clear,m·s(c,m) + D_clear,m·SVF(c), from the analysis' clear-sky components. The
 *   clear-sky model has no ground-reflected term (unchanged from version 2). Temperature is not
 *   modelled (f_T,m = 1) and the result is labelled 'clear_sky_unadjusted'. Missing months are
 *   never filled in.
 *
 * ── Unshaded reference ───────────────────────────────────────────────────────────────────
 *   unshadedAnnualKWh uses the same chain with s = 1 and SVF = 1. A footprint whose cells are never
 *   blocked and see the whole sky therefore gets exactly the unshaded value.
 *
 * ── Module temperature (approximation) ───────────────────────────────────────────────────
 *   For each daylight sample k of the month's representative day:
 *     G_k = unshaded clear-sky POA_k (W/m²) × (unshaded all-sky POA_m / unshaded clear-sky POA_m)
 *     T_a,k = T2M + (T2M_RANGE / 2) × cos(2π (t_k − 15) / 24)  (assumed cosine, peak 15:00 local)
 *     T_mod,k = T_a,k + G_k / (U0 + U1 × WS2M)
 *   so the sample profile's monthly total equals the month's unshaded all-sky POA.
 *   f_T,m = Σ G_k × (1 + γ (T_mod,k − 25)) / Σ G_k, with γ the panel type's power temperature
 *   coefficient (generic c-Si −0.40 %/K when the type gives none). Clouds are spread evenly over
 *   the day and the month (no separate clear and cloudy days). Shaded cells use the same f_T,m:
 *   conservative, since shaded cells run cooler. Low-light efficiency loss is not modelled (PVGIS
 *   includes it in l_tg). If T2M, T2M_RANGE or WS2M is missing for a month, or the weather basis
 *   is the clear-sky fallback, f_T,m = 1 for that month and temperatureModelledMonths says so.
 *
 * ── monthlyFactors (display only since version 3) ─────────────────────────────────────────
 *   MonthlyWeatherCorrection.monthlyFactors is still H_allsky,NASA,m / H_clearsky,model,m (a
 *   horizontal ratio). The energy chain does not use it. The roof-average irradiation of
 *   SolarAnalysisCard comes from getRoofMeanPoaKWhPerM2 (the same POA components as the energy).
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
  martinRuizGroundDiffuseIam,
  martinRuizSkyDiffuseIam,
} from './moduleLosses';

/**
 * Version of the yield model. Stamped on every result and placed panel; a stored estimate from an
 * older version is not reused. 1: one lumped performance ratio. 2 (E3): glass angle, module temperature, 14% system loss.
 * 3 (E4): NASA beam/diffuse decomposition with per-cell sky-view factor and ground-reflected term.
 */
export const YIELD_MODEL_VERSION = 3;

/** Where a month's diffuse horizontal irradiation comes from. */
export type DiffuseSource = 'nasa' | 'clear_sky_model';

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
  /**
   * NASA all-sky / model clear-sky GHI per month (all 1 for the clear-sky fallback). Display only
   * since version 3: the energy chain uses the monthly global and diffuse totals below.
   */
  monthlyFactors: readonly number[];
  /** NASA all-sky global horizontal irradiation per month (kWh/m²/month); null for the fallback. */
  monthlyGlobalHorizontalKWhPerM2: readonly number[] | null;
  /** NASA all-sky diffuse horizontal per month (kWh/m²/month), null for a month without a valid value; null for the fallback. */
  monthlyNasaDiffuseHorizontalKWhPerM2: readonly (number | null)[] | null;
  /** Per month: source of D_m ('clear_sky_model' = the clear-sky model's diffuse share); null for the fallback. */
  diffuseSourceMonths: readonly DiffuseSource[] | null;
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
  /** Sloped roofs: one context per slope. A panel uses that of the slope it lies on. */
  planes?: PanelYieldContext[];
}

export interface PanelYieldResult {
  annualKWh: number;            // rounded to whole kWh
  monthlyKWh: number[];         // 12 values, rounded to 0.1 kWh
  unshadedAnnualKWh: number;    // same panel without shading, rounded to whole kWh
  unshadedMonthlyKWh: number[]; // the same by month, rounded to 0.1 kWh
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
  /** Incident POA per month (kWh/m²) on the footprint, by component (before the glass-angle factor). */
  monthlyPoaComponents: MonthlyPoaComponents;
  /** Mean sky-view factor of the covered cells. */
  skyViewFactor: number;
  /** Per month: source of the diffuse horizontal irradiation; null on the clear-sky fallback basis. */
  diffuseSourceMonths: DiffuseSource[] | null;
}

/** Incident plane-of-array irradiation per month (kWh/m²/month) by component. */
export interface MonthlyPoaComponents {
  beam: number[];
  skyDiffuse: number[];
  ground: number[];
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
    monthlyGlobalHorizontalKWhPerM2: null,
    monthlyNasaDiffuseHorizontalKWhPerM2: null,
    diffuseSourceMonths: null,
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
  const globalH: number[] = [];
  const diffuseH: (number | null)[] = [];
  const diffuseSource: DiffuseSource[] = [];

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
    globalH.push(nasaAllSkyMonthly);
    // D_m: used only when present and physically valid (0 < D ≤ H); never filled in. The service
    // validated raw D ≤ raw H but stores H rounded to 0.01, so D is compared after the same rounding
    // (rounding is monotonic, so valid raw data always passes) and then capped at the stored H.
    // D = 0 with H > 0 (no diffuse light at all under any sky) is treated as invalid.
    const diffDaily = entry.diffuseIrradianceKWhM2Day;
    const diffOk = typeof diffDaily === 'number' && Number.isFinite(diffDaily) && diffDaily > 0 &&
      Math.round(diffDaily * 100) / 100 <= allSkyDaily;
    diffuseH.push(diffOk ? Math.min(diffDaily, allSkyDaily) * days : null);
    diffuseSource.push(diffOk ? 'nasa' : 'clear_sky_model');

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
    monthlyGlobalHorizontalKWhPerM2: globalH,
    monthlyNasaDiffuseHorizontalKWhPerM2: diffuseH,
    diffuseSourceMonths: diffuseSource,
    sourceLabel: resource.source,
  };
}

/**
 * Monthly module-temperature inputs (Faiman, see header). Not modelled for a month (null) when the
 * weather basis is the clear-sky fallback or T2M, T2M_RANGE or WS2M is missing for it.
 */
export function buildModuleTemperatureCorrection(
  resource: SolarResourceData | null | undefined,
  analysis: AnnualAnalysisOutput,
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
  // Profile scale per month: unshaded all-sky POA / unshaded clear-sky POA (see header).
  const unshadedAllSky = hasYieldModelInputs(analysis) ? getUnshadedMonthlyPoaComponents(analysis, weather) : null;
  if (!unshadedAllSky) return { modelledMonths, monthlyWeightedTempExcessC: excess, u0, u1 };
  const clearPoa = analysis.monthlyUnshadedPoaKWhPerM2;
  const tRef = SIMULATION_ASSUMPTIONS.moduleReferenceTemperatureC;
  const peak = SIMULATION_ASSUMPTIONS.ambientTemperaturePeakHour;
  for (let m = 0; m < 12; m++) {
    const entry = resource.monthly.find((e) => e.month === m + 1);
    const meanC = entry?.ambientTempC;
    const rangeC = entry?.dailyTemperatureRangeC;
    const wind = entry?.windSpeed2mMS;
    const allSkyPoa = unshadedAllSky.beam[m] + unshadedAllSky.skyDiffuse[m] + unshadedAllSky.ground[m];
    const f = clearPoa[m] > 0 ? allSkyPoa / clearPoa[m] : 0;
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
  const planes = annualAnalysis.planes?.map((plane) => createPanelYieldContext(plane, resource, options)!);
  return { annualAnalysis, weather, temperature, ...(options && { options }), ...(planes && { planes }) };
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
 * True when the analysis has the fields the version-3 model needs: the E3 beam/diffuse split,
 * glass-angle weighted beam and per-month samples, plus the E4 horizontal beam and sky-view ray
 * set. Per-cell fields (sky-view factor, beam fraction) are checked on the covered cells. An older
 * output shape gives no estimate rather than a number from another model.
 */
export function hasYieldModelInputs(analysis: AnnualAnalysisOutput): boolean {
  const months12 = (v: unknown) => Array.isArray(v) && v.length === 12 && v.every((x) => typeof x === 'number' && Number.isFinite(x));
  return (
    months12(analysis.monthlyUnshadedPoaKWhPerM2) &&
    months12(analysis.monthlyClearSkyGhiKWhPerM2) &&
    months12(analysis.monthlyClearSkyBeamPoaKWhPerM2) &&
    months12(analysis.monthlyClearSkyDiffusePoaKWhPerM2) &&
    months12(analysis.monthlyBeamIamWeightedPoaKWhPerM2) &&
    months12(analysis.monthlyClearSkyBeamHorizontalKWhPerM2) &&
    typeof analysis.skyViewRayCount === 'number' && analysis.skyViewRayCount > 0 &&
    Number.isFinite(analysis.iamAngularLossCoefficient) &&
    Array.isArray(analysis.monthlySamples) &&
    analysis.monthlySamples.length === 12 &&
    analysis.monthlySamples.every((m) => !!m && Array.isArray(m.hours) && Array.isArray(m.unshadedPoaWPerM2) && Array.isArray(m.beamPoaWPerM2) && Array.isArray(m.cosIncidence))
  );
}

/**
 * Beam glass-angle factor per month, IAM_b,m = Σ beam×IAM_b(θ) / Σ beam over the clear-sky samples.
 * Uses the stored sum at the analysis' a_r, otherwise recomputes from the samples (sensitivity).
 */
export function getMonthlyBeamIam(
  analysis: AnnualAnalysisOutput,
  aR: number = SIMULATION_ASSUMPTIONS.iamAngularLossCoefficient
): number[] {
  const beam = analysis.monthlyClearSkyBeamPoaKWhPerM2;
  const storedWeighted = analysis.iamAngularLossCoefficient === aR ? analysis.monthlyBeamIamWeightedPoaKWhPerM2 : undefined;
  return Array.from({ length: 12 }, (_, m) => {
    if (Array.isArray(storedWeighted) && storedWeighted.length === 12) {
      return beam?.[m] > 0 ? storedWeighted[m] / beam[m] : 1;
    }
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
    return sb > 0 ? sbi / sb : 1;
  });
}

/** Shading inputs of a footprint: per-month mean beam fraction s and mean sky-view factor. */
export interface FootprintShading {
  monthlyBeamFraction: number[];
  skyViewFactor: number;
  cellCount: number;
}

/** Unshaded footprint: s = 1 every month, SVF = 1. */
export const UNSHADED_FOOTPRINT: FootprintShading = { monthlyBeamFraction: new Array(12).fill(1), skyViewFactor: 1, cellCount: 1 };

/**
 * Mean beam fraction s(c,m) and sky-view factor over the analysis cells inside a footprint (the
 * same inclusive containment test as placement). Null if no cell is covered or a covered cell
 * lacks the version-3 fields (older output shape). The POA terms are linear in s and SVF, so the
 * means give the mean cell POA.
 */
export function getFootprintShading(footprint: PanelFootprint, analysis: AnnualAnalysisOutput): FootprintShading | null {
  const s = new Array(12).fill(0);
  let svf = 0;
  let count = 0;
  for (const cell of analysis.cells) {
    if (
      cell.localX >= footprint.minX &&
      cell.localX <= footprint.maxX &&
      cell.localZ >= footprint.minZ &&
      cell.localZ <= footprint.maxZ
    ) {
      const bf = cell.monthlyBeamFraction;
      const v = cell.skyViewFactor;
      if (!Array.isArray(bf) || bf.length !== 12 || typeof v !== 'number' || !Number.isFinite(v)) return null;
      count++;
      svf += Math.min(1, Math.max(0, v));
      for (let m = 0; m < 12; m++) s[m] += Number.isFinite(bf[m]) ? Math.min(1, Math.max(0, bf[m])) : 0;
    }
  }
  if (count === 0) return null;
  return { monthlyBeamFraction: s.map((v) => v / count), skyViewFactor: svf / count, cellCount: count };
}

/**
 * Incident POA components per month (kWh/m²/month) for a footprint's shading (see header).
 * NASA basis: B_h·R_b·s + D·(1+cosβ)/2·SVF + H·ρ·(1−cosβ)/2. Clear-sky fallback: B_clear·s + D_clear·SVF.
 * Requires hasYieldModelInputs(analysis).
 */
export function getMonthlyPoaComponents(
  analysis: AnnualAnalysisOutput,
  weather: MonthlyWeatherCorrection,
  shading: FootprintShading
): MonthlyPoaComponents {
  const beam: number[] = [];
  const skyDiffuse: number[] = [];
  const ground: number[] = [];
  const svf = shading.skyViewFactor;
  const H = weather.basis === 'nasa_power_weather_adjusted' ? weather.monthlyGlobalHorizontalKWhPerM2 : null;
  const cosB = Math.cos((analysis.panelTiltDeg * Math.PI) / 180);
  const skyTransposition = (1 + cosB) / 2;
  const groundTransposition = (1 - cosB) / 2;
  const rho = SIMULATION_ASSUMPTIONS.groundReflectanceAlbedo;
  for (let m = 0; m < 12; m++) {
    const s = shading.monthlyBeamFraction[m];
    const bClear = Math.max(0, analysis.monthlyClearSkyBeamPoaKWhPerM2[m]);
    const dClear = Math.max(0, analysis.monthlyClearSkyDiffusePoaKWhPerM2[m]);
    const ghiClear = Math.max(0, analysis.monthlyClearSkyGhiKWhPerM2[m]);
    // No daylight sample in the analysis (polar night): no transposition, shading or temperature
    // basis for the month, so it gets no irradiance on either basis, as in version 2.
    if (!(ghiClear > 0)) {
      beam.push(0);
      skyDiffuse.push(0);
      ground.push(0);
      continue;
    }
    if (!H || !Array.isArray(H) || H.length !== 12) {
      beam.push(bClear * s);
      skyDiffuse.push(dClear * svf);
      ground.push(0);
      continue;
    }
    const h = Math.max(0, H[m]);
    const bhClear = Math.max(0, analysis.monthlyClearSkyBeamHorizontalKWhPerM2[m]);
    let d = weather.monthlyNasaDiffuseHorizontalKWhPerM2?.[m] ?? null;
    if (d === null) {
      // Clear-sky model's diffuse share of the month (labelled in diffuseSourceMonths).
      d = h * Math.min(1, Math.max(0, (ghiClear - bhClear) / ghiClear));
    }
    d = Math.min(h, Math.max(0, d));
    const rb = bhClear > 0 ? bClear / bhClear : 0;
    beam.push((h - d) * rb * s);
    skyDiffuse.push(d * skyTransposition * svf);
    ground.push(h * rho * groundTransposition);
  }
  return { beam, skyDiffuse, ground };
}

/** Unshaded (s = 1, SVF = 1) components per month for the analysis location. */
export function getUnshadedMonthlyPoaComponents(analysis: AnnualAnalysisOutput, weather: MonthlyWeatherCorrection): MonthlyPoaComponents {
  return getMonthlyPoaComponents(analysis, weather, UNSHADED_FOOTPRINT);
}

/**
 * Roof-average incident POA per month (kWh/m²/month, before the glass-angle factor) over the
 * non-obstacle cells, from the same components as panel energy (getMonthlyPoaComponents with the
 * mean beam fraction and mean sky-view factor of those cells; the terms are linear in both).
 * Null when the analysis lacks the model inputs or has no usable cell. Display figure.
 */
export function getRoofMeanPoaKWhPerM2(
  analysis: AnnualAnalysisOutput,
  weather: MonthlyWeatherCorrection
): { monthly: number[]; annual: number } | null {
  if (analysis.planes) {
    // Slopes weighted by their open surface
    const parts = analysis.planes.map((plane) => ({
      mean: getRoofMeanPoaKWhPerM2(plane, weather),
      area: plane.cells.filter((c) => !c.isObstacle).length / Math.cos((plane.panelTiltDeg * Math.PI) / 180),
    }));
    const open = parts.filter((p) => p.area > 0);
    const area = open.reduce((a, p) => a + p.area, 0);
    if (!(area > 0) || open.some((p) => !p.mean)) return null;
    const monthly = Array.from({ length: 12 }, (_, m) => open.reduce((a, p) => a + p.mean!.monthly[m] * p.area, 0) / area);
    return { monthly, annual: monthly.reduce((a, b) => a + b, 0) };
  }
  if (!hasYieldModelInputs(analysis)) return null;
  const s = new Array(12).fill(0);
  let svf = 0;
  let count = 0;
  for (const cell of analysis.cells) {
    if (cell.isObstacle) continue;
    const bf = cell.monthlyBeamFraction;
    const v = cell.skyViewFactor;
    if (!Array.isArray(bf) || bf.length !== 12 || typeof v !== 'number' || !Number.isFinite(v)) return null;
    count++;
    svf += Math.min(1, Math.max(0, v));
    for (let m = 0; m < 12; m++) s[m] += Number.isFinite(bf[m]) ? Math.min(1, Math.max(0, bf[m])) : 0;
  }
  if (count === 0) return null;
  const shading: FootprintShading = { monthlyBeamFraction: s.map((x) => x / count), skyViewFactor: svf / count, cellCount: count };
  const monthly = sumPoaComponents(getMonthlyPoaComponents(analysis, weather, shading));
  return { monthly, annual: monthly.reduce((a, b) => a + b, 0) };
}

/** Total incident POA per month. */
export function sumPoaComponents(c: MonthlyPoaComponents): number[] {
  return c.beam.map((b, m) => b + c.skyDiffuse[m] + c.ground[m]);
}

/**
 * Glass-angle factor IAM_m per month for a set of components: (beam·IAM_b,m + sky·F_d + ground·F_g) / POA.
 * 1 for a month without irradiance.
 */
export function getComponentIamFactors(
  components: MonthlyPoaComponents,
  analysis: AnnualAnalysisOutput,
  aR: number = SIMULATION_ASSUMPTIONS.iamAngularLossCoefficient
): number[] {
  const iamB = getMonthlyBeamIam(analysis, aR);
  const fd = martinRuizSkyDiffuseIam(analysis.panelTiltDeg, aR);
  const fg = martinRuizGroundDiffuseIam(analysis.panelTiltDeg, aR);
  return components.beam.map((b, m) => {
    const sky = components.skyDiffuse[m];
    const g = components.ground[m];
    const total = b + sky + g;
    return total > 0 ? (b * iamB[m] + sky * fd + g * fg) / total : 1;
  });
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
 * estimatePanelYield passes the all-sky incident POA with f_m = 1 (version 3); a scaling factor
 * f_m remains available for synthetic tests.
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
  if (context.planes) {
    const covered = context.planes.map((plane) => getFootprintShading(panel.footprint, plane.annualAnalysis)?.cellCount ?? 0);
    const most = Math.max(0, ...covered);
    return most > 0 ? estimatePanelYield(panel, context.planes[covered.indexOf(most)]) : null;
  }
  const { annualAnalysis, weather, temperature, options } = context;
  // A panel without a usable rating has no estimate (counted as such), not an estimate of 0 kWh.
  if (!isPositiveFinite(panel.ratedPowerW)) return null;
  if (Math.abs(panel.tiltDeg - annualAnalysis.panelTiltDeg) > SIMULATION_ASSUMPTIONS.yieldTiltMatchToleranceDeg) {
    return null;
  }
  if (!hasYieldModelInputs(annualAnalysis)) return null;
  const shading = getFootprintShading(panel.footprint, annualAnalysis);
  if (!shading) return null;

  const aR = options?.iamAngularLossCoefficient ?? SIMULATION_ASSUMPTIONS.iamAngularLossCoefficient;
  const coeff = resolveTempCoefficient(panel.ratedPowerW, panel.tempCoeffPmaxPerK);
  const temperatureFactors = getMonthlyTemperatureFactors(temperature, coeff.tempCoeffPmaxPerK);
  const systemLossFraction = options?.systemLossFraction;
  const ones = new Array(12).fill(1);

  const components = getMonthlyPoaComponents(annualAnalysis, weather, shading);
  const iam = getComponentIamFactors(components, annualAnalysis, aR);
  const monthly = calculateYieldFromPoa(panel.ratedPowerW, sumPoaComponents(components), ones, {
    monthlyIamFactors: iam,
    monthlyTemperatureFactors: temperatureFactors,
    systemLossFraction,
  });
  // Unshaded reference: same chain with s = 1 and SVF = 1.
  const unshadedComponents = getUnshadedMonthlyPoaComponents(annualAnalysis, weather);
  const unshaded = calculateYieldFromPoa(panel.ratedPowerW, sumPoaComponents(unshadedComponents), ones, {
    monthlyIamFactors: getComponentIamFactors(unshadedComponents, annualAnalysis, aR),
    monthlyTemperatureFactors: temperatureFactors,
    systemLossFraction,
  });
  const annual = monthly.reduce((a, b) => a + b, 0);
  const unshadedAnnual = unshaded.reduce((a, b) => a + b, 0);

  return {
    annualKWh: Math.round(annual),
    monthlyKWh: monthly.map((v) => Math.round(v * 10) / 10),
    unshadedAnnualKWh: Math.round(unshadedAnnual),
    unshadedMonthlyKWh: unshaded.map((v) => Math.round(v * 10) / 10),
    basis: weather.basis,
    yieldModelVersion: YIELD_MODEL_VERSION,
    monthlyIamFactors: iam,
    monthlyTemperatureFactors: temperatureFactors,
    temperatureModelledMonths: temperature ? [...temperature.modelledMonths] : new Array(12).fill(false),
    tempCoeffPmaxPerK: coeff.tempCoeffPmaxPerK,
    tempCoeffSource: coeff.tempCoeffSource,
    monthlyPoaComponents: components,
    skyViewFactor: shading.skyViewFactor,
    diffuseSourceMonths: weather.diffuseSourceMonths ? [...weather.diffuseSourceMonths] : null,
  };
}
