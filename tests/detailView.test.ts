import { readFileSync } from 'node:fs';
/** U8: the Advanced detail tables show only figures the engine calculated, or say there are none. */
import { INITIAL_BUILDINGS } from '../src/data/buildings';
import { generateRoofGrid } from '../src/simulation/roofGrid';
import { runAnnualAnalysisSync } from '../src/simulation/annualAnalysis';
import { buildWeatherCorrection, createPanelYieldContext, estimatePanelYield } from '../src/calculations/yieldModel';
import { calculateFinancials } from '../src/calculations/financial';
import { PANEL_TYPES } from '../src/data/panelTypes';
import { parseNasaPowerPayload } from '../src/services/solarResourceService';
import { REFERENCE_LOCATIONS, toNasaPayload } from './fixtures/solarReferenceData';
import { monthlyDetail, panelDetail } from '../src/utils/detailView';
import { useSolarStore } from '../src/store/useSolarStore';
import { CUSTOM_EMISSION_SOURCE } from '../src/calculations/emissions';
import type { PlacedPanel } from '../src/types';

export function runDetailViewTests() {
  let passed = 0;
  let failed = 0;
  const assert = (ok: boolean, name: string) => {
    if (ok) passed++;
    else failed++;
    console.log(`${ok ? '✅' : '❌'} ${name}`);
  };

  const building = INITIAL_BUILDINGS[0];
  const loc = REFERENCE_LOCATIONS.dhaka;
  const analysis = runAnnualAnalysisSync({
    targetBuilding: building,
    allBuildings: INITIAL_BUILDINGS,
    cells: generateRoofGrid(building).cells,
    latitude: loc.latitude,
    longitude: loc.longitude,
    timezone: loc.timezone,
    panelTiltDeg: 10,
    panelAzimuthDeg: 180,
  });
  const weather = buildWeatherCorrection(parseNasaPowerPayload(toNasaPayload(loc), loc.latitude, loc.longitude), analysis);
  const context = createPanelYieldContext(analysis, parseNasaPowerPayload(toNasaPayload(loc), loc.latitude, loc.longitude))!;
  const cell = analysis.cells.find((c) => !c.isObstacle)!;
  const result = estimatePanelYield(
    { footprint: { minX: cell.localX - 0.5, maxX: cell.localX + 0.5, minZ: cell.localZ - 0.5, maxZ: cell.localZ + 0.5 }, ratedPowerW: 400, tiltDeg: 10 },
    context
  )!;
  const unshadedSum = result.unshadedMonthlyKWh.reduce((a, b) => a + b, 0);
  assert(result.unshadedMonthlyKWh.length === 12 && Math.abs(unshadedSum - result.unshadedAnnualKWh) <= 1, 'Details: monthly no-shade energy adds up to the annual figure');

  const panel = { id: 'a', annualKWh: result.annualKWh, monthlyKWh: result.monthlyKWh, unshadedAnnualKWh: result.unshadedAnnualKWh, unshadedMonthlyKWh: result.unshadedMonthlyKWh } as PlacedPanel;
  const months = monthlyDetail([panel, panel], weather, analysis);
  assert(months.length === 12 && Math.abs(months[0].energyKWh! - 2 * result.monthlyKWh[0]) < 1e-9, 'Details: monthly energy is the sum of the panels');
  assert(months.every((m) => m.shadeLossPercent! >= 0 && m.shadeLossPercent! <= 100), 'Details: monthly shading loss is a percentage');
  assert(months[0].sunKWhPerM2 === weather.monthlyGlobalHorizontalKWhPerM2![0], 'Details: sunlight is the recorded NASA value');

  const stale = monthlyDetail([panel, { id: 'b' } as PlacedPanel], weather, analysis);
  assert(stale[0].energyKWh === null && stale[0].shadeLossPercent === null, 'Details: a panel without figures gives "not available", not a smaller total');
  const fallback = monthlyDetail([panel], buildWeatherCorrection(null, analysis), analysis);
  assert(fallback[0].cloudLossPercent === null && fallback[0].cellTemperatureC === null, 'Details: without weather data no cloud or temperature figure is shown');
  const rows = panelDetail([panel, { id: 'b' } as PlacedPanel]);
  assert(rows[0].annualKWh === result.annualKWh && rows[1].annualKWh === null && rows[1].shadeLossPercent === null, 'Details: per-panel rows follow the stored estimates');

  const money = calculateFinancials(8, 20, PANEL_TYPES[0], 11000, 7200);
  const flow = money.cashFlow!;
  assert(flow.length === 20 && flow[19].cumulative === money.twentyYearNetSavings, 'Details: the cash flow ends at the 20-year net figure');
  assert(flow[9].upkeep === money.annualOMCost! + money.inverterReplacementCost! && flow[0].upkeep === money.annualOMCost, 'Details: year 10 carries the inverter replacement');

  const night = { ...analysis, monthlyClearSkyGhiKWhPerM2: new Array(12).fill(0) };
  const warm = { modelledMonths: new Array(12).fill(true), monthlyWeightedTempExcessC: new Array(12).fill(0), u0: 26.9, u1: 6.2 };
  assert(monthlyDetail([panel], weather, night, warm)[11].cellTemperatureC === null, 'Details: a month without sun has no cell temperature');

  useSolarStore.getState().setCustomFinancials({ emissionFactor: 0.9 });
  assert(useSolarStore.getState().environmentalResult.gridEmissionFactorSource === CUSTOM_EMISSION_SOURCE, 'Details: an entered CO₂ factor is not credited to an agency');
  useSolarStore.getState().resetFinancialDefaults();
  assert(useSolarStore.getState().environmentalResult.gridEmissionFactorSource !== CUSTOM_EMISSION_SOURCE, 'Details: the default factor keeps its source');

  useSolarStore.getState().setCityPreset('dhaka');
  useSolarStore.getState().setCustomFinancials({ emissionFactor: 0 });
  assert(useSolarStore.getState().environmentalResult.gridEmissionFactorKgPerKWh === 0.62, 'Details: an emptied CO₂ factor falls back to the local factor its source names');
  useSolarStore.getState().resetFinancialDefaults();

  // No DOM in this runner, so the source is checked: this selector returns a new object each call and loops forever
  const details = readFileSync('src/components/analytics/DetailViews.tsx', 'utf8');
  assert(!/useSolarStore\(\(s\) => s\.getPanelYieldContext\(\)\)/.test(details), 'Details: the yield context is not selected as a fresh object');

  console.log(`\n📋 Detail view tests: ${passed} passed, ${failed} failed\n`);
  return { passed, failed };
}
