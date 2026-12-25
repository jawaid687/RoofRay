/**
 * P2.4: one non-blocking start card replaces the welcome dialog and the guides that opened on
 * their own. Who sees it, what is remembered, and how it drives the Planner are checked through
 * the stores; the rendered card is covered by the browser check.
 */
import { translations } from '../src/i18n/translations';
import {
  ONBOARDING_KEY,
  readOnboardingStatus,
  shouldShowStartCard,
  START_CARD_STEP_COUNT,
  useGuidanceStore,
} from '../src/store/useGuidanceStore';
import { showPlannerStep, usePlannerStore } from '../src/store/usePlannerStore';
import { useSolarStore, __setAnalysisWorkerForTests } from '../src/store/useSolarStore';
import type { TutorialSectionKey } from '../src/config/tutorialContent';

function leafKeys(value: unknown, path = ''): [string, string][] {
  if (typeof value === 'string') return [[path, value]];
  return Object.entries(value as Record<string, unknown>).flatMap(([k, v]) => leafKeys(v, path ? `${path}.${k}` : k));
}

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  };
}

export async function runOnboardingTests() {
  console.log('👋 Starting P2.4 Unified Onboarding Tests...\n');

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

  const g = globalThis as unknown as { window?: unknown };
  const originalWindow = g.window;
  const useStorage = (storage: unknown) => {
    g.window = { localStorage: storage };
  };

  const guide = () => useGuidanceStore.getState();
  const planner = () => usePlannerStore.getState();
  const solar = () => useSolarStore.getState();

  try {
    // Who is shown the card
    useStorage(memoryStorage());
    assert(shouldShowStartCard(), 'A new user sees the start card');
    useStorage(memoryStorage({ [ONBOARDING_KEY]: 'dismissed' }));
    assert(!shouldShowStartCard(), 'A dismissed card stays closed');
    useStorage(memoryStorage({ [ONBOARDING_KEY]: 'completed' }));
    assert(!shouldShowStartCard(), 'A completed introduction stays closed');
    useStorage(memoryStorage({ roofray_camera_guidance_dismissed: 'true' }));
    assert(!shouldShowStartCard(), 'Someone who closed the old welcome dialog is not treated as new');
    useStorage(memoryStorage({ roofray_tutorial_planner_completed: 'true' }));
    assert(!shouldShowStartCard(), 'Someone who finished an old guide is not treated as new');
    useStorage(memoryStorage({ roofray_language: 'bn', [ONBOARDING_KEY]: '{broken' }));
    assert(readOnboardingStatus() === null && shouldShowStartCard(), 'An unreadable saved value counts as not seen');
    const throwing = () => {
      throw new Error('blocked');
    };
    useStorage({ getItem: throwing, setItem: throwing });
    assert(shouldShowStartCard() && readOnboardingStatus() === null, 'Blocked storage still shows the introduction');
    useGuidanceStore.setState({ isStartCardOpen: true });
    guide().closeStartCard('completed');
    assert(!guide().isStartCardOpen && readOnboardingStatus() === null, 'It closes for this visit without claiming to be saved');
    assert(shouldShowStartCard(), 'After a reload with storage blocked it appears again');
    // Some browsers throw as soon as window.localStorage is touched at all.
    g.window = Object.defineProperty({}, 'localStorage', { get: throwing });
    let threw = false;
    try {
      assert(shouldShowStartCard() && !guide().isSectionCompleted('planner'), 'A blocked localStorage property is handled');
      guide().openStartCard();
      guide().closeStartCard('dismissed');
      guide().startSectionTutorial('planner');
      guide().skipTutorial();
    } catch {
      threw = true;
    }
    assert(!threw && !guide().isStartCardOpen, 'Nothing throws when storage cannot be reached');

    // Progress
    const storage = memoryStorage({ roofray_language: 'en' });
    useStorage(storage);
    guide().openStartCard();
    assert(guide().isStartCardOpen && guide().startCardStep === 0, 'The introduction opens at its first page');
    guide().setStartCardStep(1);
    guide().setStartCardStep(2);
    assert(START_CARD_STEP_COUNT === 3 && guide().startCardStep === 2, 'Next walks through three pages');
    guide().setStartCardStep(9);
    assert(guide().startCardStep === 2, 'Next stops at the last page');
    guide().setStartCardStep(-1);
    assert(guide().startCardStep === 0, 'Previous stops at the first page');

    // Dismiss, complete, reload, reopen
    guide().closeStartCard('dismissed');
    assert(!guide().isStartCardOpen && storage.data.get(ONBOARDING_KEY) === 'dismissed', 'Skip and close are remembered');
    assert(!shouldShowStartCard(), 'After a reload a dismissed card does not return');
    guide().openStartCard();
    assert(guide().isStartCardOpen, 'It can be reopened by hand');
    guide().closeStartCard('completed');
    assert(storage.data.get(ONBOARDING_KEY) === 'completed' && !shouldShowStartCard(), 'Start planning records completion');
    guide().openStartCard();
    guide().closeStartCard('dismissed');
    assert(storage.data.get(ONBOARDING_KEY) === 'completed', 'Looking again does not undo completion');
    assert(storage.data.get('roofray_language') === 'en', 'Other saved preferences are left alone');

    // Planner navigation
    __setAnalysisWorkerForTests(null);
    planner().reset();
    solar().selectBuilding('bldg-3');
    solar().setMonthlyConsumption(950);
    const inputs = () =>
      JSON.stringify([
        solar().location,
        solar().selectedBuildingId,
        solar().monthlyConsumptionKWh,
        solar().selectedPanelTypeId,
        solar().optimizationMode,
        solar().placedPanels.length,
      ]);
    const before = inputs();
    guide().notifyTabChange('analytics');
    showPlannerStep(1);
    assert(guide().activeSectionTab === 'planner' && planner().step === 1, 'Page 2 opens Planner step 2');
    showPlannerStep(1);
    assert(planner().step === 1 && planner().furthestStep === 1, 'Page 3 opens Planner step 2, where the layout is generated');
    showPlannerStep(0);
    assert(planner().step === 0 && planner().furthestStep === 1, 'Page 1 opens Planner step 1 and keeps progress');
    assert(inputs() === before, 'Moving through the introduction changes no planner data');

    planner().reset();
    solar().resetToDefaultView();
    showPlannerStep(1);
    assert(planner().step === 0 && planner().attemptedStep === 0, 'An unanswered earlier step is shown instead of being skipped');
    solar().selectBuilding('bldg-3');
    planner().reset();

    // Only the user's own successful Generate completes the introduction
    const fresh = memoryStorage();
    useStorage(fresh);
    const untouched = () => guide().isStartCardOpen && !fresh.data.has(ONBOARDING_KEY);
    planner().reset();
    solar().selectBuilding('bldg-3');
    solar().setMonthlyConsumption(950);
    guide().openStartCard();
    for (const tab of ['planner', 'manual', 'analytics', 'rationale', 'planner'] as TutorialSectionKey[]) guide().notifyTabChange(tab);
    showPlannerStep(2);
    assert(untouched(), 'Opening the Planner and changing tabs do not complete it');

    await planner().generate();
    assert(untouched() && solar().placedPanels.length === 0, 'Generate before the analysis does not complete it');
    await solar().runAnalysisForSelectedBuilding();
    assert(untouched(), 'Running the analysis does not complete it');

    const realGenerate = solar().generateSolarLayout;
    const stubGenerate = (result: Partial<ReturnType<typeof useSolarStore.getState>>) =>
      useSolarStore.setState({ generateSolarLayout: async () => useSolarStore.setState(result) });
    stubGenerate({ layoutStatus: 'not_generated', layoutErrorMessage: 'boom' });
    await planner().generate();
    assert(untouched(), 'A failed generation does not complete it');
    stubGenerate({ layoutStatus: 'generated', placedPanels: [] });
    await planner().generate();
    assert(untouched(), 'A generation that places no panel does not complete it');
    useSolarStore.setState({ generateSolarLayout: realGenerate, layoutStatus: 'not_generated' });

    // The demo calls the store directly; manual placement only changes the layout status.
    useSolarStore.setState({ isDemoPlaying: true, demoStep: 5 });
    await solar().generateSolarLayout();
    useSolarStore.setState({ isDemoPlaying: false, demoStep: 6 });
    assert(untouched() && solar().layoutStatus === 'generated', 'A layout made by the demo does not complete it');
    useSolarStore.setState({ demoStep: 0, layoutStatus: 'not_generated' });
    useSolarStore.setState({ layoutStatus: 'generated' });
    assert(untouched(), 'A layout made by hand does not complete it');

    showPlannerStep(2);
    await planner().generate();
    assert(
      !guide().isStartCardOpen && fresh.data.get(ONBOARDING_KEY) === 'completed' && solar().placedPanels.length > 0,
      'A successful Generate closes the card and records completion'
    );
    assert(solar().roofFocusRequest?.buildingId === 'bldg-3' && !solar().showHeatmap, 'The camera request and yield colours still follow');
    guide().openStartCard();
    assert(guide().isStartCardOpen, 'Reopening it over an existing layout keeps it open');

    // No competing interruptions
    useStorage(memoryStorage());
    useGuidanceStore.setState({ activeTutorial: null, isStartCardOpen: true });
    const tabs: TutorialSectionKey[] = ['planner', 'manual', 'analytics', 'advisor', 'rationale'];
    const opened: (TutorialSectionKey | null)[] = [];
    for (const tab of tabs) {
      guide().notifyTabChange(tab);
      await new Promise((r) => setTimeout(r, 100));
      opened.push(guide().activeTutorial);
    }
    assert(opened.every((v) => v === null), 'No guide opens on its own on any tab');
    guide().closeStartCard('dismissed');
    await new Promise((r) => setTimeout(r, 400));
    assert(guide().activeTutorial === null, 'Closing the card does not launch a guide');

    guide().openStartCard();
    guide().startSectionTutorial('analytics');
    assert(guide().activeTutorial === 'analytics' && !guide().isStartCardOpen, 'A guide asked for from Help replaces the card');
    guide().openStartCard();
    assert(guide().isStartCardOpen && guide().activeTutorial === null, 'Reopening the card closes a running guide');
    guide().startSectionTutorial('manual');
    guide().notifyTabChange('planner');
    assert(guide().activeTutorial === null, 'Leaving a section closes its guide');
    guide().startSectionTutorial('manual');
    guide().skipTutorial();
    assert(guide().isSectionCompleted('manual'), 'Guides still record completion');
  } finally {
    useGuidanceStore.setState({ isStartCardOpen: false, activeTutorial: null, startCardStep: 0, activeSectionTab: 'planner' });
    g.window = originalWindow;
  }

  // English and Bangla
  for (const section of ['onboarding', 'guideHelp'] as const) {
    const en = leafKeys(translations.en[section]);
    const bn = new Map(leafKeys(translations.bn[section]));
    assert(en.length === bn.size && en.every(([k]) => bn.has(k)), `English and Bangla have the same ${section} strings`);
    assert(en.every(([, v]) => v.length > 0) && [...bn.values()].every((v) => /[ঀ-৿]/.test(v)), `Every ${section} string is filled in, and the Bangla ones are Bangla`);
    const placeholders = (v: string) => (v.match(/\{\w+\}/g) ?? []).sort().join();
    assert(en.every(([k, v]) => placeholders(v) === placeholders(bn.get(k)!)), `${section} placeholders match between languages`);
  }

  console.log(`\n👋 Onboarding tests: ${passed} passed, ${failed} failed\n`);
  return { passed, failed };
}
