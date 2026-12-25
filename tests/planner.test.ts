/**
 * P2.3: the Planner as two steps. Navigation, validation and the generate action are checked
 * through the stores; the planning inputs themselves must be untouched by moving between steps.
 */
import { translations } from '../src/i18n/translations';
import { localizeCity, localizeStoreMessage } from '../src/i18n/localize';
import { INITIAL_BUILDINGS } from '../src/data/buildings';
import {
  getConsumptionText,
  getStepError,
  parseMonthlyKWh,
  PLANNER_STEPS,
  usePlannerStore,
} from '../src/store/usePlannerStore';
import { useGuidanceStore } from '../src/store/useGuidanceStore';
import { useSolarStore, __setAnalysisWorkerForTests } from '../src/store/useSolarStore';

function leafKeys(value: unknown, path = ''): [string, string][] {
  if (typeof value === 'string') return [[path, value]];
  return Object.entries(value as Record<string, unknown>).flatMap(([k, v]) => leafKeys(v, path ? `${path}.${k}` : k));
}

export async function runPlannerTests() {
  console.log('🧭 Starting P2.3 Two-Step Planner Tests...\n');

  let passed = 0;
  let failed = 0;
  function assert(condition: boolean, testName: string) {
    if (condition) {
      passed++;
      console.log(`  ✅ ${testName}`);
    } else {
      failed++;
      console.log(`  ❌ ${testName}`);
    }
  }

  const planner = () => usePlannerStore.getState();
  const solar = () => useSolarStore.getState();
  /** Everything the user enters; none of it may change just by moving between steps. */
  const inputs = () =>
    JSON.stringify([
      solar().location,
      solar().dateTime,
      solar().selectedBuildingId,
      solar().monthlyConsumptionKWh,
      solar().selectedPanelTypeId,
      solar().optimizationMode,
      solar().analysisStatus,
      solar().layoutStatus,
    ]);

  __setAnalysisWorkerForTests(null);
  planner().reset();
  solar().selectBuilding('bldg-3');

  // Field validation
  assert(parseMonthlyKWh('950') === 950 && parseMonthlyKWh('100') === 100 && parseMonthlyKWh('25000') === 25000, 'Consumption accepts its range');
  assert(['', '  ', 'abc', '0', '99', '25001', '-500'].every((t) => parseMonthlyKWh(t) === null), 'Empty, non-numeric and out-of-range consumption is rejected');
  assert(getStepError(PLANNER_STEPS.location, false, '950') === 'building', 'Step 1 requires a building');
  assert(getStepError(PLANNER_STEPS.location, true, '') === null, 'Step 1 does not require anything optional');
  assert(getStepError(PLANNER_STEPS.energy, true, '') === 'consumption', 'Step 2 requires a consumption value');

  // Continue and Back
  assert(planner().step === 0, 'The planner opens on step 1');
  const before = inputs();
  planner().goTo(2);
  assert(planner().step === 0, 'A step not yet reached cannot be opened from the progress bar');
  planner().next();
  assert(planner().step === 1 && planner().furthestStep === 1, 'Continue moves to step 2 and marks step 1 completed');
  planner().next();
  planner().next();
  assert(planner().step === 1 && planner().furthestStep === 1, 'Continue stops at step 2, the last one');
  planner().back();
  planner().back();
  assert(planner().step === 0, 'Back returns to step 1 and stops there');
  planner().goTo(1);
  assert(planner().step === 1, 'A completed step can be reopened from the progress bar');
  assert(inputs() === before, 'Moving between steps changes nothing the user entered');

  // Missing building blocks step 1
  planner().reset();
  solar().resetToDefaultView();
  planner().next();
  assert(planner().step === 0 && planner().attemptedStep === 0, 'Continue without a building stays and marks the field');
  solar().selectBuilding('bldg-3');
  planner().next();
  assert(planner().step === 1 && planner().attemptedStep === null, 'Choosing a building lets Continue pass');

  // Invalid consumption blocks step 2 and is not written to the store
  const stored = solar().monthlyConsumptionKWh;
  planner().typeConsumption('');
  planner().blurConsumption();
  assert(solar().monthlyConsumptionKWh === stored && getConsumptionText(planner().consumptionDraft, stored) === '', 'An emptied field stays empty and keeps the last valid value');
  planner().next();
  assert(planner().step === 1 && planner().attemptedStep === 1, 'Continue with invalid consumption stays on step 2');
  planner().back();
  assert(getConsumptionText(planner().consumptionDraft, stored) === '', 'Back keeps what was typed');
  planner().typeConsumption('9');
  assert(solar().monthlyConsumptionKWh === stored && getConsumptionText(planner().consumptionDraft, stored) === '9', 'A half-typed number is not rewritten while typing');
  planner().typeConsumption('1200');
  assert(solar().monthlyConsumptionKWh === 1200, 'A valid number is saved to the solar store');
  assert(getStepError(PLANNER_STEPS.energy, true, '1200') === null, 'A valid number passes step 2');
  solar().setMonthlyConsumption(650);
  assert(getConsumptionText(planner().consumptionDraft, 650) === '650', 'A value set elsewhere replaces the typed text');
  planner().choosePreset(950);
  assert(solar().monthlyConsumptionKWh === 950 && planner().consumptionDraft === null, 'A preset sets the value');

  // A value that stops validating is caught when generating
  planner().typeConsumption('5');
  planner().goTo(0);
  await planner().generate();
  assert(planner().step === 1 && solar().placedPanels.length === 0, 'Generate with an invalid input shows that step and generates nothing');
  planner().choosePreset(950);

  // Advanced settings
  assert(!planner().open.location && !planner().open.analysis, 'Advanced settings and analysis details start closed');
  solar().setCityPreset('syd');
  solar().setDate(2026, 3, 20);
  solar().setTimeOfDay(9.5);
  const advanced = inputs();
  planner().toggle('location');
  planner().next();
  planner().next();
  planner().back();
  planner().back();
  assert(planner().open.location, 'Advanced settings stay as they were on returning to a step');
  planner().toggle('location');
  assert(inputs() === advanced && solar().dateTime.timeDecimal === 9.5, 'Opening and closing Advanced settings keeps the entered values');

  // Generation
  planner().goTo(1);
  solar().setSelectedPanelType('panel-450w');
  solar().setOptimizationMode('max_generation');
  useSolarStore.setState({ analysisStatus: 'stale' });
  await planner().generate();
  assert(solar().placedPanels.length === 0, 'Generate does nothing until the rooftop is analyzed');
  await solar().runAnalysisForSelectedBuilding();

  const original = solar().generateSolarLayout;
  let calls = 0;
  useSolarStore.setState({ generateSolarLayout: () => (calls++, original()) });
  const first = planner().generate();
  const second = planner().generate();
  await Promise.all([first, second]);
  useSolarStore.setState({ generateSolarLayout: original });
  assert(calls === 1, 'A double submit runs the generation once');
  assert(solar().layoutStatus === 'generated' && solar().placedPanels.length > 0, 'Generate runs the existing layout workflow');
  assert(solar().roofFocusRequest?.buildingId === 'bldg-3', 'The camera focus request from P2.2 is still made');
  assert(planner().step === 1 && solar().monthlyConsumptionKWh === 950 && solar().selectedPanelTypeId === 'panel-400w', 'Generate always uses the one panel size');

  // One panel size: every new layout uses it, not only the ones made by the Generate button.
  const offered = () => solar().placedPanels.length > 0 && solar().placedPanels.every((p) => p.wattage === 400);
  solar().setSelectedPanelType('panel-450w');
  const realTimeout = globalThis.setTimeout;
  const demoSteps: Array<{ run: () => unknown; ms?: number }> = [];
  globalThis.setTimeout = ((run: () => unknown, ms?: number) => (demoSteps.push({ run, ms }), 0)) as unknown as typeof setTimeout;
  solar().startDemoTour();
  globalThis.setTimeout = realTimeout;
  let demoType = '';
  useSolarStore.setState({ generateSolarLayout: async () => void (demoType = solar().selectedPanelTypeId) });
  await demoSteps.find((s) => s.ms === 7800)!.run();
  useSolarStore.setState({ generateSolarLayout: original });
  solar().stopDemoTour();
  assert(demoType === 'panel-400w', 'The demo layout uses the one panel size');

  await solar().runAnalysisForSelectedBuilding();
  for (const [name, start] of [
    ['A first suggested panel', () => solar().suggestNextManualPanel()],
    ['A filled area', () => solar().fillAreaManual({ minX: -20, maxX: 20, minZ: -20, maxZ: 20 })],
    ['The placement preview', () => solar().updateGhostPosition(0, 0)],
  ] as const) {
    solar().clearAllPanels();
    solar().setSelectedPanelType('panel-450w');
    start();
    assert(solar().selectedPanelTypeId === 'panel-400w' && (name === 'The placement preview' || offered()), `${name} on an empty roof uses the one panel size`);
  }
  solar().setSelectedPanelType('panel-450w');
  useSolarStore.setState({ placedPanels: [{ id: 'saved-450', localX: 0, localZ: 0, width: 1.13, length: 1.76, exposureScore: 0.9, orientation: 'portrait', wattage: 450 }] as any });
  solar().updateGhostPosition(3, 3);
  assert(solar().selectedPanelTypeId === 'panel-450w', 'A saved layout of another size keeps it while it is edited by hand');
  solar().clearAllPanels();

  // Demo and tutorial move the planner to what they are showing
  planner().reset();
  useSolarStore.setState({ demoStep: 5 });
  assert(planner().step === 1, 'The guided demo opens step 2 when it generates');
  useSolarStore.setState({ demoStep: 0 });
  useGuidanceStore.setState({ activeTutorial: 'planner', tutorialStepIndex: 0 });
  assert(planner().step === 0, 'The planner tutorial opens step 1');
  useGuidanceStore.setState({ activeTutorial: null });

  // English and Bangla
  const en = leafKeys(translations.en.planner);
  const bn = new Map(leafKeys(translations.bn.planner));
  assert(en.length === bn.size && en.every(([k]) => bn.has(k)), 'English and Bangla have the same planner strings');
  assert(en.every(([, v]) => v.length > 0) && [...bn.values()].every((v) => /[ঀ-৿]/.test(v)), 'Every string is filled in, and the Bangla ones are Bangla');
  const placeholders = (v: string) => (v.match(/\{\w+\}/g) ?? []).sort().join();
  assert(en.every(([k, v]) => placeholders(v) === placeholders(bn.get(k)!)), 'Placeholders match between languages');


  // Building data and store messages shown in Advanced settings and Analysis details
  const obstacles = INITIAL_BUILDINGS.flatMap((b) => b.roofObstacles);
  assert(
    INITIAL_BUILDINGS.every((b) => translations.en.planner.buildingDescriptions[b.id] === b.description) &&
      obstacles.every((o) => translations.en.planner.obstacleNames[o.id] === o.name),
    'English building descriptions and obstacle names still match the building data'
  );
  assert(
    INITIAL_BUILDINGS.every((b) => translations.bn.planner.buildingDescriptions[b.id] && translations.bn.planner.buildingTypes[b.type]) &&
      obstacles.every((o) => translations.bn.planner.obstacleNames[o.id] && translations.bn.buildingInspector.obstacleTypes[o.type]),
    'Every building type, description and obstacle has a Bangla string'
  );

  solar().selectBuilding('bldg-2');
  await solar().runAnalysisForSelectedBuilding();
  const completed = solar().analysisSuccessMessage ?? '';
  await solar().runAnalysisForSelectedBuilding();
  const cached = solar().analysisSuccessMessage ?? '';
  for (const message of [completed, cached]) {
    const translated = localizeStoreMessage(message, translations.bn);
    const numbers = (v: string) => v.match(/\d+(\.\d+)?/g)?.join();
    assert(localizeStoreMessage(message, translations.en) === message, `English analysis message is unchanged: ${message}`);
    assert(/[ঀ-৿]/.test(translated) && !/completed|loaded|viable/.test(translated) && numbers(translated) === numbers(message), 'Its Bangla version keeps the same numbers');
  }
  assert(localizeStoreMessage('Solar analysis failed.', translations.bn) === translations.bn.planner.storeMessages.analysisFailed, 'The generic failure message is translated');
  assert(localizeStoreMessage('worker crashed: code 7', translations.bn) === 'worker crashed: code 7', 'Unknown technical errors are shown as they are');

  const custom = 'Custom (12.50°, 90.41°)';
  assert(localizeCity(custom, translations.en) === custom && localizeCity('Dhaka', translations.bn) === 'Dhaka', 'City names are unchanged');
  assert(localizeCity(custom, translations.bn) === 'কাস্টম (12.50°, 90.41°)', 'A custom location is labelled in Bangla');

  planner().reset();
  solar().setCityPreset('sf');
  solar().setOptimizationMode('balanced');

  console.log(`\n========================================`);
  console.log(`Planner Tests: ${passed} passed, ${failed} failed.`);
  console.log(`========================================\n`);
  return { passed, failed };
}
