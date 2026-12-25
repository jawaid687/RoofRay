/**
 * The product tour: who is invited, what is remembered, how it moves, and where its card goes.
 * The rendered overlay is covered by the browser check.
 */
import { translations } from '../src/i18n/translations';
import { LEGACY_KEYS, TOUR_KEY, TOUR_VERSION, readTourRecord, shouldInvite } from '../src/tour/tourStorage';
import { useTourStore } from '../src/tour/tourStore';
import { MAIN_TOUR, MANUAL_TOUR } from '../src/tour/tourSteps';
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

    // Definitions
    assert(MAIN_TOUR.length >= 4 && MAIN_TOUR.length <= 6, 'The main tour has four to six steps');
    for (const step of [...MAIN_TOUR, ...MANUAL_TOUR]) {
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
    useTourStore.setState({ tour: null, index: 0, invite: false });
    g.window = originalWindow;
  }

  console.log(`\n🧭 Tour tests: ${passed} passed, ${failed} failed\n`);
  return { passed, failed };
}
