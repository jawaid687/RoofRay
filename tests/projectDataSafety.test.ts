/**
 * S1 project data safety: save status, recovery from backups, the demo, other tabs and city links.
 * Each block names the production change that would make it fail.
 */

import { readFileSync } from 'node:fs';
import { useSolarStore, SolarStoreState, __setAnalysisWorkerForTests } from '../src/store/useSolarStore';
import { useBuildingSwitch } from '../src/store/useBuildingSwitch';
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
  blockedKey: string | null = null;
  unreadableBackupReads = 0;
  getItem(key: string) {
    if (key === PROJECT_BACKUP_STORAGE_KEY && this.unreadableBackupReads > 0) {
      this.unreadableBackupReads--;
      throw new Error('Backup storage read failed');
    }
    return super.getItem(key);
  }
  setItem(key: string, value: string) {
    if (this.full || key === this.blockedKey) throw new Error('QuotaExceededError');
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

  // M1: a switch must flush the currently open project and keep it recoverable before selecting.
  {
    const { s, session } = restored();
    const target = INITIAL_BUILDINGS[0].id;
    const source = st().selectedBuildingId;
    st().setMonthlyConsumption(2345);
    const ready = session.saveBeforeBuildingSwitch();
    assert(ready === true, 'M1: the current layout can be saved before switching');
    const protectedText = s.getItem(PROJECT_STORAGE_KEY);
    assert(st().selectedBuildingId === source && mainDoc(s).demand.monthlyConsumptionKWh === 2345 &&
      mainDoc(s).placedPanels.length === savedCount && timers.pending.size === 0,
      'M1: the pending edit is flushed while the source building is still selected');
    assert(readProjectBackups(s).some((entry) => entry.raw === protectedText),
      'M1: the exact saved project has a recovery copy before the switch');
    if (ready) st().selectBuilding(target);
    session.stop();
    const reopened = restored(s).session;
    assert(st().selectedBuildingId === target && st().placedPanels.length === 0,
      'M1: reload opens the new building');
    assert(reopened.restoreLatestBackup() === 'restored' && st().selectedBuildingId === source &&
      st().monthlyConsumptionKWh === 2345 && st().placedPanels.length === savedCount &&
      s.getItem(PROJECT_STORAGE_KEY) === protectedText,
      'M1: recovery after reload restores the exact project including the latest edit');
    const recoveryCount = readProjectBackups(s).length;
    assert(reopened.saveBeforeBuildingSwitch() && s.getItem(PROJECT_STORAGE_KEY) === protectedText &&
      readProjectBackups(s).length === recoveryCount && readProjectBackups(s)[0]?.raw === protectedText,
      'M1: leaving an unchanged restored project makes its existing copy the latest recovery');
    st().selectBuilding(INITIAL_BUILDINGS[1].id);
    reopened.flush();
    assert(reopened.restoreLatestBackup() === 'restored' && st().selectedBuildingId === source &&
      s.getItem(PROJECT_STORAGE_KEY) === protectedText,
      'M1: another switch recovers the project just left ahead of older backups');
    reopened.stop();
  }

  {
    const s = new FullStorage();
    const { session } = restored(s);
    st().setMonthlyConsumption(2345);
    s.full = true;
    assert(session.saveBeforeBuildingSwitch() === false && st().placedPanels.length === savedCount &&
      st().monthlyConsumptionKWh === 2345 && s.getItem(PROJECT_STORAGE_KEY) === savedText,
      'M1: a failed save leaves the open layout and last saved project intact');
    s.full = false;
    assert(session.saveBeforeBuildingSwitch() === true && mainDoc(s).demand.monthlyConsumptionKWh === 2345,
      'M1: the same pending edit can be saved when storage is writable again');
    s.full = true;
    assert(!session.saveBeforeBuildingSwitch(),
      'M1: a recovery copy does not bypass the writable-storage check on retry');
    session.stop();
  }

  {
    const { session } = restored();
    session.stop();
    const unavailable = startProjectPersistence(useSolarStore, { storage: null, timers, page: null, tabSync: null });
    assert(unavailable.saveBeforeBuildingSwitch() === false && st().placedPanels.length === savedCount,
      'M1: unavailable storage cannot approve a switch');
    unavailable.stop();
  }

  {
    const s = new FullStorage();
    const { session } = restored(s);
    const earlierBackup = JSON.stringify([{ raw: savedText, reason: 'before_demo', keptAt: '2026-12-15T00:00:00Z' }]);
    s.setItem(PROJECT_BACKUP_STORAGE_KEY, earlierBackup);
    st().setMonthlyConsumption(2345);
    s.unreadableBackupReads = 1;
    assert(!session.saveBeforeBuildingSwitch() && s.getItem(PROJECT_BACKUP_STORAGE_KEY) === earlierBackup,
      'M1: a failed recovery read stops confirmation and keeps earlier backups');
    session.stop();
  }

  for (const eventDelivered of [false, true]) {
    const tabSync = new FakeTabSync();
    const { s, session } = restored(new MemoryStorage(), tabSync);
    const otherDoc = JSON.parse(savedText);
    otherDoc.demand.monthlyConsumptionKWh = 3456;
    const otherText = JSON.stringify(otherDoc);
    st().setMonthlyConsumption(2345);
    s.setItem(PROJECT_STORAGE_KEY, otherText);
    if (eventDelivered) tabSync.fire(PROJECT_STORAGE_KEY, otherText);
    assert(session.saveBeforeBuildingSwitch() === false && session.saveStatus() === 'paused_other_tab' &&
      st().placedPanels.length === savedCount && st().monthlyConsumptionKWh === 2345 &&
      s.getItem(PROJECT_STORAGE_KEY) === otherText,
      `M1: a competing save prevents a switch ${eventDelivered ? 'after' : 'before'} the storage event`);
    timers.runAll();
    assert(s.getItem(PROJECT_STORAGE_KEY) === otherText,
      'M1: the pending autosave still respects the other tab');
    session.stop();
  }

  {
    const s = new FullStorage();
    s.setItem(PROJECT_STORAGE_KEY, savedText);
    reload();
    initProjectPersistence(useSolarStore, { storage: s, timers, page: null, tabSync: null });
    const switcher = useBuildingSwitch.getState;
    const source = st().selectedBuildingId;
    const target = INITIAL_BUILDINGS[0].id;
    try {
      st().setMonthlyConsumption(2345);
      switcher().request(target);
      assert(switcher().pending?.to === target && st().selectedBuildingId === source,
        'M1: requesting a populated-roof switch keeps the original building selected');
      switcher().cancel();
      assert(switcher().pending === null && st().placedPanels.length === savedCount &&
        st().monthlyConsumptionKWh === 2345 && s.getItem(PROJECT_STORAGE_KEY) === savedText,
        'M1: Stay Here leaves the layout and its pending edit alone');
      switcher().request(target);
      s.blockedKey = PROJECT_BACKUP_STORAGE_KEY;
      switcher().confirm();
      assert(switcher().saveFailed && switcher().pending?.to === target && st().selectedBuildingId === source &&
        st().placedPanels.length === savedCount && mainDoc(s).demand.monthlyConsumptionKWh === 2345,
        'M1: a successful main save is insufficient when the backup cannot be written');
      s.blockedKey = null;
      switcher().confirm();
      assert(switcher().pending === null && st().selectedBuildingId === target && st().placedPanels.length === 0,
        'M1: confirmation switches only after the recovery copy can be written');
      switcher().request(INITIAL_BUILDINGS[1].id);
      assert(switcher().pending === null && st().selectedBuildingId === INITIAL_BUILDINGS[1].id,
        'M1: empty roofs switch immediately');
    } finally {
      switcher().cancel();
      stopProjectPersistence();
    }
  }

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
  // Saved plans: every kept plan can be listed and opened, and opening one loses nothing.
  // ------------------------------------------------------------------------------------------
  {
    const { s, session } = restored();
    const source = INITIAL_BUILDINGS[2].id;
    let notified = 0;
    const off = session.subscribeSaveStatus(() => notified++);
    assert(session.savedPlans().length === 0, 'Saved plans: the open project is not listed as another plan');
    session.saveBeforeBuildingSwitch();
    st().selectBuilding(INITIAL_BUILDINGS[0].id);
    timers.runAll();
    const plans = session.savedPlans();
    assert(plans.length === 1 && plans[0].buildingId === source && plans[0].city === 'Dhaka' && plans[0].panelCount === savedCount &&
      plans[0].systemKW > 0 && !Number.isNaN(Date.parse(plans[0].savedAt)),
      'Saved plans: a plan left by a building switch is listed with its building, city and size', JSON.stringify(plans).slice(0, 200));
    assert(notified > 0 && session.savedPlans() === plans, 'Saved plans: the screen is told, and the list is stable between changes');
    assert(session.openSavedPlan(plans[0].id) === 'restored' && st().selectedBuildingId === source && st().placedPanels.length === savedCount &&
      s.getItem(PROJECT_STORAGE_KEY) === savedText, 'Saved plans: opening it brings back the exact plan');
    assert(session.savedPlans().every((p) => p.panelCount > 0), 'Saved plans: an empty roof is never listed');
    assert(session.openSavedPlan('not a kept plan') === 'nothing' && st().placedPanels.length === savedCount, 'Saved plans: an unknown plan changes nothing');
    off();
    session.stop();
  }
  {
    // A full list: opening the third plan loses none of the five, nor the edit still waiting to be saved.
    const s = new MemoryStorage();
    const doc = JSON.parse(savedText);
    const variant = (kwh: number) => JSON.stringify({ ...doc, demand: { monthlyConsumptionKWh: kwh } });
    const kept = [7001, 7002, 7003, 7004, 7005].map(variant);
    s.setItem(PROJECT_BACKUP_STORAGE_KEY, JSON.stringify(kept.map((raw) => ({ reason: 'building_changed', keptAt: '2026-01-01T00:00:00.000Z', raw }))));
    const { session } = restored(s);
    st().setMonthlyConsumption(6543);
    assert(session.openSavedPlan(kept[2]) === 'restored' && st().monthlyConsumptionKWh === 7003, 'Saved plans: any plan in the list can be opened, not only the newest');
    const held = [s.getItem(PROJECT_STORAGE_KEY), ...readProjectBackups(s).map((e) => e.raw)] as string[];
    assert(kept.every((raw) => held.includes(raw)) && held.some((raw) => JSON.parse(raw).demand.monthlyConsumptionKWh === 6543),
      'Saved plans: a full list keeps every plan and the latest unsaved edit', held.map((r) => JSON.parse(r).demand.monthlyConsumptionKWh).join(','));
    session.stop();
  }
  {
    // A blank roof on screen must not push the oldest plan out of a full list.
    const s = new MemoryStorage();
    const doc = JSON.parse(savedText);
    const variant = (kwh: number) => JSON.stringify({ ...doc, demand: { monthlyConsumptionKWh: kwh } });
    const kept = [7001, 7002, 7003, 7004, 7005].map(variant);
    s.setItem(PROJECT_STORAGE_KEY, JSON.stringify({ ...doc, placedPanels: [] }));
    s.setItem(PROJECT_BACKUP_STORAGE_KEY, JSON.stringify(kept.map((raw) => ({ reason: 'building_changed', keptAt: '2026-01-01T00:00:00.000Z', raw }))));
    const { session } = restored(s);
    session.openSavedPlan(kept[0]);
    const held = [s.getItem(PROJECT_STORAGE_KEY), ...readProjectBackups(s).map((e) => e.raw)];
    assert(kept.every((raw) => held.includes(raw)), 'Saved plans: a blank roof never pushes out a kept plan');
    session.stop();
  }
  {
    const s = new FullStorage();
    const { session } = restored(s);
    session.saveBeforeBuildingSwitch();
    st().selectBuilding(INITIAL_BUILDINGS[0].id);
    timers.runAll();
    const [plan] = session.savedPlans();
    const mainBefore = s.getItem(PROJECT_STORAGE_KEY);
    const backupsBefore = s.getItem(PROJECT_BACKUP_STORAGE_KEY);
    s.blockedKey = PROJECT_STORAGE_KEY;
    assert(session.openSavedPlan(plan.id) === 'failed' && s.getItem(PROJECT_STORAGE_KEY) === mainBefore &&
      s.getItem(PROJECT_BACKUP_STORAGE_KEY) === backupsBefore && st().selectedBuildingId === INITIAL_BUILDINGS[0].id,
      'Saved plans: when storage refuses, the project, the list and the screen stay as they were');
    s.blockedKey = null;
    st().setMonthlyConsumption(888);
    st().setMonthlyConsumption(889);
    useSolarStore.setState({ layoutStatus: 'generating' });
    assert(session.openSavedPlan(plan.id) === 'failed' && st().selectedBuildingId === INITIAL_BUILDINGS[0].id,
      'Saved plans: a layout being generated cannot land on an opened plan');
    session.stop();
  }
  {
    // The demo's plan is on screen while the person's own plan is still the saved project.
    const s = new MemoryStorage();
    s.setItem(PROJECT_STORAGE_KEY, savedText);
    reload();
    const session = initProjectPersistence(useSolarStore, { storage: s, timers, debounceMs: 500, page: null, tabSync: null });
    const clock = captureGlobalTimers();
    try {
      st().startDemoTour();
      await clock.run(6200);
      assert(session.savedPlans().length === 0 && session.openSavedPlan(savedText) === 'failed', 'Saved plans: nothing can be opened while the demo plays');
      st().stopDemoTour();
      const plans = session.savedPlans();
      assert(plans.length === 1 && plans[0].id === savedText, 'Saved plans: after the demo the person\'s own plan is listed');
      assert(session.openSavedPlan(savedText) === 'restored' && st().monthlyConsumptionKWh === 1234 && s.getItem(PROJECT_STORAGE_KEY) === savedText,
        'Saved plans: it can be opened straight after the demo');
      assert(session.savedPlans().length === 0, 'Saved plans: once open it is no longer listed as another plan');

      st().startDemoTour();
      await clock.run(6200);
      st().stopDemoTour();
      st().setMonthlyConsumption(1777);
      assert(session.openSavedPlan(savedText) === 'restored' && s.getItem(PROJECT_STORAGE_KEY) === savedText &&
        readProjectBackups(s).some((e) => JSON.parse(e.raw).demand.monthlyConsumptionKWh === 1777),
        'Saved plans: an edit made to the demo plan is kept when the own plan is opened');
    } finally {
      clock.restore();
      stopProjectPersistence();
    }
  }
  {
    const tabs = new FakeTabSync();
    const { s, session } = restored(new MemoryStorage(), tabs);
    session.saveBeforeBuildingSwitch();
    st().selectBuilding(INITIAL_BUILDINGS[0].id);
    timers.runAll();
    const [plan] = session.savedPlans();
    const other = JSON.stringify({ ...JSON.parse(savedText), demand: { monthlyConsumptionKWh: 5555 } });
    s.setItem(PROJECT_STORAGE_KEY, other); // written before this tab hears about it
    assert(session.openSavedPlan(plan.id) === 'failed' && s.getItem(PROJECT_STORAGE_KEY) === other && session.saveStatus() === 'paused_other_tab',
      'Saved plans: another tab\'s newer project is never written over');
    session.stop();
  }
  // Coming back to a building brings back its plan; it never opens on an empty roof while one is kept.
  {
    const open = (s: MemoryStorage) => {
      reload();
      useBuildingSwitch.getState().cancel();
      return initProjectPersistence(useSolarStore, { storage: s, timers, debounceMs: 500, page: null, tabSync: null });
    };
    const settled = async () => {
      while (st().analysisStatus === 'analyzing') await new Promise((done) => setTimeout(done, 5));
    };
    const go = async (id: string) => {
      useBuildingSwitch.getState().request(id);
      if (useBuildingSwitch.getState().pending) useBuildingSwitch.getState().confirm();
      await settled();
      timers.runAll();
    };
    const source = INITIAL_BUILDINGS[2].id;
    const other = INITIAL_BUILDINGS[0].id;
    const doc = JSON.parse(savedText);
    const kwhOf = (raw: string) => JSON.parse(raw).demand.monthlyConsumptionKWh;

    const s = new MemoryStorage();
    s.setItem(PROJECT_STORAGE_KEY, savedText);
    const session = open(s);
    await go(other);
    assert(st().selectedBuildingId === other && st().placedPanels.length === 0, 'Return: a building without a plan opens empty');
    await go(source);
    assert(st().selectedBuildingId === source && st().placedPanels.length === savedCount && st().monthlyConsumptionKWh === 1234,
      'Return: choosing the first building again brings back its plan', `${st().placedPanels.length} panels`);
    assert(st().placedPanels.every((p) => p.annualKWh !== undefined), 'Return: its panels have their yearly figures');
    assert(session.savedPlans().length === 0 && readProjectBackups(s).length === 0, 'Return: an open plan is not listed again as an old copy');
    st().setMonthlyConsumption(1500);
    await go(other);
    await go(source);
    assert(st().monthlyConsumptionKWh === 1500 && session.savedPlans().length === 0, 'Return: the latest version comes back, with no pile of older copies');

    await go(other);
    st().setCityPreset('lon');
    timers.runAll();
    await go(source);
    assert(st().location.city === 'London' && st().placedPanels.length === 0 && session.savedPlans().some((p) => p.buildingId === source && p.city === 'Dhaka'),
      'Return: a plan for another city never changes the chosen city; it stays in the list');
    stopProjectPersistence();

    // Six buildings in turn: going back to the oldest must not drop it to make room.
    const full = new MemoryStorage();
    const oldest = JSON.stringify({ ...doc, demand: { monthlyConsumptionKWh: 7000 } });
    const filler = [7001, 7002, 7003, 7004].map((kwh) => JSON.stringify({ ...doc, location: { ...doc.location, city: 'Elsewhere' }, demand: { monthlyConsumptionKWh: kwh } }));
    const keep = (raw: string) => ({ reason: 'building_changed', keptAt: '2026-01-01T00:00:00.000Z', raw });
    full.setItem(PROJECT_BACKUP_STORAGE_KEY, JSON.stringify([...filler, oldest].map(keep)));
    open(full);
    st().selectBuilding(other);
    st().setCityPreset('dhaka');
    await st().runAnalysisForSelectedBuilding();
    await st().generateSolarLayout();
    timers.runAll();
    const leftPanels = st().placedPanels.length;
    await go(source);
    const held = readProjectBackups(full);
    assert(st().monthlyConsumptionKWh === 7000 && leftPanels > 0 && held.length === 5 && filler.every((raw) => held.some((e) => e.raw === raw)),
      'Return: with a full list the oldest plan still comes back and no other is lost', held.map((e) => kwhOf(e.raw)).join(','));
    assert(JSON.parse(held[0].raw).buildingId === other && held[0].reason === 'building_changed',
      'Return: the plan just left is the newest in the list, not the first to be dropped', held[0].reason);
    stopProjectPersistence();

    // Older copies of a building's plan give way before another building's only plan.
    const crowded = new MemoryStorage();
    const at = (buildingId: string, kwh: number) => JSON.stringify({ ...doc, buildingId, demand: { monthlyConsumptionKWh: kwh } });
    const only = at('house-8', 7100);
    crowded.setItem(PROJECT_STORAGE_KEY, savedText);
    crowded.setItem(PROJECT_BACKUP_STORAGE_KEY, JSON.stringify([at(other, 7101), at(other, 7102), at('bldg-4', 7103), at('bldg-4', 7104), only].map(keep)));
    open(crowded);
    await go('house-12');
    const crowdedList = readProjectBackups(crowded);
    assert(crowdedList.length === 5 && crowdedList.some((e) => e.raw === only) && !crowdedList.some((e) => kwhOf(e.raw) === 7104),
      'Return: an old copy is dropped before another building\'s only plan', crowdedList.map((e) => kwhOf(e.raw)).join(','));
    stopProjectPersistence();

    // Reset view clears the selection, not the project: picking the same building only selects it.
    const view = new MemoryStorage();
    view.setItem(PROJECT_STORAGE_KEY, savedText);
    view.setItem(PROJECT_BACKUP_STORAGE_KEY, JSON.stringify([at(source, 7200)].map(keep)));
    open(view);
    st().setMonthlyConsumption(1600);
    st().resetToDefaultView();
    useBuildingSwitch.getState().request(source);
    assert(useBuildingSwitch.getState().pending === null && st().selectedBuildingId === source && st().placedPanels.length === savedCount &&
      st().monthlyConsumptionKWh === 1600 && st().liveShading !== null,
      'Return: after Reset view the same building is picked without a question, its layout untouched');
    useBuildingSwitch.getState().cancel();
    stopProjectPersistence();

    // The dialog promises to save what is on screen, so that includes the demo's plan.
    const demo = new MemoryStorage();
    demo.setItem(PROJECT_STORAGE_KEY, savedText);
    const demoSession = open(demo);
    const clock = captureGlobalTimers();
    try {
      st().startDemoTour();
      await clock.run(6200);
      st().stopDemoTour();
    } finally {
      clock.restore();
    }
    const demoKwh = st().monthlyConsumptionKWh;
    await go(other);
    assert(demoSession.savedPlans().some((p) => kwhOf(p.id) === demoKwh) && demoSession.savedPlans().some((p) => p.id === savedText),
      'Return: switching after the demo keeps both the demo plan and the own plan');
    useBuildingSwitch.getState().cancel();
    stopProjectPersistence();
  }
  {
    const en = translations.en.savedPlans;
    const bn = translations.bn.savedPlans;
    const keys = Object.keys(en ?? {}) as (keyof typeof en)[];
    assert(keys.length > 0 && keys.every((k) => bn[k] && bn[k] !== en[k]), 'Saved plans: every English string has its own Bangla text');
    const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
    assert(read('src/components/panels/BuildingInspector.tsx').includes('<SavedPlans'), 'Saved plans: the list opens from the building picker, in both modes');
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
