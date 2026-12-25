/**
 * Accuracy audit regression tests (D2, D3, D7, D8).
 * Each block names the defect it guards and the production change that would make it fail.
 */

import { INITIAL_BUILDINGS } from '../src/data/buildings';
import { PANEL_TYPES } from '../src/data/panelTypes';
import { SIMULATION_ASSUMPTIONS } from '../src/config/assumptions';
import { generateRoofGrid } from '../src/simulation/roofGrid';
import { runAnnualAnalysisSync } from '../src/simulation/annualAnalysis';
import { createPanelYieldContext, estimatePanelYield, getYieldBasisNote, NASA_NOT_LOADED_REASON, buildWeatherCorrection } from '../src/calculations/yieldModel';
import { describeGenerationBasis } from '../src/server/advisorService';
import { translations } from '../src/i18n/translations';
import { readFileSync } from 'fs';
import { formatShadingLossPct } from '../src/three/panelYieldView';
import { calculateYieldFromPoa } from '../src/calculations/yieldModel';
import { parseNasaPowerPayload } from '../src/services/solarResourceService';
import { toNasaPayload } from './fixtures/solarReferenceData';
import { calculateEnergyProfile } from '../src/calculations/energy';
import { getPanelBounds } from '../src/optimization/manualPlacement';
import { REFERENCE_LOCATIONS, PHYSICS_REFERENCE_LOCATIONS, ReferenceLocation } from './fixtures/solarReferenceData';
import {
  getComponentIamFactors,
  getFootprintShading,
  getMonthlyBeamIam,
  getMonthlyPoaComponents,
  getMonthlyTemperatureFactors,
  getUnshadedMonthlyPoaComponents,
  sumPoaComponents,
  DAYS_IN_MONTH_NON_LEAP,
  PanelYieldContext,
  YieldModelOptions,
  YIELD_MODEL_VERSION,
} from '../src/calculations/yieldModel';
import { AnnualAnalysisOutput, getAnnualAnalysisCacheKey, clearAnnualAnalysisCache, convertAnnualOutputToSolarAnalysisResult } from '../src/simulation/annualAnalysis';
import { placeSolarPanels } from '../src/optimization/panelPlacement';
import { Building } from '../src/types';
import { buildSkyViewRaySet, skyViewFactorForHorizon } from '../src/simulation/skyViewFactor';
import { SolarResourceData } from '../src/services/solarResourceService';
import { readdirSync, statSync } from 'fs';
import { join } from 'path';
import { PlacedPanel } from '../src/types';

export async function runYieldAccuracyAuditTests() {
  console.log('🔎 Starting Yield Accuracy Audit Tests (D2/D3/D7/D8, E3/E4)...\n');

  let passed = 0;
  let failed = 0;
  function assert(condition: boolean, testName: string, detail?: string) {
    if (condition) {
      console.log(`  ✅ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${testName} ${detail ? `(${detail})` : ''}`);
      failed++;
    }
  }

  const bldg = INITIAL_BUILDINGS[0];
  const grid = generateRoofGrid(bldg);
  const panelType = PANEL_TYPES[0];
  const tilt = SIMULATION_ASSUMPTIONS.installedPanelTiltDeg;
  const dhaka = REFERENCE_LOCATIONS.dhaka;
  const analysis = runAnnualAnalysisSync({
    targetBuilding: bldg,
    allBuildings: INITIAL_BUILDINGS,
    cells: grid.cells,
    latitude: dhaka.latitude,
    longitude: dhaka.longitude,
    timezone: dhaka.timezone,
    panelTiltDeg: tilt,
    panelAzimuthDeg: 180,
  });
  const ctx = createPanelYieldContext(analysis, null)!;
  const footprint = getPanelBounds(0, 0, panelType.width, panelType.length);

  // ---------------------------------------------------------------------------------------
  // D8: a panel with an unusable rating has no yield estimate (it is not an estimate of 0 kWh).
  // Fails if estimatePanelYield returns a result for a non-positive or non-finite rating.
  // ---------------------------------------------------------------------------------------
  const valid = estimatePanelYield({ footprint, ratedPowerW: panelType.wattage, tiltDeg: tilt }, ctx);
  assert(valid !== null && valid.annualKWh > 0, 'D8: a 400 W panel on the roof centre has an estimate', `${valid?.annualKWh}`);
  for (const bad of [0, -400, NaN, Infinity, undefined as unknown as number, '400' as unknown as number]) {
    const r = estimatePanelYield({ footprint, ratedPowerW: bad, tiltDeg: tilt }, ctx);
    assert(r === null, `D8: rating ${String(bad)} => no estimate (null)`, r ? `got ${r.annualKWh} kWh` : undefined);
  }

  // Energy totals: such a panel is counted as "without estimate" and never makes capacity negative.
  const base: PlacedPanel = {
    id: 'p1', gridCol: 0, gridRow: 0, localX: 0, localZ: 0,
    width: panelType.width, length: panelType.length, orientation: 'portrait',
    tiltDegrees: tilt, wattage: panelType.wattage, exposureScore: 1,
    annualKWh: valid?.annualKWh, monthlyKWh: valid?.monthlyKWh, yieldBasis: valid?.basis,
  };
  const negative: PlacedPanel = { ...base, id: 'p2', wattage: -400, annualKWh: undefined, monthlyKWh: undefined, yieldBasis: undefined };
  const profile = calculateEnergyProfile(500, [base, negative], panelType);
  assert(profile.panelsWithoutYieldEstimate === 1, 'D8: panel with invalid rating counted as without estimate', `${profile.panelsWithoutYieldEstimate}`);
  assert(profile.installedCapacityKW >= 0.4, 'D8: invalid rating never lowers installed capacity below the valid panels', `${profile.installedCapacityKW} kW`);
  assert(profile.yieldBasis === 'mixed', 'D8: totals with an unestimated panel are labelled mixed', profile.yieldBasis);

  // ---------------------------------------------------------------------------------------
  // D7: the clear-sky fallback is never presented as weather data being unavailable while it
  // is still loading, the headline figures carry the basis, and the AI advisor is told the basis.
  // Fails if the loading reason is merged with "unavailable", or the advisor prompt calls
  // weather-adjusted generation clear-sky.
  // ---------------------------------------------------------------------------------------
  assert(buildWeatherCorrection(null, analysis).fallbackReason === NASA_NOT_LOADED_REASON, 'D7: no NASA data yet => the "not loaded" reason');
  assert(getYieldBasisNote('nasa_power_weather_adjusted', undefined) === 'weatherAdjusted', 'D7: weather-adjusted note');
  assert(getYieldBasisNote('clear_sky_unadjusted', NASA_NOT_LOADED_REASON) === 'clearSkyLoading', 'D7: fallback while loading => loading note');
  assert(getYieldBasisNote('clear_sky_unadjusted', 'NASA POWER data unavailable: HTTP 500') === 'clearSky', 'D7: fallback after a failed fetch => unavailable note');
  assert(getYieldBasisNote('mixed', undefined) === 'mixed' && getYieldBasisNote('unavailable', undefined) === 'unavailable', 'D7: mixed and unavailable notes');
  for (const lang of ['en', 'bn'] as const) {
    const fs = (translations as any)[lang].financialSummary;
    assert(typeof fs.yieldBasisClearSkyLoading === 'string' && fs.yieldBasisClearSkyLoading.length > 10 && fs.yieldBasisClearSkyLoading !== fs.yieldBasisClearSky, `D7: ${lang} has a separate loading note`);
  }
  const summarySrc = readFileSync('src/components/panels/FinancialSummary.tsx', 'utf8');
  assert(/data-testid="yield-basis-headline"/.test(summarySrc), 'D7: savings headline carries the basis note when it is not weather-adjusted');
  const weatherText = describeGenerationBasis('nasa_power_weather_adjusted');
  assert(!/clear-sky/i.test(weatherText) && /NASA POWER/.test(weatherText), 'D7: advisor prompt does not call weather-adjusted generation clear-sky', weatherText);
  assert(/no weather adjustment/i.test(describeGenerationBasis('clear_sky_unadjusted')), 'D7: advisor prompt states the clear-sky fallback');
  assert(!/clear-sky/i.test(describeGenerationBasis(undefined)) && !/clear-sky/i.test(describeGenerationBasis('bogus')), 'D7: unknown basis is not described as clear-sky');
  const advisorSrc = readFileSync('src/components/panels/AiAdvisorPanel.tsx', 'utf8');
  assert(/yieldBasis:\s*energy\.yieldBasis/.test(advisorSrc), 'D7: advisor request sends the yield basis');
  // E5: the one-page report names the weather basis and warns when it is not measured weather; the full
  // model is on the docs page. No user-facing text still cites the old 82% performance ratio.
  const reportSrc = readFileSync('src/components/ui/report/ReportSheet.tsx', 'utf8');
  assert(/methodWeather : copy\.methodClear/.test(reportSrc) && /view\.notice && /.test(reportSrc), 'E5: report shows the yield basis and its weather notice');
  for (const lang of ['en', 'bn'] as const) {
    const rm = (translations as any)[lang].report;
    assert(/NASA/.test(rm.methodWeather) && !/NASA/.test(rm.methodClear) && rm.clearSky.length > 10, `E5: ${lang} report tells NASA weather from the clear-sky fallback`);
  }
  const docsDataSrc = readFileSync('src/site/docs/text/reference.ts', 'utf8');
  assert(/Faiman/.test(docsDataSrc) && /Martin–Ruiz/.test(docsDataSrc), 'E5: docs page names the model parts');
  assert(!/82% performance ratio|৮২% পারফরম্যান্স/.test(docsDataSrc) && !/no separate temperature model/.test(docsDataSrc), 'E5: docs page no longer cites the 82% performance ratio');
  const cardSrc = readFileSync('src/components/panels/SolarAnalysisCard.tsx', 'utf8');
  assert(/getRoofMeanPoaKWhPerM2/.test(cardSrc) && !/monthlyFactors/.test(cardSrc), 'E5: analysis card irradiation comes from the yield model POA components');

  // ---------------------------------------------------------------------------------------
  // D2: shading loss is shown to whole percent. E4 uses NASA's diffuse share and a per-cell sky
  // view, but the sky is isotropic and occluders are boxes, so per-panel loss is still uncertain.
  // Fails if the panel card or hover card go back to one decimal place.
  // ---------------------------------------------------------------------------------------
  assert(formatShadingLossPct(7.64) === '8%' && formatShadingLossPct(0.4) === '0%' && formatShadingLossPct(null) === '—', 'D2: shading loss formatted to whole percent');
  // Both cards format their rows in panelDetailRows (U3) and render them through PanelDetails.
  for (const file of ['src/components/ui/panelDetailRows.ts']) {
    const src = readFileSync(file, 'utf8');
    assert(src.includes('formatShadingLossPct(') && !/loss\.toFixed\(1\)/.test(src), `D2: ${file} uses the whole-percent format`);
  }

  // ---------------------------------------------------------------------------------------
  // D3 / E3: the in-app docs must not claim a temperature derate. (docs wording for the new
  // model is task E5.) The Dhaka monthly shape against PVGIS is checked in the E3 block below.
  // ---------------------------------------------------------------------------------------
  const docsSrc = readFileSync('src/site/docs/text/reference.ts', 'utf8');
  assert(!docsSrc.includes('-0.38%/°C') && !docsSrc.includes('-০.৩৮%/°C'), 'D3: in-app docs do not claim a -0.38%/°C temperature derate (EN and BN)');

  // ---------------------------------------------------------------------------------------
  // E3: PR 0.82 is gone (it stood in for temperature and angle losses, which are now modelled, so
  // keeping it would count them twice). Fails if performanceRatio or a 0.82 factor comes back.
  // ---------------------------------------------------------------------------------------
  const listTs = (dir: string): string[] =>
    readdirSync(dir).flatMap((name) => {
      const full = join(dir, name);
      return statSync(full).isDirectory() ? listTs(full) : /\.tsx?$/.test(name) ? [full] : [];
    });
  const srcFiles = listTs('src');
  const withPr = srcFiles.filter((f) => /performanceRatio/.test(readFileSync(f, 'utf8')));
  assert(srcFiles.length > 50 && withPr.length === 0, 'E3: no performanceRatio anywhere in src', withPr.join(', '));
  const modelDirs = ['src/calculations', 'src/config', 'src/simulation', 'src/optimization', 'src/store', 'src/services'];
  const with082 = srcFiles.filter((f) => modelDirs.some((d) => f.replace(/\\/g, '/').startsWith(d)) && /\b0\.82\b/.test(readFileSync(f, 'utf8')));
  assert(with082.length === 0, 'E3: no 0.82 factor in model, config, store or service code', with082.join(', '));
  assert(!('performanceRatio' in SIMULATION_ASSUMPTIONS) && SIMULATION_ASSUMPTIONS.systemLossFraction === 0.14, 'E3: assumptions carry a 14% system loss and no performance ratio');
  // No double counting: unshaded, IAM = 1, f_T = 1 => exactly 0.86 × all-sky POA (E4: f_m = 1).
  const dhakaWeather = buildWeatherCorrection(parseNasaPowerPayload(toNasaPayload(dhaka), dhaka.latitude, dhaka.longitude), analysis);
  const dhakaPoa = sumPoaComponents(getUnshadedMonthlyPoaComponents(analysis, dhakaWeather));
  const ones = new Array(12).fill(1);
  const plain = calculateYieldFromPoa(1000, dhakaPoa, ones, { monthlyIamFactors: ones, monthlyTemperatureFactors: ones });
  assert(
    plain.every((v, m) => Math.abs(v - 0.86 * dhakaPoa[m]) < 1e-9),
    'E3: unshaded with IAM 1 and f_T 1 gives exactly 0.86 × POA (no other loss in the chain)'
  );

  // ---------------------------------------------------------------------------------------
  // E3 model pieces on real analyses.
  // ---------------------------------------------------------------------------------------
  const sumOf = (x: readonly number[]) => x.reduce((a, b) => a + b, 0);
  assert(
    analysis.monthlyClearSkyBeamPoaKWhPerM2.every((b, m) => Math.abs(b + analysis.monthlyClearSkyDiffusePoaKWhPerM2[m] - analysis.monthlyUnshadedPoaKWhPerM2[m]) < 0.2),
    'E3: analysis beam + diffuse = unshaded POA each month (±0.2 kWh/m² rounding)'
  );
  assert(analysis.monthlySamples.length === 12 && analysis.monthlySamples.every((s) => s.hours.length > 0 && s.hours.length === s.unshadedPoaWPerM2.length),
    'E3: analysis carries each month\'s sample hours and unshaded POA for the temperature model');
  const storedIam = getMonthlyBeamIam(analysis);
  const recomputedIam = getMonthlyBeamIam({ ...analysis, iamAngularLossCoefficient: NaN });
  assert(storedIam.every((v, m) => Math.abs(v - recomputedIam[m]) < 1e-3 && v > 0.9 && v < 1), 'E3: stored Σ beam×IAM and the per-sample recomputation agree (IAM 0.9–1)');
  const shadedCell = analysis.cells.filter((c) => !c.isObstacle && c.skyViewFactor > 0.3).sort((a, b) => a.annualKWhPerM2 - b.annualKWhPerM2)[0];
  const shadedShading = getFootprintShading({ minX: shadedCell.localX, maxX: shadedCell.localX, minZ: shadedCell.localZ, maxZ: shadedCell.localZ }, analysis)!;
  const shadedIam = getComponentIamFactors(getMonthlyPoaComponents(analysis, dhakaWeather, shadedShading), analysis);
  assert(shadedCell.annualKWhPerM2 < sumOf(analysis.monthlyUnshadedPoaKWhPerM2) - 1 && shadedIam.every((v) => v > 0.9 && v < 1),
    'E3: a shaded cell gets a valid glass-angle factor from its beam/diffuse mix');
  const dhakaRes = parseNasaPowerPayload(toNasaPayload(dhaka), dhaka.latitude, dhaka.longitude);
  const noWindMay = { ...dhakaRes, monthly: dhakaRes.monthly.map((m) => (m.month === 5 ? { ...m, windSpeed2mMS: undefined } : m)) };
  const holeCtx = createPanelYieldContext(analysis, noWindMay)!;
  const holeYield = estimatePanelYield({ footprint, ratedPowerW: 400, tiltDeg: tilt }, holeCtx)!;
  assert(
    holeYield.temperatureModelledMonths[4] === false && holeYield.monthlyTemperatureFactors[4] === 1 &&
      holeYield.temperatureModelledMonths.filter(Boolean).length === 11,
    'E3: a month without WS2M is not temperature-modelled (f_T = 1, flagged); other months are'
  );
  const p550 = estimatePanelYield({ footprint, ratedPowerW: 550, tiltDeg: tilt }, holeCtx)!;
  const p450 = estimatePanelYield({ footprint, ratedPowerW: 450, tiltDeg: tilt }, holeCtx)!;
  assert(p550.tempCoeffPmaxPerK === -0.004 && p550.tempCoeffSource === 'generic-c-Si-default' && p450.tempCoeffPmaxPerK === -0.003,
    'E3: 550 W (no technology stated) uses the generic −0.40 %/K; 450 W N-type uses −0.30 %/K');
  assert(valid!.yieldModelVersion === YIELD_MODEL_VERSION, 'E3: estimates carry the yield model version');
  // Review: an analysis without the E3 or E4 fields (older output shape) must give no estimate, never a
  // number computed without glass-angle, temperature or sky-view inputs.
  for (const field of ['monthlyClearSkyBeamPoaKWhPerM2', 'monthlyClearSkyDiffusePoaKWhPerM2', 'monthlyBeamIamWeightedPoaKWhPerM2', 'monthlySamples',
    'monthlyClearSkyBeamHorizontalKWhPerM2', 'skyViewRayCount'] as const) {
    const oldShape = { ...analysis } as Partial<AnnualAnalysisOutput>;
    delete oldShape[field];
    const r = estimatePanelYield({ footprint, ratedPowerW: 400, tiltDeg: tilt }, createPanelYieldContext(oldShape as AnnualAnalysisOutput, dhakaRes)!);
    assert(r === null, `E3/E4: analysis without ${field} => no estimate (null)`, r ? `got ${r.annualKWh} kWh` : undefined);
  }
  for (const field of ['skyViewFactor', 'monthlyBeamFraction'] as const) {
    const oldCells = { ...analysis, cells: analysis.cells.map((c) => { const copy = { ...c } as Partial<typeof c>; delete copy[field]; return copy as typeof c; }) };
    const r = estimatePanelYield({ footprint, ratedPowerW: 400, tiltDeg: tilt }, createPanelYieldContext(oldCells, dhakaRes)!);
    assert(r === null, `E4: cells without ${field} (version-2 analysis) => no estimate (null)`, r ? `got ${r.annualKWh} kWh` : undefined);
  }
  // Review: the temperature model uses local clock hours, so the analysis cache key includes the timezone.
  assert(
    getAnnualAnalysisCacheKey('b', 23.81, 90.41, 10, 180, 2026, 'Asia/Dhaka') !== getAnnualAnalysisCacheKey('b', 23.81, 90.41, 10, 180, 2026, 'UTC'),
    'E3: analysis cache key differs by timezone'
  );
  const utcAnalysis = runAnnualAnalysisSync({
    targetBuilding: bldg, allBuildings: INITIAL_BUILDINGS, cells: grid.cells,
    latitude: dhaka.latitude, longitude: dhaka.longitude, timezone: 'UTC', panelTiltDeg: tilt, panelAzimuthDeg: 180,
  });
  assert(utcAnalysis !== analysis && utcAnalysis.monthlySamples[0].hours[0] !== analysis.monthlySamples[0].hours[0],
    'E3: same coordinates in another timezone are not served the cached analysis (sample hours differ)');

  // ---------------------------------------------------------------------------------------
  // E3 + E4 validation against recorded PVGIS (fixtures only). 1 kWp, unshaded, 10° facing south,
  // generic c-Si γ −0.40 %/K (PVGIS models generic c-Si). Bands fixed in advance (Report A,
  // ROOFRAY_ROADMAP.md): annual ±5% Phoenix and London, ±7% Dhaka; monthly nRMSE < 6% Phoenix and
  // London; every Dhaka month ±30%. Irradiance (E4 all-sky POA vs PVGIS H(i)_m) is checked before
  // energy; the loss chain alone is checked as (E / POA) vs (PVGIS E / H(i)). No tuning.
  // ---------------------------------------------------------------------------------------
  const gammaBase = SIMULATION_ASSUMPTIONS.genericTempCoeffPmaxPerK;
  const analyses: Record<string, AnnualAnalysisOutput> = {};
  const unshadedChain = (loc: ReferenceLocation, opts?: YieldModelOptions, gamma: number = gammaBase) => {
    analyses[loc.id] ??= runAnnualAnalysisSync({
      targetBuilding: bldg, allBuildings: INITIAL_BUILDINGS, cells: grid.cells,
      latitude: loc.latitude, longitude: loc.longitude, timezone: loc.timezone, panelTiltDeg: tilt, panelAzimuthDeg: 180,
    });
    const a = analyses[loc.id];
    const ctxLoc = createPanelYieldContext(a, parseNasaPowerPayload(toNasaPayload(loc), loc.latitude, loc.longitude), opts)!;
    const comps = getUnshadedMonthlyPoaComponents(a, ctxLoc.weather);
    const h = sumPoaComponents(comps);
    const iam = getComponentIamFactors(comps, a, opts?.iamAngularLossCoefficient);
    const ft = getMonthlyTemperatureFactors(ctxLoc.temperature, gamma);
    const e = calculateYieldFromPoa(1000, h, ones, { monthlyIamFactors: iam, monthlyTemperatureFactors: ft });
    return { e, h, hIam: h.map((v, m) => v * iam[m]), hIamT: h.map((v, m) => v * iam[m] * ft[m]), modelled: ctxLoc.temperature!.modelledMonths, weather: ctxLoc.weather, comps };
  };
  const pct = (x: number) => `${(x * 100).toFixed(1)}%`;
  for (const id of ['dhaka', 'phoenix', 'london'] as const) {
    const loc = REFERENCE_LOCATIONS[id];
    const pv = PHYSICS_REFERENCE_LOCATIONS[id].pvgis;
    const r = unshadedChain(loc);
    const E = sumOf(r.e), H = sumOf(r.h);
    const pvE = loc.pvgisMonthlyKWhPerKWp, pvH = pv.planeOfArrayMonthlyKWhPerM2;
    const poaBias = H / sumOf(pvH) - 1;
    const annualBias = E / sumOf(pvE) - 1;
    const meanPv = sumOf(pvE) / 12;
    const dev = r.e.map((v, m) => v - pvE[m]);
    const nmbe = sumOf(dev) / 12 / meanPv;
    const nrmse = Math.sqrt(sumOf(dev.map((d) => d * d)) / 12) / meanPv;
    const mae = sumOf(dev.map(Math.abs)) / 12;
    const rel = r.e.map((v, m) => v / pvE[m] - 1);
    const worst = rel.reduce((w, v, m) => (Math.abs(v) > Math.abs(rel[w]) ? m : w), 0);
    const iamLossPct = (sumOf(r.hIam) / H - 1) * 100;
    const tempLossPct = (sumOf(r.hIamT) / sumOf(r.hIam) - 1) * 100;
    const chainRatio = (E / H) / (sumOf(pvE) / sumOf(pvH)) - 1;
    console.log(`  ℹ️  E4 ${id}: POA vs H(i) ${pct(poaBias)} [${r.h.map((v, m) => Math.round((v / pvH[m] - 1) * 100)).join(' ')}]; ` +
      `energy ${E.toFixed(0)} vs ${loc.pvgisAnnualKWhPerKWp} kWh/kWp (${pct(annualBias)}), nMBE ${pct(nmbe)}, nRMSE ${pct(nrmse)}, MAE ${mae.toFixed(1)} kWh, ` +
      `worst month ${worst + 1} ${pct(rel[worst])}; glass ${iamLossPct.toFixed(2)}% vs l_aoi ${pv.angleOfIncidenceLossPercent}%; ` +
      `temperature ${tempLossPct.toFixed(2)}% vs l_tg ${pv.temperatureIrradianceLossPercent}% (l_tg includes low-light loss, not modelled here)`);
    assert(r.modelled.every(Boolean), `E3 ${id}: temperature modelled every month from the recorded NASA fixture`);
    assert(r.weather.diffuseSourceMonths!.every((d) => d === 'nasa'), `E4 ${id}: diffuse horizontal from the recorded NASA fixture every month`);
    assert(Math.abs(chainRatio) <= 0.05, `E3 ${id}: loss chain E/POA within ±5% of PVGIS E/H(i) (${pct(chainRatio)})`);
    assert(Math.abs(iamLossPct - pv.angleOfIncidenceLossPercent) <= 1, `E3 ${id}: glass-angle loss ${iamLossPct.toFixed(2)}% within 1 pt of PVGIS l_aoi ${pv.angleOfIncidenceLossPercent}%`);
    if (id === 'dhaka') {
      assert(Math.abs(annualBias) <= 0.07, `E4 dhaka: annual energy within ±7% of PVGIS (${pct(annualBias)})`);
      assert(rel.every((d) => Math.abs(d) <= 0.3), `E4 dhaka: every month within ±30% of PVGIS (worst ${pct(rel[worst])})`, rel.map((d) => Math.round(d * 100)).join(' '));
    } else {
      assert(Math.abs(annualBias) <= 0.05, `E4 ${id}: annual energy within ±5% of PVGIS (${pct(annualBias)})`);
      assert(nrmse < 0.06, `E4 ${id}: monthly nRMSE below 6% (${pct(nrmse)})`);
    }
    if (id === 'london') {
      // E3 left London's irradiance +5.4% above PVGIS H(i) (clear-sky split under cloud). With NASA's
      // own diffuse the irradiance step must come out closer to PVGIS than that documented gap.
      assert(Math.abs(poaBias) < 0.054, `E4 london: irradiance step closer to PVGIS H(i) than E3's +5.4% gap (${pct(poaBias)})`);
    }
  }

  // Sensitivity (reported; direction asserted, never used to tune).
  for (const id of ['dhaka', 'phoenix', 'london'] as const) {
    const loc = REFERENCE_LOCATIONS[id];
    const E = (opts?: YieldModelOptions, gamma: number = gammaBase) => sumOf(unshadedChain(loc, opts, gamma).e);
    const base = E();
    const d = (v: number) => `${((v / base - 1) * 100).toFixed(2)}%`;
    const ar14 = E({ iamAngularLossCoefficient: 0.14 }), ar18 = E({ iamAngularLossCoefficient: 0.18 });
    const g30 = E(undefined, -0.003), g35 = E(undefined, -0.0035);
    const roof = E({ faimanU0: SIMULATION_ASSUMPTIONS.faimanRoofMountedU0WPerM2K, faimanU1: SIMULATION_ASSUMPTIONS.faimanRoofMountedU1WsPerM3K });
    console.log(`  ℹ️  E3 sensitivity ${id}: a_r 0.14 ${d(ar14)}, 0.18 ${d(ar18)}; γ −0.30 ${d(g30)}, −0.35 ${d(g35)} (base −0.40); roof-mounted U ${d(roof)}`);
    assert(ar14 > base && base > ar18, `E3 sensitivity ${id}: larger a_r => more glass-angle loss`);
    // Energy is monotonic in γ; its direction is the sign of the irradiance-weighted (T_mod − 25 °C):
    // hot sites lose with a larger |γ|, London (modules mostly below 25 °C) gains slightly.
    const hot = id !== 'london';
    assert(hot ? g30 > g35 && g35 > base : g30 < g35 && g35 < base, `E3 sensitivity ${id}: energy monotonic in γ (${hot ? 'decreasing' : 'increasing'} with |γ|)`);
    assert(roof < base, `E3 sensitivity ${id}: roof-mounted U values (hotter modules) lower the yield`);
  }

  // ---------------------------------------------------------------------------------------
  // E4: per-cell sky-view factor and NASA beam/diffuse decomposition (fixtures only).
  // ---------------------------------------------------------------------------------------
  const dhakaRes4 = parseNasaPowerPayload(toNasaPayload(dhaka), dhaka.latitude, dhaka.longitude);
  const bareRoof: Building = {
    id: 'e4-bare', name: 'Bare roof', type: 'commercial', position: [0, 0, 0], width: 20, length: 20, height: 10,
    roofType: 'flat', roofObstacles: [], parapetHeight: 0, defaultMonthlyKWh: 500,
  };
  const runFor = (target: Building, all: readonly Building[]) => runAnnualAnalysisSync({
    targetBuilding: target, allBuildings: all, cells: generateRoofGrid(target).cells,
    latitude: dhaka.latitude, longitude: dhaka.longitude, timezone: dhaka.timezone, panelTiltDeg: tilt, panelAzimuthDeg: 180,
  });
  // 1. No occluders and no parapet: SVF exactly 1 everywhere; shaded equals unshaded exactly.
  const bare = runFor(bareRoof, [bareRoof]);
  assert(bare.cells.length > 100 && bare.cells.every((c) => c.skyViewFactor === 1 && c.monthlyBeamFraction.every((f) => f === 1)),
    `E4: roof without occluders or parapet => SVF 1 and beam fraction 1 for every cell (${bare.cells.length} cells, ${bare.skyViewRayCount} rays)`);
  let bareExact = true;
  for (const res of [dhakaRes4, null]) {
    const ctxBare = createPanelYieldContext(bare, res)!;
    for (const [x, z] of [[0, 0], [-8, -8], [8, 7], [-7, 8]]) {
      const y = estimatePanelYield({ footprint: getPanelBounds(x, z, panelType.width, panelType.length), ratedPowerW: 400, tiltDeg: tilt }, ctxBare)!;
      if (!y || y.annualKWh !== y.unshadedAnnualKWh || y.skyViewFactor !== 1) bareExact = false;
    }
  }
  assert(bareExact, 'E4: unobstructed roof => every panel equals its unshaded reference exactly (NASA and clear-sky bases)');

  // 2. SVF in [0, 1] and deterministic on a real demo roof; shaded never exceeds unshaded.
  clearAnnualAnalysisCache();
  const again = runAnnualAnalysisSync({
    targetBuilding: bldg, allBuildings: INITIAL_BUILDINGS, cells: grid.cells,
    latitude: dhaka.latitude, longitude: dhaka.longitude, timezone: dhaka.timezone, panelTiltDeg: tilt, panelAzimuthDeg: 180,
  });
  assert(again !== analysis && analysis.cells.every((c, i) => c.skyViewFactor >= 0 && c.skyViewFactor <= 1 && c.skyViewFactor === again.cells[i].skyViewFactor),
    'E4: sky-view factors lie in [0, 1] and are identical on a fresh run (deterministic)');
  assert(analysis.cells.some((c) => !c.isObstacle && c.skyViewFactor < 1), 'E4: the demo roof (neighbours, obstacles, parapet) has cells with SVF < 1');

  // 3. A cell beside a tall wall loses sky and diffuse; a cell under open sky does not. The wall is a
  //    neighbour 3 m above the roof along the whole north edge. From the south edge it stays below
  //    the panel plane's horizon (3 m / 19.75 m < tan 10°), so that cell sees the whole sky in front.
  const wall: Building = {
    id: 'e4-wall', name: 'Wall', type: 'commercial', position: [0, 0, -10.5], width: 40, length: 1, height: 13,
    roofType: 'flat', roofObstacles: [], parapetHeight: 0, defaultMonthlyKWh: 0,
  };
  const walled = runFor(bareRoof, [bareRoof, wall]);
  const north = walled.cells.reduce((a, c) => (c.localZ < a.localZ || (c.localZ === a.localZ && Math.abs(c.localX) < Math.abs(a.localX)) ? c : a));
  const south = walled.cells.reduce((a, c) => (c.localZ > a.localZ || (c.localZ === a.localZ && Math.abs(c.localX) < Math.abs(a.localX)) ? c : a));
  const ctxWall = createPanelYieldContext(walled, dhakaRes4)!;
  const cellYield = (c: { localX: number; localZ: number }) =>
    estimatePanelYield({ footprint: { minX: c.localX, maxX: c.localX, minZ: c.localZ, maxZ: c.localZ }, ratedPowerW: 400, tiltDeg: tilt }, ctxWall)!;
  const yN = cellYield(north), yS = cellYield(south);
  const unshadedSky = getUnshadedMonthlyPoaComponents(walled, ctxWall.weather).skyDiffuse;
  assert(north.skyViewFactor < 0.9 && yN.monthlyPoaComponents.skyDiffuse.every((v, m) => v < unshadedSky[m]),
    `E4: cell beside the wall has SVF ${north.skyViewFactor} < 0.9 and loses diffuse every month`);
  assert(south.skyViewFactor === 1 && yS.monthlyPoaComponents.skyDiffuse.every((v, m) => v === unshadedSky[m]),
    `E4: cell under open sky keeps SVF 1 and the full diffuse (SVF ${south.skyViewFactor})`);

  // 4. No double counting. On a horizontal plane (tilt 0, R_b = 1, no ground view) the unshaded
  //    components must add up to NASA's global horizontal exactly, with the beam term = H − D and the
  //    sky term = D: each part of H counted once. At the 10° tilt each term is its own transposition.
  const flat = runAnnualAnalysisSync({
    targetBuilding: bareRoof, allBuildings: [bareRoof], cells: generateRoofGrid(bareRoof).cells,
    latitude: dhaka.latitude, longitude: dhaka.longitude, timezone: dhaka.timezone, panelTiltDeg: 0, panelAzimuthDeg: 180,
  });
  const flatWeather = buildWeatherCorrection(dhakaRes4, flat);
  const flatComps = getUnshadedMonthlyPoaComponents(flat, flatWeather);
  const Hd = dhakaRes4.monthly.map((e, m) => e.allSkyIrradianceKWhM2Day * DAYS_IN_MONTH_NON_LEAP[m]);
  const Dd = dhakaRes4.monthly.map((e, m) => e.diffuseIrradianceKWhM2Day! * DAYS_IN_MONTH_NON_LEAP[m]);
  assert(flatComps.beam.every((b, m) => Math.abs(b - (Hd[m] - Dd[m])) < 1e-9 && Math.abs(flatComps.skyDiffuse[m] - Dd[m]) < 1e-9 && flatComps.ground[m] === 0) &&
    sumPoaComponents(flatComps).every((v, m) => Math.abs(v - Hd[m]) < 1e-9),
    'E4: horizontal unobstructed plane => beam = H − D, sky = D, ground 0, sum = H (no double counting)');
  const tiltComps = getUnshadedMonthlyPoaComponents(bare, buildWeatherCorrection(dhakaRes4, bare));
  const cb = Math.cos((tilt * Math.PI) / 180);
  assert(tiltComps.beam.every((b, m) => {
    const rb = bare.monthlyClearSkyBeamPoaKWhPerM2[m] / bare.monthlyClearSkyBeamHorizontalKWhPerM2[m];
    return Math.abs(b - (Hd[m] - Dd[m]) * rb) < 1e-9 &&
      Math.abs(tiltComps.skyDiffuse[m] - Dd[m] * (1 + cb) / 2) < 1e-9 &&
      Math.abs(tiltComps.ground[m] - Hd[m] * SIMULATION_ASSUMPTIONS.groundReflectanceAlbedo * (1 - cb) / 2) < 1e-9;
  }), 'E4: 10° unobstructed => B_h·R_b + D·(1+cosβ)/2 + H·ρ·(1−cosβ)/2, each part of H transposed once');

  // 6. Sky-view estimator resolution against analytic uniform horizons (review). Same ray set and
  //    weights as the raycast, fed a horizon function. Horizontal panel: SVF = 1 − sin²(h). Tilted
  //    panels: reference integral of cosθ over the sky above h in front of the plane, on a fine grid
  //    (900 × 900 midpoints). Tolerance ±0.02 SVF.
  const svfReference = (tiltDeg: number, hDeg: number) => {
    const n = [0, Math.cos((tiltDeg * Math.PI) / 180), Math.sin((tiltDeg * Math.PI) / 180)];
    let all = 0, open = 0;
    const N = 900;
    for (let i = 0; i < N; i++) {
      const el = ((i + 0.5) / N) * (Math.PI / 2);
      for (let j = 0; j < N; j++) {
        const az = ((j + 0.5) / N) * 2 * Math.PI;
        const c = Math.sin(az) * Math.cos(el) * n[0] + Math.sin(el) * n[1] - Math.cos(az) * Math.cos(el) * n[2];
        if (c <= 0) continue;
        all += c * Math.cos(el);
        if (el >= (hDeg * Math.PI) / 180) open += c * Math.cos(el);
      }
    }
    return open / all;
  };
  const svfErrors: string[] = [];
  let svfWorst = 0;
  for (const t of [0, 10, 30]) {
    const rays = buildSkyViewRaySet(t, 180);
    for (const hDeg of [5, 10, 20, 30, 45, 60]) {
      const est = skyViewFactorForHorizon(rays, () => (hDeg * Math.PI) / 180);
      const ref = t === 0 ? 1 - Math.sin((hDeg * Math.PI) / 180) ** 2 : svfReference(t, hDeg);
      svfWorst = Math.max(svfWorst, Math.abs(est - ref));
      if (Math.abs(est - ref) > 0.02) svfErrors.push(`tilt ${t}° horizon ${hDeg}°: ${est.toFixed(3)} vs ${ref.toFixed(3)}`);
    }
  }
  assert(svfErrors.length === 0, `E4: sky-view estimator within ±0.02 of analytic uniform horizons (tilt 0/10/30°, horizon 5–60°; worst ${svfWorst.toFixed(4)})`, svfErrors.join('; '));
  const r0 = buildSkyViewRaySet(0, 180);
  assert(skyViewFactorForHorizon(r0, () => 0) === 1 && skyViewFactorForHorizon(r0, () => Math.PI / 2) === 0,
    'E4: estimator limits: no horizon => 1, horizon at the zenith => 0');

  // 7. High-latitude winter (review): 65°N in December the sun stays within ~1.6° of the horizon.
  //    Beam sums are stored unrounded, so R_b and IAM_b stay finite; every component is finite and ≥ 0.
  const north65 = runAnnualAnalysisSync({
    targetBuilding: bareRoof, allBuildings: [bareRoof], cells: generateRoofGrid(bareRoof).cells,
    latitude: 65, longitude: 0, timezone: 'UTC', panelTiltDeg: tilt, panelAzimuthDeg: 180,
  });
  const res65: SolarResourceData = {
    available: true, latitude: 65, longitude: 0, retrievalDate: '2026-12-14', source: 'synthetic', license: 'n/a',
    annualAverageAllSkyKWhM2Day: 2, annualAverageClearSkyKWhM2Day: 3, averageCloudPenaltyPercent: 30, cached: false,
    monthly: Array.from({ length: 12 }, (_, i) => ({
      month: i + 1, monthName: '', allSkyIrradianceKWhM2Day: i === 11 ? 0.05 : 2, clearSkyIrradianceKWhM2Day: i === 11 ? 0.08 : 3,
      cloudinessClearnessIndex: 0.6, ambientTempC: null, diffuseIrradianceKWhM2Day: i === 11 ? 0.04 : 1,
    })),
  };
  const dec = 11;
  const decBeamH = north65.monthlyClearSkyBeamHorizontalKWhPerM2[dec];
  const decRb = north65.monthlyClearSkyBeamPoaKWhPerM2[dec] / decBeamH;
  const comps65 = getUnshadedMonthlyPoaComponents(north65, buildWeatherCorrection(res65, north65));
  const y65 = estimatePanelYield({ footprint: getPanelBounds(0, 0, panelType.width, panelType.length), ratedPowerW: 400, tiltDeg: tilt }, createPanelYieldContext(north65, res65)!)!;
  assert(decBeamH > 0 && Number.isFinite(decRb) && decRb > 0 &&
    [comps65.beam[dec], comps65.skyDiffuse[dec], comps65.ground[dec]].every((v) => Number.isFinite(v) && v >= 0) && comps65.beam[dec] > 0 &&
    Number.isFinite(y65.monthlyKWh[dec]) && y65.monthlyKWh[dec] >= 0 && y65.monthlyIamFactors.every(Number.isFinite),
    `E4: 65°N December keeps a finite transposition (horizontal beam ${decBeamH.toExponential(2)} kWh/m², R_b ${decRb.toFixed(2)}) and finite, non-negative components`);

  // 5. Demo buildings (Report A): auto layouts on the eight demo buildings, Dhaka NASA fixture.
  //    Layout shading loss = 1 − Σ annual / Σ unshaded. Bounds from the computed geometry, same code,
  //    beam fractions unchanged: lower = full sky (every cell SVF 1); upper = every layout cell at the
  //    layout's minimum computed SVF. Report A's uniform 0.85 sky view was a placeholder guess made
  //    before the raycast existed (lead decision 2026-12-14): reported as information only.
  //    No panel gains from cloud.
  const withSkyView = (a: AnnualAnalysisOutput, v: number): AnnualAnalysisOutput => ({ ...a, cells: a.cells.map((c) => ({ ...c, skyViewFactor: c.isObstacle ? 0 : v })) });
  for (const demo of INITIAL_BUILDINGS) {
    const dGrid = generateRoofGrid(demo);
    const dA = runAnnualAnalysisSync({
      targetBuilding: demo, allBuildings: INITIAL_BUILDINGS, cells: dGrid.cells,
      latitude: dhaka.latitude, longitude: dhaka.longitude, timezone: dhaka.timezone, panelTiltDeg: tilt, panelAzimuthDeg: 180,
    });
    const dCtx = createPanelYieldContext(dA, dhakaRes4)!;
    const layout = placeSolarPanels(demo, convertAnnualOutputToSolarAnalysisResult(dA, demo, dGrid.cols, dGrid.rows).cells, panelType, undefined, undefined, dCtx);
    const lossFor = (c: PanelYieldContext) => {
      let e = 0, u = 0, gains = 0;
      for (const p of layout.panels) {
        const y = estimatePanelYield({ footprint: getPanelBounds(p.localX, p.localZ, p.width, p.length), ratedPowerW: p.wattage, tiltDeg: p.tiltDegrees }, c)!;
        e += y.annualKWh; u += y.unshadedAnnualKWh;
        if (y.annualKWh > y.unshadedAnnualKWh) gains++;
      }
      return { loss: 1 - e / u, gains };
    };
    const inLayout = (c: { localX: number; localZ: number }) => layout.panels.some((p) => {
      const b = getPanelBounds(p.localX, p.localZ, p.width, p.length);
      return c.localX >= b.minX && c.localX <= b.maxX && c.localZ >= b.minZ && c.localZ <= b.maxZ;
    });
    const layoutCells = dA.cells.filter((c) => !c.isObstacle && inLayout(c));
    const layoutSvf = layoutCells.map((c) => c.skyViewFactor);
    const minSvf = Math.min(...layoutSvf);
    const meanSvf = sumOf(layoutSvf) / layoutSvf.length;
    const atMin: AnnualAnalysisOutput = { ...dA, cells: dA.cells.map((c) => (!c.isObstacle && inLayout(c) ? { ...c, skyViewFactor: minSvf } : c)) };
    const actual = lossFor(dCtx);
    const fullSky = lossFor({ ...dCtx, annualAnalysis: withSkyView(dA, 1) });
    const minSky = lossFor({ ...dCtx, annualAnalysis: atMin });
    const sky085 = lossFor({ ...dCtx, annualAnalysis: withSkyView(dA, 0.85) });
    const within = fullSky.loss <= actual.loss + 1e-12 && actual.loss <= minSky.loss + 1e-12;
    assert(layout.panels.length > 0 && within,
      `E4 demo ${demo.id}: layout shading loss ${pct(actual.loss)} between full sky ${pct(fullSky.loss)} and layout-minimum sky view ${minSvf.toFixed(3)} ${pct(minSky.loss)} (${layout.panels.length} panels)`);
    console.log(`  ℹ️  E4 demo ${demo.id}: layout SVF mean ${meanSvf.toFixed(3)}, min ${minSvf.toFixed(3)}; uniform 0.85 sky view (information only, Report A placeholder) ${pct(sky085.loss)}`);
    if (demo.id === 'bldg-3') {
      // Sanity: bldg-3's low sky view is geometric. Its tall neighbour bldg-2 (26 m) stands just south
      // (+Z) of it, so the sky view falls towards the south edge: the southern third of the roof has a
      // lower mean SVF than the northern third, and the lowest-SVF cell lies in the southern half.
      const open = dA.cells.filter((c) => !c.isObstacle);
      const zs = open.map((c) => c.localZ);
      const zMin = Math.min(...zs), zMax = Math.max(...zs), span = zMax - zMin;
      const meanOf = (cs: typeof open) => sumOf(cs.map((c) => c.skyViewFactor)) / cs.length;
      const southThird = meanOf(open.filter((c) => c.localZ >= zMax - span / 3));
      const northThird = meanOf(open.filter((c) => c.localZ <= zMin + span / 3));
      const lowest = open.reduce((a, c) => (c.skyViewFactor < a.skyViewFactor ? c : a));
      const tall = INITIAL_BUILDINGS.find((b) => b.id === 'bldg-2')!;
      assert(tall.position[2] - tall.length / 2 > demo.position[2] + demo.length / 2 && tall.height > demo.height + 10,
        'E4 sanity: bldg-2 is a taller neighbour south of bldg-3 (fixture geometry)');
      assert(southThird < northThird && lowest.localZ > zMin + span / 2,
        `E4 sanity: bldg-3 sky view falls towards bldg-2 (south third ${southThird.toFixed(3)} < north third ${northThird.toFixed(3)}; lowest SVF ${lowest.skyViewFactor} at z ${lowest.localZ.toFixed(2)} in the southern half)`);
    }
    assert(actual.gains === 0, `E4 demo ${demo.id}: no panel exceeds its unshaded reference`);
  }

  console.log(`\n========================================`);
  console.log(`Yield Accuracy Audit Tests: ${passed} passed, ${failed} failed.`);
  console.log(`========================================\n`);
  return { passed, failed };
}

const isDirectRun = typeof process !== 'undefined' && process.argv[1]?.replace(/\\/g, '/').endsWith('tests/yieldAccuracyAudit.test.ts');
if (isDirectRun) {
  runYieldAccuracyAuditTests().then((r) => process.exit(r.failed > 0 ? 1 : 0));
}
