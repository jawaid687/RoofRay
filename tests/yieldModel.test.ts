/**
 * Canonical Yield Model test suite (P0-1).
 * Covers determinism, automatic/manual parity, location and monthly weather behaviour,
 * fallback labelling, invalid inputs, shading, totals, downstream consumers, golden values
 * and a documented comparison against recorded PVGIS reference data.
 */

import { INITIAL_BUILDINGS } from '../src/data/buildings';
import { PANEL_TYPES } from '../src/data/panelTypes';
import { SIMULATION_ASSUMPTIONS } from '../src/config/assumptions';
import { generateRoofGrid } from '../src/simulation/roofGrid';
import { runAnnualAnalysisSync, convertAnnualOutputToSolarAnalysisResult, AnnualAnalysisOutput, AnnualCellResult } from '../src/simulation/annualAnalysis';
import {
  buildWeatherCorrection,
  calculateYieldFromPoa,
  createPanelYieldContext,
  estimatePanelYield,
  DAYS_IN_MONTH_NON_LEAP,
  PanelYieldContext,
  getComponentIamFactors,
  getMonthlyTemperatureFactors,
  getRoofMeanPoaKWhPerM2,
  getUnshadedMonthlyPoaComponents,
  sumPoaComponents,
  YIELD_MODEL_VERSION,
} from '../src/calculations/yieldModel';
import { martinRuizGroundDiffuseIam, martinRuizSkyDiffuseIam } from '../src/calculations/moduleLosses';
import { placeSolarPanels } from '../src/optimization/panelPlacement';
import { runOptimization } from '../src/optimization/optimizationEngine';
import { evaluatePanelSolarPotential, validatePanelPlacement, getPanelBounds } from '../src/optimization/manualPlacement';
import { calculateEnergyProfile } from '../src/calculations/energy';
import { calculateFinancials } from '../src/calculations/financial';
import { calculateEmissions } from '../src/calculations/emissions';
import { parseNasaPowerPayload, SolarResourceData } from '../src/services/solarResourceService';
import { REFERENCE_LOCATIONS, toNasaPayload, ReferenceLocation } from './fixtures/solarReferenceData';
import { useSolarStore } from '../src/store/useSolarStore';
import { PlacedPanel } from '../src/types';

export async function runYieldModelTests() {
  console.log('⚡ Starting Canonical Yield Model Test Suite (P0-1)...\n');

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

  const near = (a: number, b: number, tol = 1e-9) => Math.abs(a - b) <= tol;

  const bldg = INITIAL_BUILDINGS[0]; // Apex Lofts, has neighbour shading and rooftop obstacles
  const grid = generateRoofGrid(bldg);
  const panelType = PANEL_TYPES[0]; // 400 W
  const tilt = SIMULATION_ASSUMPTIONS.installedPanelTiltDeg;

  function analyse(loc: ReferenceLocation): AnnualAnalysisOutput {
    return runAnnualAnalysisSync({
      targetBuilding: bldg,
      allBuildings: INITIAL_BUILDINGS,
      cells: grid.cells,
      latitude: loc.latitude,
      longitude: loc.longitude,
      timezone: loc.timezone,
      panelTiltDeg: tilt,
      panelAzimuthDeg: loc.latitude >= 0 ? 180 : 0,
    });
  }
  function nasa(loc: ReferenceLocation): SolarResourceData {
    return parseNasaPowerPayload(toNasaPayload(loc), loc.latitude, loc.longitude);
  }

  const dhaka = REFERENCE_LOCATIONS.dhaka;
  const dhakaAnalysis = analyse(dhaka);
  const dhakaCtx = createPanelYieldContext(dhakaAnalysis, nasa(dhaka))!;
  const dhakaClearCtx = createPanelYieldContext(dhakaAnalysis, null)!;
  const legacy = convertAnnualOutputToSolarAnalysisResult(dhakaAnalysis, bldg, grid.cols, grid.rows);

  // ---------------------------------------------------------------------------------------
  // 1. Golden values with fully documented synthetic inputs
  // ---------------------------------------------------------------------------------------
  // E3: PR 0.82 replaced by the 14% system loss; glass-angle and temperature factors default to 1.
  // POA 150 kWh/m² every month, factor 0.8 every month, 400 W, IAM 1, f_T 1, system loss 14%:
  //   E_m = 0.4 kW × 150 kWh/m² / 1 kW/m² × 0.8 × 0.86 = 41.28 kWh ; annual = 495.36 kWh
  const golden = calculateYieldFromPoa(400, new Array(12).fill(150), new Array(12).fill(0.8));
  assert(near(golden[0], 41.28, 1e-9), `Golden: monthly kWh = 0.4 × 150 × 0.8 × 0.86 = 41.28 (got ${golden[0]})`);
  assert(near(golden.reduce((a, b) => a + b, 0), 495.36, 1e-9), 'Golden: annual kWh = 495.36');
  const withFactors = calculateYieldFromPoa(400, new Array(12).fill(150), new Array(12).fill(0.8), {
    monthlyIamFactors: new Array(12).fill(0.95), monthlyTemperatureFactors: new Array(12).fill(0.9),
  });
  assert(near(withFactors[0], 41.28 * 0.95 * 0.9, 1e-9), 'Golden: IAM and f_T multiply the month (41.28 × 0.95 × 0.9)');

  // Synthetic analysis: 4 cells covered by the footprint. Cells 0-1 unshaded (clear-sky POA
  // 150/month, beam fraction s 1, sky view 1); cells 2-3 shaded (60/month = beam 45 + diffuse 15,
  // s = 45/135 = 1/3, sky view 0.8). Footprint means: s = 2/3, SVF = 0.9. Model clear-sky GHI
  // 200 kWh/m²/month with horizontal beam 180 => R_b = 135 / 180 = 0.75. NASA all-sky 4.0,
  // clear-sky 5.0, diffuse 1.5 kWh/m²/day. f_m (display only since E4) = 4.0 × days_m / 200.
  const synthCell = (x: number, z: number, poa: number, s: number, svf: number): AnnualCellResult => ({
    gridX: 0, gridZ: 0, localX: x, localZ: z, worldX: x, worldY: 0, worldZ: z,
    annualExposureScore: poa / 150, annualKWhPerM2: poa * 12, monthlyKWhPerM2: new Array(12).fill(poa),
    classification: 'excellent', isObstacle: false, monthlyBeamFraction: new Array(12).fill(s), skyViewFactor: svf,
  });
  const synthAnalysis: AnnualAnalysisOutput = {
    buildingId: 'synthetic', cacheKey: 'synthetic', executionTimeMs: 0, totalSamples: 0, totalCells: 4,
    cells: [synthCell(0, 0, 150, 1, 1), synthCell(0.5, 0, 150, 1, 1), synthCell(0, 0.5, 60, 1 / 3, 0.8), synthCell(0.5, 0.5, 60, 1 / 3, 0.8)],
    averageAnnualExposure: 0.7, averageAnnualKWhPerM2: 1260, monthlyAveragesKWhPerM2: new Array(12).fill(105),
    excellentArea: 0, goodArea: 0, poorArea: 0, obstacleArea: 0, recommendedArea: 0, totalRoofArea: 1,
    latitude: 10, longitude: 20, panelTiltDeg: tilt, panelAzimuthDeg: 180,
    monthlyUnshadedPoaKWhPerM2: new Array(12).fill(150), monthlyClearSkyGhiKWhPerM2: new Array(12).fill(200),
    // E3 fields: unshaded beam 135 + diffuse 15 = 150; beam glass-angle factor 0.95 (128.25 / 135).
    monthlyClearSkyBeamPoaKWhPerM2: new Array(12).fill(135), monthlyClearSkyDiffusePoaKWhPerM2: new Array(12).fill(15),
    monthlyBeamIamWeightedPoaKWhPerM2: new Array(12).fill(128.25), iamAngularLossCoefficient: 0.16,
    monthlySamples: Array.from({ length: 12 }, () => ({ hours: [], unshadedPoaWPerM2: [], beamPoaWPerM2: [], cosIncidence: [] })),
    // E4 fields
    monthlyClearSkyBeamHorizontalKWhPerM2: new Array(12).fill(180), skyViewRayCount: 122,
  };
  const synthResource: SolarResourceData = {
    available: true, latitude: 10, longitude: 20, retrievalDate: '2026-12-12', source: 'synthetic', license: 'n/a',
    annualAverageAllSkyKWhM2Day: 4, annualAverageClearSkyKWhM2Day: 5, averageCloudPenaltyPercent: 20, cached: false,
    monthly: Array.from({ length: 12 }, (_, i) => ({
      month: i + 1, monthName: '', allSkyIrradianceKWhM2Day: 4, clearSkyIrradianceKWhM2Day: 5,
      cloudinessClearnessIndex: 0.8, ambientTempC: null, diffuseIrradianceKWhM2Day: 1.5,
    })),
  };
  const synthWeather = buildWeatherCorrection(synthResource, synthAnalysis);
  assert(synthWeather.basis === 'nasa_power_weather_adjusted', 'Synthetic NASA data produces a weather-adjusted basis');
  assert(
    synthWeather.monthlyFactors.every((f, m) => near(f, (4 * DAYS_IN_MONTH_NON_LEAP[m]) / 200)),
    'Monthly factor f_m = NASA all-sky × days_m / model clear-sky GHI (Jan 0.62, Feb 0.56)'
  );
  assert(
    synthWeather.monthlyCloudAttenuation!.every((c) => near(c, 0.8)) &&
      synthWeather.monthlyFactors.every((f, m) => near(f, synthWeather.monthlyCloudAttenuation![m] * synthWeather.monthlyClearSkyCalibration![m])),
    'f_m decomposes into NASA cloud attenuation (0.8) × clear-sky model calibration'
  );
  const synthCtx: PanelYieldContext = { annualAnalysis: synthAnalysis, weather: synthWeather };
  const synthFootprint = { minX: -0.1, maxX: 0.6, minZ: -0.1, maxZ: 0.6 };
  const synthYield = estimatePanelYield({ footprint: synthFootprint, ratedPowerW: 400, tiltDeg: tilt }, synthCtx)!;
  // E4 decomposition, January (31 days): H = 124, D = 46.5, B_h = 77.5 kWh/m².
  //   beam   = 77.5 × 0.75 × 2/3                    = 38.75
  //   sky    = 46.5 × (1 + cos10°)/2 × 0.9           = 41.532
  //   ground = 124 × 0.18 × (1 − cos10°)/2           = 0.16955  (not shaded)
  // Glass angle: IAM_b 0.95 (128.25 / 135), F_d(10°) 0.95205, F_g(10°) 0.44579 (pvlib ground term).
  // No temperature inputs (T2M null) => f_T = 1. E_Jan = 0.4 × Σ comp × IAM × 0.86 = 26.29 kWh.
  const fd = martinRuizSkyDiffuseIam(tilt, 0.16);
  const fg = martinRuizGroundDiffuseIam(tilt, 0.16);
  assert(near(fd, 0.95205, 1e-5), `Golden: Martin–Ruiz sky-diffuse factor at 10° = 0.95205 (got ${fd})`);
  assert(near(fg, 0.44579, 1e-5), `Golden: Martin–Ruiz ground-diffuse factor at 10° = 0.44579 (pvlib ground term, got ${fg})`);
  const cosT = Math.cos((tilt * Math.PI) / 180);
  const janBeam = 77.5 * 0.75 * (2 / 3), janSky = 46.5 * ((1 + cosT) / 2) * 0.9, janGround = 124 * 0.18 * ((1 - cosT) / 2);
  const comp = synthYield.monthlyPoaComponents;
  assert(near(comp.beam[0], janBeam, 1e-9) && near(comp.skyDiffuse[0], janSky, 1e-9) && near(comp.ground[0], janGround, 1e-9),
    `Golden: January components beam ${janBeam.toFixed(3)}, sky ${janSky.toFixed(3)}, ground ${janGround.toFixed(5)} kWh/m²`);
  const synthIam = (janBeam * 0.95 + janSky * fd + janGround * fg) / (janBeam + janSky + janGround);
  assert(near(synthYield.monthlyIamFactors[0], synthIam, 1e-12), `Golden: footprint glass-angle factor ${synthIam.toFixed(6)}`);
  assert(synthYield.monthlyKWh[0] === 26.3 && synthYield.monthlyKWh[1] === 23.7,
    `Golden: January 26.3 and February 23.7 kWh (own month totals) (got ${synthYield.monthlyKWh[0]}, ${synthYield.monthlyKWh[1]})`);
  assert(synthYield.annualKWh === 310, `Golden: synthetic shaded panel = 310 kWh (got ${synthYield.annualKWh})`);
  // Unshaded reference: s = 1, SVF = 1 => 401.9 kWh.
  assert(synthYield.unshadedAnnualKWh === 402, `Golden: unshaded reference = 402 kWh (got ${synthYield.unshadedAnnualKWh})`);
  assert(near(synthYield.skyViewFactor, 0.9, 1e-12) && synthYield.diffuseSourceMonths!.every((d) => d === 'nasa'), 'Golden: footprint sky view 0.9; diffuse from NASA every month');
  assert(
    synthYield.temperatureModelledMonths.every((m) => !m) && synthYield.monthlyTemperatureFactors.every((f) => f === 1),
    'Temperature: no T2M => not modelled, f_T = 1, flagged per month (nothing invented)'
  );
  assert(synthYield.yieldModelVersion === YIELD_MODEL_VERSION && YIELD_MODEL_VERSION === 3, 'Version: result carries YIELD_MODEL_VERSION 3');
  // Clear-sky fallback: beam 135 × 2/3 + diffuse 15 × 0.9 = 103.5 kWh/m² every month, no ground term;
  // 0.4 × 103.5 × IAM 0.950267 × 0.86 × 12 months = 406.0 kWh; unshaded 150/month => 588 kWh.
  const synthClear = estimatePanelYield({ footprint: synthFootprint, ratedPowerW: 400, tiltDeg: tilt }, { annualAnalysis: synthAnalysis, weather: buildWeatherCorrection(null, synthAnalysis) })!;
  assert(synthClear.monthlyPoaComponents.beam.every((v) => near(v, 90, 1e-9)) && synthClear.monthlyPoaComponents.skyDiffuse.every((v) => near(v, 13.5, 1e-9)) &&
    synthClear.monthlyPoaComponents.ground.every((v) => v === 0) && synthClear.annualKWh === 406 && synthClear.unshadedAnnualKWh === 588,
    `Golden: clear-sky fallback = B_clear × s + D_clear × SVF (406 kWh, unshaded 588) (got ${synthClear.annualKWh}, ${synthClear.unshadedAnnualKWh})`);
  assert(synthClear.diffuseSourceMonths === null, 'Fallback: no diffuse source on the clear-sky basis');
  // E5: the roof-average irradiation shown in the analysis card uses the same POA components as the
  // energy (shading, sky view, NASA diffuse, ground term), over non-obstacle cells only. Here every
  // cell has mean s = 2/3 and SVF = 0.9, so the roof mean equals the footprint components (Jan 80.451).
  const roofMean = getRoofMeanPoaKWhPerM2(synthAnalysis, synthWeather)!;
  assert(near(roofMean.monthly[0], janBeam + janSky + janGround, 1e-9) && near(roofMean.annual, sumPoaComponents(comp).reduce((a, b) => a + b, 0), 1e-9),
    `Roof mean POA = same components as panel energy (Jan ${roofMean.monthly[0].toFixed(3)}), not clear-sky cells × horizontal factors`);
  const withObstacle: AnnualAnalysisOutput = { ...synthAnalysis, cells: [...synthAnalysis.cells, { ...synthCell(1, 1, 0, 0, 0), isObstacle: true, classification: 'obstacle' }] };
  assert(near(getRoofMeanPoaKWhPerM2(withObstacle, synthWeather)!.annual, roofMean.annual, 1e-9), 'Roof mean POA excludes obstacle cells');
  const roofClear = getRoofMeanPoaKWhPerM2(synthAnalysis, buildWeatherCorrection(null, synthAnalysis))!;
  assert(near(roofClear.annual, 12 * 103.5, 1e-9), 'Roof mean POA on the clear-sky fallback = B_clear × s + D_clear × SVF (103.5 per month)');
  assert(getRoofMeanPoaKWhPerM2({ ...synthAnalysis, cells: [] }, synthWeather) === null, 'Roof mean POA is null without usable cells');

  // Diffuse fallback per month: without NASA diffuse in March, D = H × clear-sky diffuse share (20/200).
  const noMarchDiff: SolarResourceData = { ...synthResource, monthly: synthResource.monthly.map((e) => (e.month === 3 ? { ...e, diffuseIrradianceKWhM2Day: undefined } : e)) };
  const marchWeather = buildWeatherCorrection(noMarchDiff, synthAnalysis);
  const marchYield = estimatePanelYield({ footprint: synthFootprint, ratedPowerW: 400, tiltDeg: tilt }, { annualAnalysis: synthAnalysis, weather: marchWeather })!;
  assert(marchWeather.diffuseSourceMonths![2] === 'clear_sky_model' && marchWeather.diffuseSourceMonths!.filter((d) => d === 'nasa').length === 11 &&
    near(marchYield.monthlyPoaComponents.skyDiffuse[2], 124 * 0.1 * ((1 + cosT) / 2) * 0.9, 1e-9),
    'Diffuse fallback: a month without NASA diffuse uses the clear-sky model share, labelled per month (nothing invented)');
  const diffAboveGlobal: SolarResourceData = { ...synthResource, monthly: synthResource.monthly.map((e) => (e.month === 4 ? { ...e, diffuseIrradianceKWhM2Day: 4.5 } : e)) };
  assert(buildWeatherCorrection(diffAboveGlobal, synthAnalysis).diffuseSourceMonths![3] === 'clear_sky_model', 'Diffuse fallback: diffuse above global is invalid and not used');
  // Review: D = 0 with H > 0 is invalid (falls back to the labelled clear-sky share). The service
  // validates raw D ≤ raw H but stores H rounded to 0.01: raw D 4.003 with stored H 4.00 is valid
  // (both rounded the same way) and is capped at H, never above it.
  const zeroDiff: SolarResourceData = { ...synthResource, monthly: synthResource.monthly.map((e) => (e.month === 5 ? { ...e, diffuseIrradianceKWhM2Day: 0 } : e)) };
  const zeroDiffWeather = buildWeatherCorrection(zeroDiff, synthAnalysis);
  assert(zeroDiffWeather.diffuseSourceMonths![4] === 'clear_sky_model' && zeroDiffWeather.monthlyNasaDiffuseHorizontalKWhPerM2![4] === null,
    'Diffuse fallback: D = 0 with H > 0 is invalid => clear-sky share, labelled');
  const roundedEdge: SolarResourceData = { ...synthResource, monthly: synthResource.monthly.map((e) => (e.month === 6 ? { ...e, diffuseIrradianceKWhM2Day: 4.003 } : e)) };
  const edgeWeather = buildWeatherCorrection(roundedEdge, synthAnalysis);
  assert(edgeWeather.diffuseSourceMonths![5] === 'nasa' && edgeWeather.monthlyNasaDiffuseHorizontalKWhPerM2![5] === 4 * 30,
    'Diffuse: raw D 4.003 vs stored (rounded) H 4.00 is compared consistently, accepted and capped at H');

  // ---------------------------------------------------------------------------------------
  // 2. Determinism
  // ---------------------------------------------------------------------------------------
  const fp = getPanelBounds(0, 0, panelType.width, panelType.length);
  const y1 = estimatePanelYield({ footprint: fp, ratedPowerW: panelType.wattage, tiltDeg: tilt }, dhakaCtx);
  const y2 = estimatePanelYield({ footprint: fp, ratedPowerW: panelType.wattage, tiltDeg: tilt }, createPanelYieldContext(dhakaAnalysis, nasa(dhaka))!);
  assert(!!y1 && JSON.stringify(y1) === JSON.stringify(y2), 'Determinism: identical inputs give identical yield results');
  const autoA = placeSolarPanels(bldg, legacy.cells, panelType, undefined, undefined, dhakaCtx);
  const autoB = placeSolarPanels(bldg, legacy.cells, panelType, undefined, undefined, dhakaCtx);
  assert(JSON.stringify(autoA.panels) === JSON.stringify(autoB.panels), 'Determinism: automatic placement yields are reproducible');

  // ---------------------------------------------------------------------------------------
  // 3. Automatic vs manual parity (pure functions)
  // ---------------------------------------------------------------------------------------
  let parityOk = autoA.panels.length > 0;
  let parityDetail = '';
  for (const p of autoA.panels) {
    const bounds = getPanelBounds(p.localX, p.localZ, p.width, p.length);
    const manual = evaluatePanelSolarPotential(bounds, grid.cells, dhakaCtx, undefined, p.wattage);
    const validation = validatePanelPlacement(
      { localX: p.localX, localZ: p.localZ, width: p.width, length: p.length, ratedPowerW: p.wattage },
      bldg, [], grid.cells, dhakaCtx
    );
    if (manual.annualKWh !== p.annualKWh || (validation.isValid && validation.annualKWh !== p.annualKWh)) {
      parityOk = false;
      parityDetail = `${p.id}: auto ${p.annualKWh}, manual ${manual.annualKWh}, validation ${validation.annualKWh}`;
      break;
    }
  }
  assert(parityOk, `Parity: every auto-placed panel gets the identical annual kWh from the manual path (${autoA.panels.length} panels)`, parityDetail);
  assert(autoA.panels.every((p) => p.yieldBasis === 'nasa_power_weather_adjusted'), 'Auto panels are labelled weather-adjusted when NASA data is present');

  // ---------------------------------------------------------------------------------------
  // 4. Location dependence and monthly weather factors on real NASA POWER data
  // ---------------------------------------------------------------------------------------
  const perKWp: Record<string, number> = {};
  for (const loc of Object.values(REFERENCE_LOCATIONS)) {
    const analysis = loc.id === 'dhaka' ? dhakaAnalysis : analyse(loc);
    // Full chain (E4 all-sky POA, glass angle, temperature with the generic −0.40 %/K, 14% system loss).
    const ctx = createPanelYieldContext(analysis, nasa(loc))!;
    const comps = getUnshadedMonthlyPoaComponents(analysis, ctx.weather);
    const monthly = calculateYieldFromPoa(1000, sumPoaComponents(comps), new Array(12).fill(1), {
      monthlyIamFactors: getComponentIamFactors(comps, analysis),
      monthlyTemperatureFactors: getMonthlyTemperatureFactors(ctx.temperature, SIMULATION_ASSUMPTIONS.genericTempCoeffPmaxPerK),
    });
    perKWp[loc.id] = monthly.reduce((a, b) => a + b, 0);

    // PVGIS comparison: loose plausibility band ±15% on the annual total (the fixed E3 validation
    // bands are in tests/yieldAccuracyAudit.test.ts). Different radiation data and DEM horizon shading.
    const deviation = perKWp[loc.id] / loc.pvgisAnnualKWhPerKWp - 1;
    assert(
      Math.abs(deviation) <= 0.15,
      `PVGIS comparison ${loc.id}: ${Math.round(perKWp[loc.id])} vs PVGIS ${loc.pvgisAnnualKWhPerKWp} kWh/kWp (${(deviation * 100).toFixed(1)}%, band ±15%)`
    );
  }
  assert(perKWp.phoenix > perKWp.dhaka && perKWp.dhaka > perKWp.london, `Location: Phoenix (${Math.round(perKWp.phoenix)}) > Dhaka (${Math.round(perKWp.dhaka)}) > London (${Math.round(perKWp.london)}) kWh/kWp`);

  const dhakaWeather = dhakaCtx.weather;
  const julyIdx = 6, janIdx = 0;
  assert(
    dhakaWeather.monthlyFactors[julyIdx] < dhakaWeather.monthlyFactors[janIdx],
    `Monsoon: Dhaka July factor (${dhakaWeather.monthlyFactors[julyIdx].toFixed(3)}) is below January (${dhakaWeather.monthlyFactors[janIdx].toFixed(3)})`
  );
  const clearYield = estimatePanelYield({ footprint: fp, ratedPowerW: 400, tiltDeg: tilt }, dhakaClearCtx)!;
  // E4: each month = P × its all-sky POA (NASA global and diffuse) × IAM × f_T × 0.86, nothing else.
  const y1Poa = sumPoaComponents(y1!.monthlyPoaComponents);
  assert(
    y1!.monthlyKWh.every((v, m) => near(v, Math.round(0.4 * y1Poa[m] * y1!.monthlyIamFactors[m] * y1!.monthlyTemperatureFactors[m] * 0.86 * 10) / 10, 1e-9)),
    'Monthly: each month = 0.4 kW × its all-sky POA × IAM × f_T × 0.86 (no other factor in the chain)'
  );
  assert(y1!.temperatureModelledMonths.every(Boolean) && clearYield.temperatureModelledMonths.every((m) => !m), 'Temperature: modelled every month with NASA T2M/T2M_RANGE/WS2M; not modelled on the clear-sky fallback');
  assert(y1!.tempCoeffPmaxPerK === -0.0035 && y1!.tempCoeffSource === 'technology-typical-mono-PERC', 'Temperature: the 400 W panel uses its own coefficient (−0.35 %/K)');

  // ---------------------------------------------------------------------------------------
  // 5. Fallback behaviour
  // ---------------------------------------------------------------------------------------
  assert(dhakaClearCtx.weather.basis === 'clear_sky_unadjusted' && dhakaClearCtx.weather.monthlyFactors.every((f) => f === 1), 'Fallback: no NASA data => clear-sky basis, factor 1 every month');
  assert(clearYield.basis === 'clear_sky_unadjusted' && clearYield.annualKWh > y1!.annualKWh, 'Fallback: clear-sky estimate is labelled and higher than the weather-adjusted one');
  const unavailable: SolarResourceData = { ...nasa(dhaka), available: false, monthly: [], error: 'HTTP 503' };
  assert(buildWeatherCorrection(unavailable, dhakaAnalysis).basis === 'clear_sky_unadjusted', 'Fallback: unavailable NASA response');
  assert(buildWeatherCorrection(nasa(REFERENCE_LOCATIONS.london), dhakaAnalysis).basis === 'clear_sky_unadjusted', 'Fallback: NASA data for another location is not applied');
  const elevenMonths: SolarResourceData = { ...nasa(dhaka), monthly: nasa(dhaka).monthly.slice(0, 11) };
  assert(buildWeatherCorrection(elevenMonths, dhakaAnalysis).basis === 'clear_sky_unadjusted', 'Fallback: an incomplete year is never filled in');

  // ---------------------------------------------------------------------------------------
  // 6. Invalid values and zero denominators
  // ---------------------------------------------------------------------------------------
  const nanMonth: SolarResourceData = { ...nasa(dhaka), monthly: nasa(dhaka).monthly.map((m, i) => (i === 3 ? { ...m, allSkyIrradianceKWhM2Day: NaN } : m)) };
  assert(buildWeatherCorrection(nanMonth, dhakaAnalysis).basis === 'clear_sky_unadjusted', 'Invalid: NaN month => fallback');
  const swapped: SolarResourceData = { ...nasa(dhaka), monthly: nasa(dhaka).monthly.map((m, i) => (i === 5 ? { ...m, allSkyIrradianceKWhM2Day: 9, clearSkyIrradianceKWhM2Day: 3 } : m)) };
  assert(buildWeatherCorrection(swapped, dhakaAnalysis).basis === 'clear_sky_unadjusted', 'Invalid: all-sky above clear-sky => fallback');
  const zeroGhi = { ...synthAnalysis, monthlyClearSkyGhiKWhPerM2: synthAnalysis.monthlyClearSkyGhiKWhPerM2.map((v, i) => (i === 11 ? 0 : v)) };
  const zeroWeather = buildWeatherCorrection(synthResource, zeroGhi);
  assert(zeroWeather.monthlyFactors.every((f) => Number.isFinite(f)) && zeroWeather.monthlyFactors[11] === 0, 'Zero denominator: zero modelled GHI gives factor 0, never NaN/Infinity');
  // Review: polar month (no daylight sample, model clear-sky GHI 0) with NASA global and diffuse
  // present => 0 kWh, no NaN, on both bases.
  let polarOk = true;
  for (const w of [zeroWeather, buildWeatherCorrection(null, zeroGhi)]) {
    const y = estimatePanelYield({ footprint: synthFootprint, ratedPowerW: 400, tiltDeg: tilt }, { annualAnalysis: zeroGhi, weather: w })!;
    const c = y.monthlyPoaComponents;
    if (y.monthlyKWh[11] !== 0 || c.beam[11] !== 0 || c.skyDiffuse[11] !== 0 || c.ground[11] !== 0 ||
      ![...y.monthlyKWh, ...y.monthlyIamFactors, y.annualKWh, y.unshadedAnnualKWh].every(Number.isFinite)) polarOk = false;
  }
  assert(polarOk, 'Polar: a month with no modelled irradiance gives 0 kWh and no NaN (NASA and clear-sky bases)');
  assert(calculateYieldFromPoa(0, new Array(12).fill(100), new Array(12).fill(1)).every((v) => v === 0), 'Invalid: 0 W rating => 0 kWh');
  assert(calculateYieldFromPoa(NaN, new Array(12).fill(100), new Array(12).fill(1)).every((v) => v === 0), 'Invalid: NaN rating => 0 kWh');
  assert(calculateYieldFromPoa(400, [-5, NaN, ...new Array(10).fill(100)], new Array(12).fill(1)).slice(0, 2).every((v) => v === 0), 'Invalid: negative / NaN POA months => 0 kWh');
  assert(calculateYieldFromPoa(400, new Array(11).fill(100), new Array(12).fill(1)).every((v) => v === 0), 'Invalid: wrong month count => 0 kWh');
  assert(estimatePanelYield({ footprint: { minX: 100, maxX: 101, minZ: 100, maxZ: 101 }, ratedPowerW: 400, tiltDeg: tilt }, dhakaCtx) === null, 'No covered cells => no estimate (null), not a guess');
  assert(estimatePanelYield({ footprint: fp, ratedPowerW: 400, tiltDeg: tilt + 15 }, dhakaCtx) === null, 'Tilt mismatch with the analysis => no estimate (null)');

  // ---------------------------------------------------------------------------------------
  // 7. Shading and exposure
  // ---------------------------------------------------------------------------------------
  const allYields = autoA.panels.map((p) => ({ p, y: estimatePanelYield({ footprint: getPanelBounds(p.localX, p.localZ, p.width, p.length), ratedPowerW: p.wattage, tiltDeg: tilt }, dhakaCtx)! }));
  assert(allYields.every(({ y }) => y.unshadedAnnualKWh >= y.annualKWh - 1), 'Shading: shaded yield never exceeds the unshaded reference (±1 kWh rounding)');
  const sortedByExposure = [...allYields].sort((a, b) => a.p.exposureScore - b.p.exposureScore);
  const lo = sortedByExposure[0], hi = sortedByExposure[sortedByExposure.length - 1];
  assert(
    lo.p.exposureScore === hi.p.exposureScore || lo.y.annualKWh < hi.y.annualKWh,
    `Shading: lowest-exposure panel (${lo.p.exposureScore}, ${lo.y.annualKWh} kWh) yields less than highest (${hi.p.exposureScore}, ${hi.y.annualKWh} kWh)`
  );
  assert(synthYield.annualKWh < synthYield.unshadedAnnualKWh, 'Shading: synthetic half-shaded panel < its unshaded reference');
  const shadedSameFactor = estimatePanelYield({ footprint: synthFootprint, ratedPowerW: 400, tiltDeg: tilt }, { annualAnalysis: synthAnalysis, weather: buildWeatherCorrection(null, synthAnalysis) })!;
  // E4: under NASA's cloudier sky more of the light is diffuse, so the same beam shading costs a
  // smaller share than on the clear-sky basis (310/402 vs 406/588).
  assert(
    synthYield.annualKWh / synthYield.unshadedAnnualKWh > shadedSameFactor.annualKWh / shadedSameFactor.unshadedAnnualKWh,
    `Shading depends on the diffuse share: NASA basis keeps ${(synthYield.annualKWh / synthYield.unshadedAnnualKWh).toFixed(3)} of unshaded vs clear-sky ${(shadedSameFactor.annualKWh / shadedSameFactor.unshadedAnnualKWh).toFixed(3)}`
  );

  // ---------------------------------------------------------------------------------------
  // 8. Totals = sum of panels
  // ---------------------------------------------------------------------------------------
  const energy = calculateEnergyProfile(1000, autoA.panels, panelType);
  const sumPanels = autoA.panels.reduce((s, p) => s + (p.annualKWh ?? 0), 0);
  assert(energy.annualGenerationKWh === sumPanels, `Totals: annual generation ${energy.annualGenerationKWh} = Σ panels ${sumPanels}`);
  const monthlySum = new Array(12).fill(0);
  autoA.panels.forEach((p) => p.monthlyKWh!.forEach((v, m) => (monthlySum[m] += v)));
  assert(!!energy.monthlyGenerationKWh && energy.monthlyGenerationKWh.every((v, m) => near(v, Math.round(monthlySum[m] * 10) / 10, 1e-6)), 'Totals: monthly generation = Σ panel monthly values');
  assert(energy.yieldBasis === 'nasa_power_weather_adjusted', 'Totals: energy result carries the weather-adjusted basis label');
  const mixed = calculateEnergyProfile(1000, [...autoA.panels.slice(0, 2), { ...autoA.panels[2], annualKWh: undefined, monthlyKWh: undefined, yieldBasis: undefined }], panelType);
  assert(mixed.panelsWithoutYieldEstimate === 1 && mixed.yieldBasis === 'mixed', 'Totals: a panel without an estimate is counted (0 kWh) and the basis becomes "mixed"');
  assert(calculateEnergyProfile(1000, [{ ...autoA.panels[0], annualKWh: undefined }], panelType).yieldBasis === 'unavailable', 'Totals: no estimates => basis "unavailable" with 0 kWh');

  // Optimizer sizing uses the canonical per-panel yield
  const needWeather = runOptimization(bldg, legacy, panelType, 400, 'need', dhakaCtx);
  const needClear = runOptimization(bldg, legacy, panelType, 400, 'need', dhakaClearCtx);
  assert(needWeather.placedPanels.length >= needClear.placedPanels.length, `Optimizer: lower weather-adjusted yield needs at least as many panels (${needWeather.placedPanels.length} vs clear-sky ${needClear.placedPanels.length})`);

  // ---------------------------------------------------------------------------------------
  // 9. Store integration: auto->manual conversion and downstream consumers
  // ---------------------------------------------------------------------------------------
  const store = useSolarStore.getState();
  store.selectBuilding(bldg.id);
  store.setCityPreset('dhaka');
  await useSolarStore.getState().runAnalysisForSelectedBuilding();
  const dhakaPreset = useSolarStore.getState().location;
  useSolarStore.getState().setSolarResource(
    parseNasaPowerPayload(toNasaPayload(dhaka), dhakaPreset.latitude, dhakaPreset.longitude)
  );
  assert(useSolarStore.getState().getPanelYieldContext()?.weather.basis === 'nasa_power_weather_adjusted', 'Store: NASA resource for the analysis location activates the weather-adjusted context');
  await useSolarStore.getState().generateSolarLayout();
  const autoPanels = useSolarStore.getState().placedPanels;
  assert(autoPanels.length > 0 && autoPanels.every((p) => p.yieldBasis === 'nasa_power_weather_adjusted'), `Store: generated layout uses weather-adjusted yields (${autoPanels.length} panels)`);

  // Convert to manual: same positions and configuration, new ids, no carried-over yield values,
  // and even a deliberately wrong annualKWh to prove the store does not trust caller values.
  const autoTotal = useSolarStore.getState().energyProfile.annualGenerationKWh;
  useSolarStore.getState().clearAllPanels();
  for (const p of autoPanels) {
    const manual: PlacedPanel = {
      id: `manual-${p.id}`, gridCol: 0, gridRow: 0, localX: p.localX, localZ: p.localZ, width: p.width, length: p.length,
      orientation: p.orientation, tiltDegrees: p.tiltDegrees, wattage: p.wattage, exposureScore: p.exposureScore, annualKWh: 99999,
    };
    useSolarStore.getState().addPlacedPanel(manual);
  }
  const manualPanels = useSolarStore.getState().placedPanels;
  const sameEach = manualPanels.length === autoPanels.length && manualPanels.every((m, i) => m.annualKWh === autoPanels[i].annualKWh);
  assert(sameEach, 'Store: converting every auto panel to a manual panel keeps each panel\'s annual kWh');
  const st = useSolarStore.getState();
  assert(st.energyProfile.annualGenerationKWh === autoTotal, `Store: system total unchanged after conversion (${autoTotal} kWh)`);
  const expectedFinancial = calculateFinancials(
    st.energyProfile.installedCapacityKW, st.energyProfile.panelCount, panelType,
    st.energyProfile.annualGenerationKWh, st.energyProfile.annualConsumptionKWh,
    {
      currency: st.currency,
      customElectricityTariff: st.customElectricityTariff ?? undefined,
      customCostPerKW: st.customCostPerKW ?? undefined,
      customBaseCost: st.customBaseCost ?? undefined,
      customExportCreditRatio: st.customExportCreditRatio ?? undefined,
      monthlyGenerationKWh: st.energyProfile.monthlyGenerationKWh,
    }
  );
  assert(st.financialResult.annualSavingsUSD === expectedFinancial.annualSavingsUSD, `Downstream: financial savings derive from the canonical total (${st.financialResult.annualSavingsUSD})`);
  const expectedEmissions = calculateEmissions(
    st.energyProfile.annualGenerationKWh,
    st.customGridEmissionFactor ?? SIMULATION_ASSUMPTIONS.bangladeshGridEmissionFactorKgPerKWh
  );
  assert(st.environmentalResult.annualCO2ReductionKg === expectedEmissions.annualCO2ReductionKg, `Downstream: CO₂ derives from the canonical total (${st.environmentalResult.annualCO2ReductionKg} kg)`);

  // Removing the weather data falls back to the labelled clear-sky estimate and raises the total
  useSolarStore.getState().setSolarResource({ ...nasa(dhaka), latitude: dhakaPreset.latitude, longitude: dhakaPreset.longitude, available: false, monthly: [] });
  const fallbackState = useSolarStore.getState();
  assert(
    fallbackState.energyProfile.yieldBasis === 'clear_sky_unadjusted' && fallbackState.energyProfile.annualGenerationKWh > autoTotal,
    `Store: unavailable NASA data => clear-sky label and higher total (${fallbackState.energyProfile.annualGenerationKWh} > ${autoTotal})`
  );
  assert(fallbackState.financialResult.annualSavingsUSD !== st.financialResult.annualSavingsUSD, 'Downstream: financial results follow the changed energy basis');

  // Leave the shared store as other suites expect it
  useSolarStore.getState().clearAllPanels();
  useSolarStore.getState().setCityPreset('sf');

  console.log(`\n========================================`);
  console.log(`Yield Model Tests: ${passed} passed, ${failed} failed.`);
  console.log(`========================================\n`);

  return { passed, failed };
}
