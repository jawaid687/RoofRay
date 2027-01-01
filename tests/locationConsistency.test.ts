/**
 * D1 regression suite: energy estimates must follow the CURRENT project location.
 *
 * Every expected kWh value is recomputed independently here with the canonical yield engine
 * (runAnnualAnalysisSync + createPanelYieldContext + estimatePanelYield) from recorded NASA POWER
 * fixtures, then compared for exact equality with what the store holds. No network access:
 * weather data is injected with setSolarResource, and worker message ordering is driven by a
 * fake worker injected through __setAnalysisWorkerForTests.
 */

import { INITIAL_BUILDINGS } from '../src/data/buildings';
import { PANEL_TYPES } from '../src/data/panelTypes';
import { CITY_PRESETS, SIMULATION_ASSUMPTIONS } from '../src/config/assumptions';
import { generateRoofGrid } from '../src/simulation/roofGrid';
import { runAnnualAnalysisSync, AnnualAnalysisParams } from '../src/simulation/annualAnalysis';
import { createPanelYieldContext, estimatePanelYield } from '../src/calculations/yieldModel';
import { getPanelBounds } from '../src/optimization/manualPlacement';
import { calculateFinancials } from '../src/calculations/financial';
import { calculateEmissions } from '../src/calculations/emissions';
import { parseNasaPowerPayload, SolarResourceData } from '../src/services/solarResourceService';
import { REFERENCE_LOCATIONS, toNasaPayload, ReferenceLocation } from './fixtures/solarReferenceData';
import { useSolarStore, __setAnalysisWorkerForTests } from '../src/store/useSolarStore';
import { PlacedPanel } from '../src/types';

type FakeMessage = { type: string; id?: string; params?: AnnualAnalysisParams };

/** Minimal Worker stand-in: records posted messages; the test decides when and in which order replies arrive. */
class FakeAnalysisWorker {
  posted: FakeMessage[] = [];
  private listeners: Array<(e: { data: unknown }) => void> = [];
  addEventListener(_type: string, fn: (e: { data: unknown }) => void) { this.listeners.push(fn); }
  removeEventListener(_type: string, fn: (e: { data: unknown }) => void) { this.listeners = this.listeners.filter((l) => l !== fn); }
  postMessage(msg: FakeMessage) { this.posted.push(msg); }
  emit(data: unknown) { for (const l of [...this.listeners]) l({ data }); }
  starts() { return this.posted.filter((m) => m.type === 'START'); }
  complete(start: FakeMessage) {
    this.emit({ type: 'COMPLETE', id: start.id, output: runAnnualAnalysisSync(start.params!) });
  }
}

export async function runLocationConsistencyTests() {
  console.log('🌍 Starting D1 Location-Change Energy Consistency Test Suite...\n');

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
  const preset = (id: string) => CITY_PRESETS.find((c) => c.id === id)!;
  const FIXTURE: Record<string, ReferenceLocation> = {
    dhaka: REFERENCE_LOCATIONS.dhaka,
    lon: REFERENCE_LOCATIONS.london,
    phx: REFERENCE_LOCATIONS.phoenix,
  };
  const st = () => useSolarStore.getState();

  function nasaFor(cityId: string): SolarResourceData {
    const p = preset(cityId);
    return parseNasaPowerPayload(toNasaPayload(FIXTURE[cityId]), p.latitude, p.longitude);
  }

  /** Independent expectation: canonical yield for a panel at a city, with or without weather data. */
  function expectedKWh(cityId: string, panels: readonly PlacedPanel[], withWeather: boolean): number[] {
    const p = preset(cityId);
    const analysis = runAnnualAnalysisSync({
      targetBuilding: bldg,
      allBuildings: INITIAL_BUILDINGS,
      cells: grid.cells,
      latitude: p.latitude,
      longitude: p.longitude,
      timezone: p.timezone,
      panelTiltDeg: SIMULATION_ASSUMPTIONS.installedPanelTiltDeg,
      panelAzimuthDeg: p.latitude >= 0 ? 180 : 0,
      year: st().dateTime.year,
    });
    const ctx = createPanelYieldContext(analysis, withWeather ? nasaFor(cityId) : null)!;
    return panels.map((panel) =>
      estimatePanelYield(
        { footprint: getPanelBounds(panel.localX, panel.localZ, panel.width, panel.length), ratedPowerW: panel.wattage, tiltDeg: panel.tiltDegrees },
        ctx
      )!.annualKWh
    );
  }

  const geometry = (panels: readonly PlacedPanel[]) =>
    JSON.stringify(panels.map((p) => [p.id, p.localX, p.localZ, p.width, p.length, p.orientation, p.tiltDegrees, p.wattage]));
  const kwh = (panels: readonly PlacedPanel[]) => panels.map((p) => p.annualKWh);
  const sameArray = (a: readonly unknown[], b: readonly unknown[]) => a.length === b.length && a.every((v, i) => v === b[i]);

  function checkDownstream(label: string) {
    const s = st();
    const sum = s.placedPanels.reduce((acc, p) => acc + (p.annualKWh ?? 0), 0);
    assert(s.energyProfile.annualGenerationKWh === sum, `${label}: project energy (${s.energyProfile.annualGenerationKWh}) = Σ current panel estimates (${sum})`);
    const fin = calculateFinancials(
      s.energyProfile.installedCapacityKW, s.energyProfile.panelCount, PANEL_TYPES[0],
      s.energyProfile.annualGenerationKWh, s.energyProfile.annualConsumptionKWh,
      {
        currency: s.currency,
        customElectricityTariff: s.customElectricityTariff ?? undefined,
        customCostPerKW: s.customCostPerKW ?? undefined,
        customBaseCost: s.customBaseCost ?? undefined,
        customExportCreditRatio: s.customExportCreditRatio ?? undefined,
        monthlyGenerationKWh: s.energyProfile.monthlyGenerationKWh,
      }
    );
    assert(
      s.financialResult.annualSavingsUSD === fin.annualSavingsUSD && s.financialResult.paybackYears === fin.paybackYears,
      `${label}: financial projection uses the updated energy (${s.financialResult.annualSavingsUSD} ${s.currency})`
    );
    const isBd = s.location.timezone === 'Asia/Dhaka';
    const factor = s.customGridEmissionFactor ?? (isBd ? SIMULATION_ASSUMPTIONS.bangladeshGridEmissionFactorKgPerKWh : SIMULATION_ASSUMPTIONS.gridEmissionFactorKgPerKWh);
    const co2 = calculateEmissions(s.energyProfile.annualGenerationKWh, factor);
    assert(s.environmentalResult.annualCO2ReductionKg === co2.annualCO2ReductionKg, `${label}: CO₂ uses the updated energy (${s.environmentalResult.annualCO2ReductionKg} kg)`);
  }

  // ------------------------------------------------------------------------------------------
  // Setup in City A (Dhaka): auto layout + manual panels, weather-adjusted
  // ------------------------------------------------------------------------------------------
  __setAnalysisWorkerForTests(null); // synchronous analysis
  st().selectBuilding(bldg.id);
  st().setCityPreset('dhaka');
  await st().runAnalysisForSelectedBuilding();
  st().setSolarResource(nasaFor('dhaka'));
  await st().generateSolarLayout();
  const autoCount = st().placedPanels.length;
  st().suggestNextManualPanel();
  st().suggestNextManualPanel();
  const panelsA = st().placedPanels;
  const manualCount = panelsA.length - autoCount;
  assert(autoCount > 0 && manualCount === 2, `Setup: ${autoCount} automatic + ${manualCount} manual panels in Dhaka`);
  const expectedDhaka = expectedKWh('dhaka', panelsA, true);
  assert(sameArray(kwh(panelsA), expectedDhaka), 'Setup: Dhaka panel estimates equal the independent canonical calculation');
  const geometryA = geometry(panelsA);

  // ------------------------------------------------------------------------------------------
  // Tests 1-7, 12: City A -> City B (London)
  // ------------------------------------------------------------------------------------------
  st().setCityPreset('lon');
  const afterMove = st().placedPanels;
  assert(geometry(afterMove) === geometryA, 'Geometry: ids, positions, sizes, orientation, tilt and rating unchanged by the location change');
  const expectedLondonClear = expectedKWh('lon', afterMove, false);
  assert(
    sameArray(kwh(afterMove), expectedLondonClear),
    'Location change: every existing panel (auto + manual) is recalculated for London before weather data arrives',
    `got ${kwh(afterMove).slice(0, 3)}…, expected ${expectedLondonClear.slice(0, 3)}…`
  );
  assert(afterMove.every((p) => p.yieldBasis === 'clear_sky_unadjusted'), 'Location change: without London weather data the panels are labelled clear-sky, not Dhaka weather-adjusted');
  assert(!afterMove.some((p, i) => p.annualKWh === panelsA[i].annualKWh && p.annualKWh !== expectedLondonClear[i]), 'Location change: no panel keeps a Dhaka estimate');
  st().setSolarResource(nasaFor('lon'));
  const londonPanels = st().placedPanels;
  const expectedLondon = expectedKWh('lon', londonPanels, true);
  assert(sameArray(kwh(londonPanels), expectedLondon), 'Location change: with London weather data every panel equals the London canonical estimate');
  assert(
    londonPanels.slice(0, autoCount).every((p, i) => p.annualKWh === expectedLondon[i]) &&
      londonPanels.slice(autoCount).every((p, i) => p.annualKWh === expectedLondon[autoCount + i]),
    'Location change: automatic and manual panels both use London'
  );
  assert(st().analysisStatus === 'analyzed' && st().annualAnalysisResult?.latitude === preset('lon').latitude, 'Location change: the active analysis belongs to London');
  checkDownstream('London');

  // ------------------------------------------------------------------------------------------
  // Test 8: City A -> City B -> City A
  // ------------------------------------------------------------------------------------------
  st().setCityPreset('dhaka');
  assert(sameArray(kwh(st().placedPanels), expectedDhaka), 'A→B→A: returning to Dhaka restores exactly the Dhaka estimates');
  assert(geometry(st().placedPanels) === geometryA, 'A→B→A: geometry unchanged');
  checkDownstream('Back in Dhaka');

  // ------------------------------------------------------------------------------------------
  // Test 9: rapid successive changes end consistent with the last location
  // ------------------------------------------------------------------------------------------
  st().setCityPreset('lon');
  st().setCityPreset('dhaka');
  st().setCityPreset('phx');
  st().setCityPreset('lon');
  st().setCityPreset('phx');
  st().setSolarResource(nasaFor('phx'));
  st().setSolarResource(nasaFor('lon')); // late response for an earlier city must not leak into Phoenix
  assert(
    sameArray(kwh(st().placedPanels), expectedKWh('phx', st().placedPanels, true)) && st().location.latitude === preset('phx').latitude,
    'Rapid changes: final estimates are exactly Phoenix\'s; a late London weather response does not affect them'
  );
  checkDownstream('Phoenix');

  // ------------------------------------------------------------------------------------------
  // Test 13: undo/redo restores location-consistent results
  // ------------------------------------------------------------------------------------------
  st().setCityPreset('dhaka');
  st().suggestNextManualPanel(); // history now holds Dhaka-valued snapshots
  const withExtra = st().placedPanels;
  st().setCityPreset('lon');
  st().undo();
  assert(
    st().placedPanels.length === withExtra.length - 1 && sameArray(kwh(st().placedPanels), expectedKWh('lon', st().placedPanels, true)),
    'Undo: snapshot taken in Dhaka is restored with London estimates'
  );
  st().redo();
  assert(
    st().placedPanels.length === withExtra.length && sameArray(kwh(st().placedPanels), expectedKWh('lon', st().placedPanels, true)),
    'Redo: restored panels carry London estimates'
  );
  checkDownstream('After undo/redo');

  // ------------------------------------------------------------------------------------------
  // Test 14: persistence cannot reintroduce stale estimates
  // ------------------------------------------------------------------------------------------
  const exported = JSON.parse(st().exportProjectState());
  // Tamper: London location with Dhaka-era kWh values written into the file
  exported.location = { ...exported.location, ...preset('lon'), city: preset('lon').name };
  exported.placedPanels = exported.placedPanels.map((p: PlacedPanel, i: number) => ({ ...p, annualKWh: expectedDhaka[i % expectedDhaka.length] + 777, yieldBasis: 'nasa_power_weather_adjusted' }));
  st().setCityPreset('dhaka');
  assert(st().importProjectState(JSON.stringify(exported)), 'Restore: tampered project file imports');
  assert(
    st().location.latitude === preset('lon').latitude &&
      sameArray(kwh(st().placedPanels), expectedKWh('lon', st().placedPanels, true)),
    'Restore: stored kWh values are ignored; restored panels are recalculated for the restored location (London)'
  );
  checkDownstream('After restore');

  // ------------------------------------------------------------------------------------------
  // Tests 10-11: asynchronous worker ordering and failure (fake worker)
  // ------------------------------------------------------------------------------------------
  const fake = new FakeAnalysisWorker();
  __setAnalysisWorkerForTests(fake as unknown as Worker);
  useSolarStore.setState({ annualAnalysisOutputs: {} }); // force real recalculations
  const before = st().placedPanels;

  st().setCityPreset('dhaka'); // calculation A starts
  const startA = fake.starts()[0];
  assert(!!startA && startA.params?.latitude === preset('dhaka').latitude, 'Async: changing location starts a recalculation for Dhaka');
  assert(
    st().placedPanels.every((p) => p.annualKWh === undefined) && st().energyProfile.annualGenerationKWh === 0 &&
      st().energyProfile.yieldBasis === 'unavailable',
    'Pending: while Dhaka is recalculating, London estimates are withdrawn (not shown as Dhaka results, not in totals)'
  );
  st().setCityPreset('lon'); // calculation B starts
  const startB = fake.starts()[1];
  assert(!!startB && startB.params?.latitude === preset('lon').latitude && startB.id !== startA?.id, 'Async: a second location change starts a separate London calculation');
  if (startA && startB) {
    fake.complete(startB); // B finishes first
    const afterB = kwh(st().placedPanels);
    fake.complete(startA); // A finishes later
    assert(sameArray(kwh(st().placedPanels), afterB), 'Out-of-order: the late Dhaka result does not overwrite the London results');
    assert(st().annualAnalysisResult?.latitude === preset('lon').latitude && st().analysisStatus === 'analyzed', 'Out-of-order: active analysis remains London and status is analyzed');
    assert(sameArray(afterB, expectedKWh('lon', st().placedPanels, true)), 'Out-of-order: London estimates are the canonical London values');
    const keys = Object.keys(st().annualAnalysisOutputs);
    assert(keys.length === 2, 'Out-of-order: the late Dhaka result is kept only as a cache entry for Dhaka');
  }
  assert(geometry(st().placedPanels) === geometry(before), 'Async: geometry unchanged throughout');

  // Same location again: no new calculation
  const startsBefore = fake.starts().length;
  st().setLocation({ city: preset('lon').name });
  assert(fake.starts().length === startsBefore, 'No-op: a location update that keeps the same coordinates starts no recalculation');

  // Failure: recalculation error must not present stale values
  useSolarStore.setState({ annualAnalysisOutputs: {} });
  st().setCityPreset('phx');
  const startC = fake.starts()[fake.starts().length - 1];
  if (startC) fake.emit({ type: 'ERROR', id: startC.id, error: 'simulated worker failure' });
  const failedState = st();
  assert(
    failedState.placedPanels.every((p) => p.annualKWh === undefined) &&
      failedState.energyProfile.annualGenerationKWh === 0 &&
      failedState.energyProfile.panelsWithoutYieldEstimate === failedState.placedPanels.length &&
      failedState.energyProfile.yieldBasis === 'unavailable',
    'Failure: after a failed Phoenix recalculation no London estimate is presented or totalled'
  );
  assert(failedState.analysisErrorMessage === 'simulated worker failure' && failedState.analysisStatus !== 'analyzed', 'Failure: the existing error state is shown');
  checkDownstream('After failure');

  // Restore shared store for other suites
  __setAnalysisWorkerForTests(null);
  st().clearAllPanels();
  st().setCityPreset('sf');

  console.log(`\n========================================`);
  console.log(`Location Consistency Tests: ${passed} passed, ${failed} failed.`);
  console.log(`========================================\n`);
  return { passed, failed };
}
