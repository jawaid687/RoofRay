/** Critique F1-F3: the app and the demo open on Dhaka in taka, and the demo ends on the money. */
import { useSolarStore } from '../src/store/useSolarStore';
import { useTabStore } from '../src/store/useTabStore';
import { readFileSync } from 'node:fs';
import { usePlanChoices } from '../src/store/usePlanChoices';

export async function runDemoDefaultsTests() {
  let passed = 0;
  let failed = 0;
  const assert = (ok: boolean, name: string) => {
    if (ok) passed++;
    else failed++;
    console.log(`  ${ok ? '✅ PASS' : '❌ FAIL'}: ${name}`);
  };
  const s = () => useSolarStore.getState();
  const initial = useSolarStore.getInitialState();
  assert(initial.location.city === 'Dhaka' && initial.location.country === 'Bangladesh', 'Defaults: opens on Dhaka');
  assert(initial.currency === 'BDT', 'Defaults: money is in taka');

  const before = s();
  const choices = usePlanChoices.getState();
  try {
    s().setCityPreset('sf');
    usePlanChoices.setState({ building: false });
    useTabStore.getState().setTab('planner');
    s().startDemoTour();
    assert(s().location.city === 'Dhaka' && s().currency === 'BDT', 'Demo: switches to Dhaka and taka');
    assert(usePlanChoices.getState().building && usePlanChoices.getState().location, 'Demo: fills both pickers at once');
    for (let i = 0; i < 300 && (s().demoStep !== 6 || s().layoutStatus === 'generating'); i++) await new Promise((r) => setTimeout(r, 100));
    assert(useTabStore.getState().tab === 'analytics', 'Demo: ends on Economics');
  } finally {
    s().stopDemoTour();
    s().setCurrency(before.currency);
    useSolarStore.setState(before, true);
    usePlanChoices.setState(choices, true);
    useTabStore.getState().setTab('planner');
  }

  // A slow roof check: the demo waits for it instead of announcing a plan it does not have.
  const realTimeout = globalThis.setTimeout;
  const wait = (ms: number) => new Promise((r) => realTimeout(r, ms));
  try {
    s().setCityPreset('dhaka');
    await s().runAnalysisForSelectedBuilding(); // the real result the slow check delivers late
    globalThis.setTimeout = ((fn: () => void, ms = 0) => realTimeout(fn, ms / 20)) as unknown as typeof setTimeout;
    const slowCheck = (succeeds: boolean) => async () => {
      if (s().analysisStatus === 'analyzing') return;
      useSolarStore.setState({ analysisStatus: 'analyzing' });
      await wait(700); // the demo's whole schedule takes 490 here
      useSolarStore.setState(succeeds ? { analysisStatus: 'analyzed' } : { analysisStatus: 'not_analyzed', analysisErrorMessage: 'failed' });
    };
    useSolarStore.setState({ placedPanels: [], layoutStatus: 'not_generated', runAnalysisForSelectedBuilding: slowCheck(true) });
    useTabStore.getState().setTab('planner');
    s().startDemoTour();
    await wait(600);
    assert(s().demoStep < 6 && s().isDemoPlaying && useTabStore.getState().tab === 'planner', 'Demo: a slow roof check holds the demo back');
    await wait(400);
    assert(s().demoStep === 6 && s().placedPanels.length > 0 && useTabStore.getState().tab === 'analytics', 'Demo: it finishes with a plan once the check is done');

    s().stopDemoTour();
    useSolarStore.setState({ placedPanels: [], layoutStatus: 'not_generated', analysisStatus: 'not_analyzed', runAnalysisForSelectedBuilding: slowCheck(false) });
    useTabStore.getState().setTab('planner');
    s().startDemoTour();
    await wait(1000);
    assert(s().demoStep === 0 && !s().isDemoPlaying && useTabStore.getState().tab === 'planner', 'Demo: a failed roof check ends it on the Planner, not on "Done"');

    useSolarStore.setState({ analysisStatus: 'not_analyzed', analysisErrorMessage: null, runAnalysisForSelectedBuilding: slowCheck(true) });
    s().startDemoTour();
    await wait(600);
    s().stopDemoTour();
    await wait(400);
    assert(s().demoStep === 0 && s().placedPanels.length === 0, 'Demo: closing it while it waits stops it for good');
  } finally {
    globalThis.setTimeout = realTimeout;
    s().stopDemoTour();
    s().setCurrency(before.currency);
    useSolarStore.setState(before, true);
    usePlanChoices.setState(choices, true);
    useTabStore.getState().setTab('planner');
  }

  // Prices belong to the currency they were typed in.
  try {
    s().resetFinancialDefaults();
    s().setCurrency('USD');
    s().setCustomFinancials({ tariff: 0.3, costPerKW: 900, baseCost: 200, exportCreditRatio: 0.8 });
    s().setCurrency('BDT');
    assert(s().customElectricityTariff === null && s().customCostPerKW === null && s().customBaseCost === null, 'Currency: a dollar price is not read as taka');
    assert(s().financialResult.tariffPerKWh === 10.5 && s().customExportCreditRatio === 0.8, 'Currency: taka figures use taka prices, and the export share is kept');
    s().setCustomFinancials({ tariff: 12 });
    s().setCurrency('USD');
    assert(s().customElectricityTariff === 0.3 && s().customCostPerKW === 900 && s().customBaseCost === 200, 'Currency: the dollar prices come back');
    assert(s().financialResult.tariffPerKWh === 0.3, 'Currency: and the figures use them');
    const saved = s().exportProjectState();
    s().resetFinancialDefaults();
    s().setCurrency('BDT');
    assert(s().customElectricityTariff === null, 'Currency: reset clears the prices of both currencies');
    assert(s().importProjectState(saved) && s().customElectricityTariff === 0.3, 'Currency: a saved project restores its prices');
    s().setCurrency('BDT');
    assert(s().customElectricityTariff === 12, 'Currency: and the ones typed in the other currency');
  } finally {
    s().resetFinancialDefaults();
    s().setCurrency(before.currency);
    useSolarStore.setState(before, true);
  }

  // Where the demo is offered
  const read = (path: string) => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8');
  assert(!read('components/layout/Header.tsx').includes('startDemoTour') && read('tour/useHelpEntries.tsx').includes('startDemoTour'), 'Demo: it is in Help, not in the header');
  assert(!read('App.tsx').includes("'Space'"), 'Demo: no key starts it by accident');
  assert(/ctaSecondary/.test(read('pages/LandingPage.tsx')) && !read('pages/LandingPage.tsx').includes('tour=true') && read('pages/LandingPage.tsx').includes('/app?guide=true'), 'The landing page guided tour opens the guide');

  console.log(`\nDemo Defaults Tests: ${passed} passed, ${failed} failed.`);
  return { passed, failed };
}
