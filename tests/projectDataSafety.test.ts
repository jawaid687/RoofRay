/**
 * S1 project data safety: save status, recovery from backups, the demo, other tabs and city links.
 * Each block names the production change that would make it fail.
 */

import { useSolarStore, SolarStoreState, __setAnalysisWorkerForTests } from '../src/store/useSolarStore';
import {
  PROJECT_STORAGE_KEY,
  PROJECT_BACKUP_STORAGE_KEY,
  startProjectPersistence,
  initProjectPersistence,
  stopProjectPersistence,
  readProjectBackups,
  shouldApplyUrlCity,
  saveNoticeView,
  ProjectStorage,
  PersistenceTimers,
  SaveStatus,
  TabSync,
} from '../src/store/projectPersistence';
import { INITIAL_BUILDINGS } from '../src/data/buildings';
import { translations } from '../src/i18n/translations';

class MemoryStorage implements ProjectStorage {
  readonly data = new Map<string, string>();
  getItem(key: string) {
    return this.data.has(key) ? (this.data.get(key) as string) : null;
  }
  setItem(key: string, value: string) {
    this.data.set(key, value);
  }
  removeItem(key: string) {
    this.data.delete(key);
  }
}

/** Storage that refuses every write, like a full or blocked browser storage. */
class FullStorage extends MemoryStorage {
  full = false;
  setItem(key: string, value: string) {
    if (this.full) throw new Error('QuotaExceededError');
    super.setItem(key, value);
  }
}

class ManualTimers implements PersistenceTimers {
  private next = 1;
  readonly pending = new Map<number, () => void>();
  set(fn: () => void) {
    const id = this.next++;
    this.pending.set(id, fn);
    return id;
  }
  clear(handle: unknown) {
    this.pending.delete(handle as number);
  }
  runAll() {
    const fns = [...this.pending.values()];
    this.pending.clear();
    fns.forEach((fn) => fn());
  }
}

/** A 'storage' event source the test fires by hand (another tab writing). */
class FakeTabSync implements TabSync {
  listeners = new Set<(key: string | null, newValue: string | null) => void>();
  subscribe(fn: (key: string | null, newValue: string | null) => void) {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }
  fire(key: string | null, newValue: string | null) {
    for (const fn of [...this.listeners]) fn(key, newValue);
  }
}

/** Replaces the global timer functions so the demo's schedule can be inspected and run by hand. */
function captureGlobalTimers() {
  const g = globalThis as unknown as Record<string, unknown>;
  const real = { setTimeout: g.setTimeout, clearTimeout: g.clearTimeout, setInterval: g.setInterval, clearInterval: g.clearInterval };
  let next = 1000;
  const timeouts = new Map<number, { fn: () => unknown; ms: number }>();
  const intervals = new Map<number, () => unknown>();
  const cleared = new Set<number>();
  g.setTimeout = (fn: () => unknown, ms = 0) => {
    const id = next++;
    timeouts.set(id, { fn, ms });
    return id;
  };
  g.clearTimeout = (id: number) => {
    if (timeouts.delete(id)) cleared.add(id);
  };
  g.setInterval = (fn: () => unknown) => {
    const id = next++;
    intervals.set(id, fn);
    return id;
  };
  g.clearInterval = (id: number) => {
    if (intervals.delete(id)) cleared.add(id);
  };
  return {
    timeouts,
    intervals,
    cleared,
    /** Runs the pending timeout scheduled for `ms` (the demo's step times are distinct). */
    async run(ms: number) {
      for (const [id, t] of timeouts) {
        if (t.ms === ms) {
          timeouts.delete(id);
          await t.fn();
          return true;
        }
      }
      return false;
    },
    restore() {
      Object.assign(g, real);
    },
  };
}

const PRISTINE: SolarStoreState = useSolarStore.getState();

export async function runProjectDataSafetyTests() {
  console.log('🛡️ Starting Project Data Safety Tests (S1)...\n');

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

  const st = () => useSolarStore.getState();
  __setAnalysisWorkerForTests(null);
  const reload = () => {
    useSolarStore.setState(PRISTINE, true);
    st().resetFinancialDefaults();
    st().setCurrency('USD');
    st().setLocation(PRISTINE.location);
  };
  const timers = new ManualTimers();
  const mainDoc = (s: MemoryStorage) => JSON.parse(s.getItem(PROJECT_STORAGE_KEY) as string);

  // A saved Dhaka project with a generated layout.
  reload();
  const base = new MemoryStorage();
  let sess = startProjectPersistence(useSolarStore, { storage: base, timers, debounceMs: 500, page: null, tabSync: null });
  st().selectBuilding(INITIAL_BUILDINGS[2].id);
  st().setCityPreset('dhaka');
  st().setMonthlyConsumption(1234);
  await st().runAnalysisForSelectedBuilding();
  await st().generateSolarLayout();
  timers.runAll();
  sess.stop();
  const savedText = base.getItem(PROJECT_STORAGE_KEY) as string;
  const savedCount = JSON.parse(savedText).placedPanels.length;
  assert(savedCount > 0, 'Setup: a saved project with panels exists', String(savedCount));

  const restored = (s: MemoryStorage = new MemoryStorage(), tabSync: TabSync | null = null) => {
    if (s.getItem(PROJECT_STORAGE_KEY) === null) s.setItem(PROJECT_STORAGE_KEY, savedText);
    reload();
    const session = startProjectPersistence(useSolarStore, { storage: s, timers, debounceMs: 500, page: null, tabSync });
    return { s, session };
  };

  // ------------------------------------------------------------------------------------------
  // Save status: subscribable, and 'blocked' when a save was held back.
  // ------------------------------------------------------------------------------------------
  {
    const s = new FullStorage();
    const { session } = restored(s);
    const seen: SaveStatus[] = [];
    const off = session.subscribeSaveStatus(() => seen.push(session.saveStatus()));
    assert(session.saveStatus() === 'ok', 'Status: a restored project reports ok');
    s.full = true;
    st().selectBuilding(INITIAL_BUILDINGS[0].id); // needs a backup that cannot be written
    timers.runAll();
    assert(session.saveStatus() === 'blocked' && seen.includes('blocked'), 'Status: a held-back save reports blocked and notifies', session.saveStatus());
    assert(s.getItem(PROJECT_STORAGE_KEY) === savedText, 'Status: the last valid project is untouched while blocked');
    s.full = false;
    st().setMonthlyConsumption(999);
    timers.runAll();
    assert(session.saveStatus() === 'ok' && seen[seen.length - 1] === 'ok', 'Status: a later successful save clears blocked');
    off();
    session.stop();
  }

  // ------------------------------------------------------------------------------------------
  // Restore previous version: newest valid backup, current state kept first.
  // ------------------------------------------------------------------------------------------
  {
    const { s, session } = restored();
    assert(session.restoreLatestBackup() === 'nothing' && readProjectBackups(s).length === 0, 'Restore backup: nothing to restore without backups');
    st().selectBuilding(INITIAL_BUILDINGS[0].id); // replaces the project: the Dhaka one becomes a backup
    timers.runAll();
    st().setMonthlyConsumption(4321); // an unsaved edit on the new project
    const mainBefore = s.getItem(PROJECT_STORAGE_KEY) as string;
    assert(readProjectBackups(s).length === 1, 'Restore backup: the replaced project is kept');
    const result = session.restoreLatestBackup();
    assert(result === 'restored' && s.getItem(PROJECT_STORAGE_KEY) === savedText, 'Restore backup: the newest backup becomes the saved project', result);
    assert(st().selectedBuildingId === INITIAL_BUILDINGS[2].id && st().placedPanels.length === savedCount, 'Restore backup: the store shows the restored project');
    const raws = readProjectBackups(s).map((e) => e.raw);
    assert(raws.includes(mainBefore), 'Restore backup: the saved project it replaced is kept as a backup first');
    assert(readProjectBackups(s).some((e) => e.reason === 'before_restore' && JSON.parse(e.raw).demand.monthlyConsumptionKWh === 4321),
      'Restore backup: unsaved edits are kept as a backup first');
    timers.runAll();
    assert(s.getItem(PROJECT_STORAGE_KEY) === savedText, 'Restore backup: applying the restore is not saved again as an edit');
    session.stop();
  }
  {
    // If the current state cannot be kept, nothing is replaced.
    const s = new FullStorage();
    const { session } = restored(s);
    st().selectBuilding(INITIAL_BUILDINGS[0].id);
    timers.runAll();
    const mainBefore = s.getItem(PROJECT_STORAGE_KEY);
    st().setMonthlyConsumption(2222);
    s.full = true;
    assert(session.restoreLatestBackup() === 'failed' && s.getItem(PROJECT_STORAGE_KEY) === mainBefore && st().monthlyConsumptionKWh === 2222,
      'Restore backup: when the current state cannot be kept first, nothing changes');
    s.full = false;
    session.stop();
  }

  {
    // Repeated restores never push out an older backup of another kind (review S1-2).
    const s = new MemoryStorage();
    const doc = JSON.parse(savedText);
    const variant = (kwh: number) => JSON.stringify({ ...doc, demand: { monthlyConsumptionKWh: kwh } });
    const demoBackup = variant(7001);
    const linkBackup = variant(7002);
    s.setItem(PROJECT_BACKUP_STORAGE_KEY, JSON.stringify([
      { reason: 'building_changed', keptAt: '2026-03-01T00:00:00.000Z', raw: variant(7003) },
      { reason: 'opened_link', keptAt: '2026-02-01T00:00:00.000Z', raw: linkBackup },
      { reason: 'before_demo', keptAt: '2026-01-01T00:00:00.000Z', raw: demoBackup },
    ]));
    const { session } = restored(s);
    let ok = true;
    for (let i = 0; i < 3; i++) {
      st().setMonthlyConsumption(6100 + i); // unsaved edits, different each time
      ok = session.restoreLatestBackup() === 'restored' && ok;
    }
    const list = readProjectBackups(s);
    assert(ok && list.some((e) => e.raw === demoBackup && e.reason === 'before_demo') && list.some((e) => e.raw === linkBackup),
      'Restore backup: three restores keep older before_demo and opened_link backups', list.map((e) => e.reason).join(','));
    assert(list.length <= 5, 'Restore backup: the backup limit still holds', String(list.length));
    session.stop();
  }

  // ------------------------------------------------------------------------------------------
  // Notice view: shown only when saving is blocked or paused by another tab.
  // ------------------------------------------------------------------------------------------
  assert(saveNoticeView('ok') === null && saveNoticeView('paused_demo') === null, 'Notice: hidden while saving works and during the demo');
  assert(saveNoticeView('blocked')?.kind === 'blocked' && saveNoticeView('blocked')?.canLoadLatest === false,
    'Notice: blocked offers no action that would need to write');
  assert(saveNoticeView('paused_other_tab')?.kind === 'other_tab' && saveNoticeView('paused_other_tab')?.canLoadLatest === true,
    'Notice: another tab offers Load latest');
  assert(Object.keys(saveNoticeView('paused_other_tab') ?? {}).every((k) => k !== 'canRestore'),
    'Notice: never offers a backup restore that would write over the other tab\'s project');
  {
    const en = translations.en.saveNotice;
    const bn = translations.bn.saveNotice;
    const keys = Object.keys(en) as (keyof typeof en)[];
    assert(keys.length >= 4 && keys.includes('loadLatest') && keys.every((k) => typeof bn[k] === 'string' && bn[k].length > 0 && bn[k] !== en[k]), 'Notice: every English string has its own Bangla text');
  }

  // ------------------------------------------------------------------------------------------
  // Demo: never written over the saved project; stopping cancels every remaining step.
  // ------------------------------------------------------------------------------------------
  {
    const s = new MemoryStorage();
    s.setItem(PROJECT_STORAGE_KEY, savedText);
    reload();
    const session = initProjectPersistence(useSolarStore, { storage: s, timers, debounceMs: 500, page: null, tabSync: null });
    const clock = captureGlobalTimers();
    try {
      st().startDemoTour();
      assert(session.saveStatus() === 'paused_demo', 'Demo: saving is paused while the demo plays', session.saveStatus());
      await clock.run(1500); // step 2 starts the sun-path interval
      await clock.run(4200);
      await clock.run(6200); // the demo changes panel type and demand
      assert(clock.intervals.size === 1, 'Demo: the sun-path animation is running');
      const scheduled = [...clock.timeouts.keys(), ...clock.intervals.keys()];
      st().stopDemoTour();
      assert(scheduled.length > 0 && scheduled.every((id) => clock.cleared.has(id)) && clock.timeouts.size === 0 && clock.intervals.size === 0,
        'Demo: stopping cancels every remaining step and the animation', `${clock.timeouts.size} timeouts, ${clock.intervals.size} intervals left`);
      timers.runAll();
      assert(s.getItem(PROJECT_STORAGE_KEY) === savedText, 'Demo: stopping the demo does not save the demo plan over the project');
      assert(session.saveStatus() === 'ok', 'Demo: saving resumes after the demo');
      st().setMonthlyConsumption(1777); // the user keeps working
      timers.runAll();
      assert(mainDoc(s).demand.monthlyConsumptionKWh === 1777 && readProjectBackups(s).some((e) => e.raw === savedText && e.reason === 'before_demo'),
        'Demo: a later user edit is saved and the pre-demo project is kept as a backup');
    } finally {
      clock.restore();
      stopProjectPersistence();
    }
  }
  {
    // A demo that runs to the end: its plan is shown but not saved.
    const s = new MemoryStorage();
    s.setItem(PROJECT_STORAGE_KEY, savedText);
    reload();
    initProjectPersistence(useSolarStore, { storage: s, timers, debounceMs: 500, page: null, tabSync: null });
    const clock = captureGlobalTimers();
    try {
      st().startDemoTour();
      await clock.run(6200);
      st().setOptimizationMode('balanced');
      await clock.run(9800);
      assert(!st().isDemoPlaying && st().optimizationMode === 'balanced', 'Demo end: the demo has finished and its plan is on screen');
      timers.runAll();
      assert(s.getItem(PROJECT_STORAGE_KEY) === savedText, 'Demo end: the finished demo plan is not written over the saved project');
    } finally {
      clock.restore();
      stopProjectPersistence();
    }
  }
  {
    // A layout the demo started lands after the demo stopped: still not saved.
    const { s, session } = restored();
    useSolarStore.setState({ isDemoPlaying: true });
    useSolarStore.setState({ layoutStatus: 'generating' });
    useSolarStore.setState({ isDemoPlaying: false });
    useSolarStore.setState({ placedPanels: st().placedPanels.slice(0, 2), layoutStatus: 'generated' });
    timers.runAll();
    assert(s.getItem(PROJECT_STORAGE_KEY) === savedText, 'Demo tail: a demo layout finishing after the stop is not saved');
    session.stop();
  }

  // ------------------------------------------------------------------------------------------
  // Other tabs: a newer save elsewhere pauses this tab instead of being overwritten.
  // ------------------------------------------------------------------------------------------
  {
    const tabs = new FakeTabSync();
    const { s, session } = restored(new MemoryStorage(), tabs);
    const otherTab = JSON.stringify({ ...JSON.parse(savedText), demand: { monthlyConsumptionKWh: 8888 } });
    s.setItem(PROJECT_STORAGE_KEY, otherTab);
    tabs.fire('roofray_ui_language', 'bn');
    assert(session.saveStatus() === 'ok', 'Tabs: other keys do not pause saving');
    tabs.fire(PROJECT_STORAGE_KEY, otherTab);
    assert(session.saveStatus() === 'paused_other_tab', 'Tabs: another tab\'s save pauses this tab', session.saveStatus());
    st().setMonthlyConsumption(3333);
    timers.runAll();
    session.flush();
    assert(s.getItem(PROJECT_STORAGE_KEY) === otherTab, 'Tabs: this tab does not overwrite the other tab\'s project');
    assert(readProjectBackups(s).some((e) => JSON.parse(e.raw).demand.monthlyConsumptionKWh === 3333),
      'Tabs: this tab\'s unsaved edits are kept as a backup, not discarded');
    tabs.fire(PROJECT_STORAGE_KEY, otherTab);
    assert(session.restoreLatestBackup() === 'failed' && s.getItem(PROJECT_STORAGE_KEY) === otherTab,
      'Tabs: restoring a backup is refused while paused (it would overwrite the other tab\'s project)');
    assert(session.restoreNow() && session.saveStatus() === 'ok' && st().monthlyConsumptionKWh === 8888, 'Tabs: Load latest reads the other tab\'s project and resumes saving');
    assert(readProjectBackups(s).some((e) => e.reason === 'edited_while_paused' && JSON.parse(e.raw).demand.monthlyConsumptionKWh === 3333),
      'Tabs: after Load latest this tab\'s edits stay recoverable');
    session.stop();
    assert(tabs.listeners.size === 0, 'Tabs: the listener is removed when the session stops');
  }
  {
    // Paused, and this tab's edits cannot be kept either: the notice must say saving is blocked.
    const tabs = new FakeTabSync();
    const s = new FullStorage();
    const { session } = restored(s, tabs);
    const otherTab = JSON.stringify({ ...JSON.parse(savedText), demand: { monthlyConsumptionKWh: 8889 } });
    s.setItem(PROJECT_STORAGE_KEY, otherTab);
    tabs.fire(PROJECT_STORAGE_KEY, otherTab);
    s.full = true;
    st().setMonthlyConsumption(3434);
    timers.runAll();
    assert(session.saveStatus() === 'blocked' && s.getItem(PROJECT_STORAGE_KEY) === otherTab, 'Tabs: a paused tab that cannot keep its edits reports blocked', session.saveStatus());
    s.full = false;
    session.stop();
  }
  {
    // This tab's own write echoed back (same text) does not pause it.
    const tabs = new FakeTabSync();
    const { s, session } = restored(new MemoryStorage(), tabs);
    st().setMonthlyConsumption(1500);
    timers.runAll();
    tabs.fire(PROJECT_STORAGE_KEY, s.getItem(PROJECT_STORAGE_KEY));
    assert(session.saveStatus() === 'ok', 'Tabs: the text this tab wrote does not pause it');
    session.stop();
  }

  // ------------------------------------------------------------------------------------------
  // City links never change a restored project.
  // ------------------------------------------------------------------------------------------
  assert(!shouldApplyUrlCity({ status: 'restored' }) && !shouldApplyUrlCity({ status: 'restored_with_warnings' }),
    'City link: ?city= is not applied over a restored project');
  assert(shouldApplyUrlCity({ status: 'empty' }) && shouldApplyUrlCity({ status: 'rejected' }) && shouldApplyUrlCity(null),
    'City link: without a restored project ?city= opens that city as before');
  assert(PROJECT_BACKUP_STORAGE_KEY === 'roofray_active_project_backup', 'Backups: storage key unchanged');

  reload();
  console.log(`\n========================================`);
  console.log(`Project Data Safety Tests: ${passed} passed, ${failed} failed.`);
  console.log(`========================================\n`);
  return { passed, failed };
}
