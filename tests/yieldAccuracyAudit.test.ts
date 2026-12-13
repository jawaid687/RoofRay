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
import { REFERENCE_LOCATIONS } from './fixtures/solarReferenceData';
import { PlacedPanel } from '../src/types';

export async function runYieldAccuracyAuditTests() {
  console.log('🔎 Starting Yield Accuracy Audit Tests (D2/D3/D7/D8)...\n');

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

  // ---------------------------------------------------------------------------------------
  // D2: shading loss is shown to whole percent. The model treats cloudy-month light like clear-sky
  // light (diffuse share ~10%), so per-panel shading loss is uncertain by several points.
  // Fails if the panel card or hover card go back to one decimal place.
  // ---------------------------------------------------------------------------------------
  assert(formatShadingLossPct(7.64) === '8%' && formatShadingLossPct(0.4) === '0%' && formatShadingLossPct(null) === '—', 'D2: shading loss formatted to whole percent');
  for (const file of ['src/components/ui/PanelInspectCard.tsx', 'src/three/SolarPanelMesh.tsx']) {
    const src = readFileSync(file, 'utf8');
    assert(src.includes('formatShadingLossPct(') && !/loss\.toFixed\(1\)/.test(src), `D2: ${file} uses the whole-percent format`);
  }

  // ---------------------------------------------------------------------------------------
  // D3: no temperature or angle-of-incidence model. The in-app docs must not claim a temperature
  // derate the calculation does not apply, and the monthly shape against PVGIS stays in a band.
  // ---------------------------------------------------------------------------------------
  const docsSrc = readFileSync('src/pages/docsData.ts', 'utf8');
  assert(!docsSrc.includes('-0.38%/°C') && !docsSrc.includes('-০.৩৮%/°C'), 'D3: in-app docs do not claim a -0.38%/°C temperature derate (EN and BN)');
  const monthlyDev = calculateYieldFromPoa(
    1000,
    analysis.monthlyUnshadedPoaKWhPerM2,
    buildWeatherCorrection(parseNasaPowerPayload(toNasaPayload(dhaka), dhaka.latitude, dhaka.longitude), analysis).monthlyFactors
  ).map((v, i) => v / dhaka.pvgisMonthlyKWhPerKWp[i] - 1);
  // Measured 2026-12-14: Jan -11% ... Aug +22%. A change beyond ±30% in any month is a regression.
  assert(monthlyDev.every((d) => Math.abs(d) <= 0.3), 'D3: Dhaka monthly yield within ±30% of PVGIS in every month', monthlyDev.map((d) => Math.round(d * 100)).join(' '));

  console.log(`\n========================================`);
  console.log(`Yield Accuracy Audit Tests: ${passed} passed, ${failed} failed.`);
  console.log(`========================================\n`);
  return { passed, failed };
}

const isDirectRun = typeof process !== 'undefined' && process.argv[1]?.replace(/\\/g, '/').endsWith('tests/yieldAccuracyAudit.test.ts');
if (isDirectRun) {
  runYieldAccuracyAuditTests().then((r) => process.exit(r.failed > 0 ? 1 : 0));
}
