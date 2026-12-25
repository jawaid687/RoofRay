/**
 * The product tour: who is invited, what is remembered, how it moves, and where its card goes.
 * The rendered overlay is covered by the browser check.
 */
import { translations } from '../src/i18n/translations';
import { LEGACY_KEYS, TOUR_KEY, TOUR_VERSION, readSeenGuides, readTourRecord, shouldInvite } from '../src/tour/tourStorage';
import { useTourStore } from '../src/tour/tourStore';
import { advance, back, currentStep, startOnce, stepsOf, waitingFor } from '../src/tour/tourSteps';
import { usePreferencesStore } from '../src/store/usePreferencesStore';
import { useSolarStore } from '../src/store/useSolarStore';
import { usePlannerStore } from '../src/store/usePlannerStore';
import { usePlanChoices } from '../src/store/usePlanChoices';
import { useTabStore } from '../src/store/useTabStore';
import { placeTour, Box } from '../src/tour/tourPosition';

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  };
}

function leafKeys(value: unknown, path = ''): [string, string][] {
  if (typeof value === 'string') return [[path, value]];
  return Object.entries(value as Record<string, unknown>).flatMap(([k, v]) => leafKeys(v, path ? `${path}.${k}` : k));
}

const overlaps = (a: Box, b: Box) =>
  a.left < b.left + b.width && b.left < a.left + a.width && a.top < b.top + b.height && b.top < a.top + a.height;

export async function runTourTests() {
  console.log('🧭 Starting product tour tests...\n');
  let passed = 0;
  let failed = 0;
  function assert(condition: boolean, name: string) {
    if (condition) passed++;
    else failed++;
    console.log(`  ${condition ? '✅' : '❌'} ${name}`);
  }

  const g = globalThis as unknown as { window?: unknown };
  const originalWindow = g.window;
  const savedSolar = useSolarStore.getState();
  const savedChoices = usePlanChoices.getState();
  const savedPreferences = usePreferencesStore.getState();
  const savedTab = useTabStore.getState();
  const useStorage = (storage: unknown) => {
    g.window = { localStorage: storage };
  };
  const tour = () => useTourStore.getState();
  const reset = () => useTourStore.setState({ tour: null, index: 0, invite: shouldInvite() });
  const record = () => readTourRecord()?.status;

  try {
    // Who is invited
    useStorage(memoryStorage());
    assert(shouldInvite(), 'A first-time visitor is invited');
    for (const status of ['completed', 'dismissed']) {
      useStorage(memoryStorage({ [TOUR_KEY]: JSON.stringify({ version: TOUR_VERSION, status }) }));
      assert(!shouldInvite(), `A ${status} tour is not offered again`);
    }
    useStorage(memoryStorage({ [TOUR_KEY]: JSON.stringify({ version: TOUR_VERSION, status: 'in_progress' }) }));
    assert(shouldInvite(), 'A tour interrupted before the person ended it is offered again');
    useStorage(memoryStorage({ [TOUR_KEY]: JSON.stringify({ version: TOUR_VERSION + 1, status: 'completed' }) }));
    assert(!shouldInvite(), 'A record from a later version is respected');
    for (const key of LEGACY_KEYS) {
      useStorage(memoryStorage({ [key]: 'x' }));
      assert(!shouldInvite(), `Someone with the earlier key ${key} is not treated as new`);
    }
    useStorage(memoryStorage({ [TOUR_KEY]: '{broken' }));
    assert(readTourRecord() === null && shouldInvite(), 'An unreadable record counts as not seen');

    // Lifecycle
    const storage = memoryStorage({ roofray_language: 'bn' });
    useStorage(storage);
    reset();
    tour().start('main');
    assert(tour().tour === 'main' && tour().index === 0 && !tour().invite && record() === 'in_progress', 'Starting closes the invitation');
    tour().previous();
    assert(tour().index === 0, 'Previous stops at the first step');
    tour().next(5);
    tour().next(5);
    tour().start('main');
    tour().start('manual');
    assert(tour().tour === 'main' && tour().index === 2, 'Only one tour runs at a time, and repeat starts change nothing');
    tour().previous();
    assert(tour().index === 1, 'Previous goes back one step');
    tour().interrupt();
    assert(tour().tour === null && record() === 'in_progress' && shouldInvite(), 'An interruption is not a dismissal');
    tour().start('main');
    tour().skip();
    assert(tour().tour === null && record() === 'dismissed' && !shouldInvite(), 'Skip is remembered');
    tour().start('main');
    assert(record() === 'dismissed', 'Replaying does not reopen the question');
    for (let i = 0; i < 5; i++) tour().next(5);
    assert(tour().tour === null && record() === 'completed', 'Next on the last step finishes and records completion');
    tour().start('main');
    tour().skip();
    assert(record() === 'completed', 'Skipping a replay does not undo completion');
    assert(storage.data.get('roofray_language') === 'bn' && storage.data.size === 2, 'Only the tour key is written');

    useStorage(memoryStorage());
    reset();
    tour().dismissInvite();
    assert(!tour().invite && record() === 'dismissed', 'Skipping the invitation is remembered');

    const feature = memoryStorage();
    useStorage(feature);
    reset();
    tour().start('manual');
    tour().skip();
    assert(!feature.data.has(TOUR_KEY), 'A feature walkthrough does not count as the first-run tour');

    // Blocked storage
    const throwing = () => {
      throw new Error('blocked');
    };
    g.window = Object.defineProperty({}, 'localStorage', { get: throwing });
    let threw = false;
    try {
      reset();
      tour().start('main');
      tour().skip();
    } catch {
      threw = true;
    }
    assert(!threw && tour().tour === null && !tour().invite, 'Blocked storage does not throw or repeat the invitation in the same visit');

    // The guided routes. The overlay runs a step's prepare on entry and its advanceOn while it is open.
    useStorage(memoryStorage());
    const enter = () => currentStep()?.prepare?.();
    const at = () => currentStep()?.id;
    const choose = (id: string) => {
      currentStep()?.choices?.find((c) => c.id === id)?.pick();
      enter();
    };
    const go = () => {
      advance();
      enter();
    };
    const panel = { id: 'p1' } as unknown as ReturnType<typeof useSolarStore.getState>['placedPanels'][number];
    /** What pressing Optimize does to the project, without running the physics. */
    const optimize = (panels: (typeof panel)[]) => {
      const stop = currentStep()?.advanceOn?.(advance);
      useSolarStore.setState({ layoutStatus: 'generating' });
      useSolarStore.setState({ layoutStatus: 'generated', placedPanels: panels });
      stop?.();
      enter();
    };
    const freshProject = () => {
      useSolarStore.setState({ layoutStatus: 'not_generated', placedPanels: [], analysisStatus: 'analyzed' });
      usePlanChoices.setState({ location: true, building: false });
      usePlannerStore.getState().reset();
      useTabStore.getState().setTab('planner');
      reset();
    };

    // Simple: choose the view, building, preset, goal, optimize, then Economics
    freshProject();
    tour().start('main');
    enter();
    assert(at() === 'mode', 'The guide first asks for Simple or Advanced');
    go();
    assert(at() === 'mode', 'A choice cannot be passed without choosing');
    choose('simple');
    assert(usePreferencesStore.getState().uiMode === 'simple' && at() === 'roof', 'Choosing Simple sets the view and goes to the building');
    assert(waitingFor() === 'roof', 'The building step waits until a building is chosen');
    go();
    assert(at() === 'roof', 'Next does nothing while the step waits');
    usePlanChoices.getState().choose('building');
    go();
    assert(at() === 'usage', 'After the building comes the preset');
    usePlannerStore.getState().typeConsumption('50');
    go();
    assert(at() === 'usage' && waitingFor() === 'usage', 'A usage the planner would refuse is settled on its own step');
    usePlannerStore.getState().choosePreset(450);
    go();
    assert(at() === 'goal', 'After the preset comes the goal');
    go();
    useSolarStore.setState({ analysisStatus: 'analyzing' });
    assert(at() === 'design' && waitingFor() === 'checking', 'The guide says when the roof is still being checked');
    useSolarStore.setState({ analysisStatus: 'not_analyzed', analysisErrorMessage: 'failed' });
    assert(waitingFor() === 'checkFailed', 'The guide says when the roof check failed');
    useSolarStore.setState({ analysisStatus: 'analyzed', analysisErrorMessage: null });
    assert(waitingFor() === 'layout', 'The last Simple step waits for Optimize');
    useSolarStore.setState({ layoutStatus: 'generating' });
    back();
    assert(at() === 'design' && waitingFor() === 'placing', 'The guide stays put while the panels are being placed');
    optimize([]);
    assert(at() === 'design' && waitingFor() === 'noPanels', 'A layout with no panels keeps the guide on Optimize and says why');
    optimize([panel]);
    assert(tour().tour === null && record() === 'completed' && useTabStore.getState().tab === 'analytics', 'Optimizing finishes the Simple guide on Economics');
    tour().start('main');
    choose('simple');
    go();
    go();
    go();
    assert(at() === 'design' && waitingFor() === null, 'With a layout already there, Optimize can be passed');
    useTabStore.getState().setTab('planner');
    go();
    assert(tour().tour === null && useTabStore.getState().tab === 'analytics', 'Passing it also ends on Economics');

    // Advanced: the same plan, then Economics, prices and rates, Manual Studio, and back
    const tab = () => useTabStore.getState().tab;
    const walk = () => {
      const seen: string[] = [];
      while (tour().tour && seen.length < 30) {
        seen.push(`${tab()}:${at()}`);
        go();
      }
      return seen.join(' ');
    };
    const afterMoney = 'manual:place manual:turn manual:output analytics:review';
    const prices = 'analytics:tariff analytics:cost analytics:credit';
    const toEconomics = () => {
      freshProject();
      tour().start('main');
      choose('advanced');
      usePlanChoices.getState().choose('building');
      go();
      go();
      go();
      optimize([panel]);
    };
    toEconomics();
    assert(usePreferencesStore.getState().uiMode === 'advanced' && tab() === 'analytics' && at() === 'bill', 'Optimizing in Advanced goes on to the Economics guide');
    go();
    go();
    assert(at() === 'lifetime', 'The bill, savings and 20-year view come before the choice');
    assert(!usePlannerStore.getState().open.prices, 'Prices and rates stay folded until they are asked for');
    choose('prices');
    assert(at() === 'tariff' && usePlannerStore.getState().open.prices, 'Prices and rates open when the person asks for them');
    assert(walk() === `${prices} ${afterMoney}`, 'Prices lead to Manual Studio, then back to Economics');
    assert(tab() === 'analytics', 'The Advanced guide ends on Economics');
    toEconomics();
    go();
    go();
    choose('skipPrices');
    back();
    assert(at() === 'lifetime', 'Previous returns to the choice, not into the prices that were passed over');
    choose('skipPrices');
    assert(walk() === afterMoney, 'Prices can be passed over on the way to Manual Studio');

    tour().start('economics');
    enter();
    assert(walk() === `${prices} ${afterMoney}`, 'The prices guide can be taken by itself from Economics');

    // Finishing early, then each tool's own guide the first time it is opened
    const newBrowser = () => {
      useStorage(memoryStorage());
      useTourStore.setState({ seen: readSeenGuides() });
    };
    newBrowser();
    toEconomics();
    go();
    go();
    assert(currentStep()?.canFinish === true, 'The 20-year card can end the guide');
    tour().finish();
    assert(tour().tour === null && record() === 'completed' && tab() === 'analytics', 'Finishing there counts as completed and stays on Economics');

    startOnce('prices');
    enter();
    assert(walk() === prices, 'Opening prices and rates for the first time explains just the prices');
    startOnce('prices');
    assert(tour().tour === null, 'The second time, prices open without a guide');
    startOnce('manual');
    enter();
    assert(at() === 'place', 'Opening Manual Studio for the first time starts its guide');
    tour().skip();
    startOnce('manual');
    assert(tour().tour === null, 'A skipped guide does not come back');
    useTourStore.setState({ seen: readSeenGuides() });
    startOnce('manual');
    assert(tour().tour === null, 'It stays away after a reload');

    newBrowser();
    toEconomics();
    startOnce('manual');
    assert(at() === 'bill', 'A tool opened during a guide does not interrupt it');
    go();
    go();
    choose('prices');
    walk();
    startOnce('prices');
    startOnce('manual');
    assert(tour().tour === null, 'What the full guide already showed is not shown again');

    newBrowser();
    reset();
    useSolarStore.setState({ isDemoPlaying: true });
    startOnce('manual');
    assert(tour().tour === null, 'The demo is not interrupted');
    useSolarStore.setState({ isDemoPlaying: false });
    startOnce('manual');
    assert(at() === 'place' && tour().invite, 'After the demo it is still new, and it leaves the first-visit invitation standing');
    tour().skip();

    // Definitions
    assert(stepsOf('main', 'simple').length >= 4 && stepsOf('main', 'simple').length <= 6, 'The Simple guide has four to six steps');
    const every = (['simple', 'advanced'] as const).flatMap((mode) => (['main', 'economics', 'prices', 'manual'] as const).flatMap((id) => stepsOf(id, mode)));
    for (const step of new Map(every.map((s) => [s.id, s])).values()) {
      for (const lang of ['en', 'bn'] as const) {
        const copy = translations[lang].tour.steps[step.id];
        assert(!!copy?.title && !!copy.body, `${lang}: ${step.id} has a title and a description`);
      }
      const en = translations.en.tour.steps[step.id];
      assert([en.body, en.touchBody, en.pendingBody].every((t) => !t || t.split(/\s+/).length < 20), `${step.id} stays under 20 words`);
      assert(/^\[data-tour="[a-z-]+"\]$/.test(step.target), `${step.id} uses a stable data-tour selector`);
    }
    const en = leafKeys(translations.en.tour);
    const bn = new Map(leafKeys(translations.bn.tour));
    assert(en.length === bn.size && en.every(([k]) => bn.has(k)), 'English and Bangla have the same tour strings');
    assert([...bn.values()].every((v) => /[ঀ-৿]/.test(v)), 'The Bangla tour strings are Bangla');
    assert(en.every(([k, v]) => (v.match(/\{\w+\}/g) ?? []).join() === (bn.get(k)!.match(/\{\w+\}/g) ?? []).join()), 'Tour placeholders match');

    // Placement: inside the viewport and off the highlighted element
    const card = { width: 340, height: 190 };
    const cases: [string, Box, { width: number; height: number }][] = [
      ['panel field on a desktop', { left: 977, top: 136, width: 446, height: 40 }, { width: 1440, height: 900 }],
      ['footer button on a laptop', { left: 852, top: 660, width: 416, height: 48 }, { width: 1280, height: 720 }],
      ['field in a tablet sheet', { left: 16, top: 640, width: 736, height: 60 }, { width: 768, height: 1024 }],
      ['field in a phone sheet', { left: 16, top: 560, width: 358, height: 60 }, { width: 390, height: 844 }],
      ['footer button on a small phone', { left: 16, top: 740, width: 328, height: 48 }, { width: 360, height: 800 }],
      ['button in a short landscape phone', { left: 480, top: 320, width: 300, height: 44 }, { width: 800, height: 390 }],
    ];
    for (const [name, target, viewport] of cases) {
      const { card: at, spot } = placeTour(target, card, viewport, 'left');
      const inside = at.left >= 0 && at.top >= 0 && at.left + at.width <= viewport.width && at.top + at.height <= viewport.height;
      assert(inside && !!spot && !overlaps(at, spot), `Card for a ${name} is on screen and clear of it`);
    }
    const huge = placeTour({ left: 0, top: 56, width: 390, height: 788 }, card, { width: 390, height: 844 }, 'bottom');
    assert(!!huge.spot && huge.spot.height > 300 && !overlaps(huge.card, huge.spot), 'A full-screen target is trimmed so the card does not cover it');
    const none = placeTour(null, card, { width: 1440, height: 900 }, 'left');
    assert(none.spot === null && none.card.left === 550 && none.card.top === 355, 'With no target the card is centred');
    const tiny = placeTour({ left: 0, top: 0, width: 320, height: 300 }, { width: 340, height: 500 }, { width: 320, height: 420 }, 'right');
    assert(tiny.card.width <= 296 && tiny.card.height <= 396 && tiny.card.top >= 0, 'A card larger than the screen is capped so its buttons stay reachable');
  } finally {
    useSolarStore.setState(savedSolar, true);
    usePlanChoices.setState(savedChoices, true);
    usePreferencesStore.setState(savedPreferences, true);
    useTabStore.setState(savedTab, true);
    usePlannerStore.getState().reset();
    useTourStore.setState({ tour: null, index: 0, invite: false, seen: [] });
    g.window = originalWindow;
  }

  console.log(`\n🧭 Tour tests: ${passed} passed, ${failed} failed\n`);
  return { passed, failed };
}
