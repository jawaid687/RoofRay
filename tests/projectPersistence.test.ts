/**
 * A1 project persistence regression tests.
 * Each block names the production change that would make it fail.
 */

import { useSolarStore, SolarStoreState, __setAnalysisWorkerForTests } from '../src/store/useSolarStore';
import {
  PROJECT_SCHEMA_VERSION,
  PROJECT_STORAGE_KEY,
  LEGACY_PROJECT_STORAGE_KEY,
  PROJECT_REJECTED_STORAGE_KEY,
  PROJECT_BACKUP_STORAGE_KEY,
  buildProjectDocument,
  parseProjectDocument,
  startProjectPersistence,
  initProjectPersistence,
  stopProjectPersistence,
  readProjectBackups,
  PROJECT_BACKUP_LIMIT,
  readRejectedProjects,
  shouldApplyUrlBuilding,
  ProjectStorage,
  PersistenceTimers,
} from '../src/store/projectPersistence';
import { runAnnualAnalysisSync } from '../src/simulation/annualAnalysis';
import { INITIAL_BUILDINGS } from '../src/data/buildings';
import { PANEL_TYPES } from '../src/data/panelTypes';
import { PlacedPanel } from '../src/types';
import { estimatePanelYield, YIELD_MODEL_VERSION } from '../src/calculations/yieldModel';
import { getPanelBounds } from '../src/optimization/manualPlacement';

class MemoryStorage implements ProjectStorage {
  readonly data = new Map<string, string>();
  writes = 0;
  getItem(key: string) {
    return this.data.has(key) ? (this.data.get(key) as string) : null;
  }
  setItem(key: string, value: string) {
    this.writes++;
    this.data.set(key, value);
  }
  removeItem(key: string) {
    this.data.delete(key);
  }
}

/** Timers the test fires by hand, so the debounce is observable without waiting. */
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

/** Storage with a size limit, like a nearly full browser quota. */
class QuotaStorage extends MemoryStorage {
  constructor(public limit: number) {
    super();
  }
  setItem(key: string, value: string) {
    let size = key.length + value.length;
    for (const [k, v] of this.data) if (k !== key) size += k.length + v.length;
    if (size > this.limit) {
      const err = new Error('The quota has been exceeded.');
      err.name = 'QuotaExceededError';
      throw err;
    }
    super.setItem(key, value);
  }
}

/** A worker the test completes by hand, so a user edit can happen while the analysis runs. */
class FakeWorker {
  readonly posted: { type: string; id: string; params: Parameters<typeof runAnnualAnalysisSync>[0] }[] = [];
  private listeners: ((e: { data: unknown }) => void)[] = [];
  addEventListener(_type: string, fn: (e: { data: unknown }) => void) {
    this.listeners.push(fn);
  }
  removeEventListener(_type: string, fn: (e: { data: unknown }) => void) {
    this.listeners = this.listeners.filter((l) => l !== fn);
  }
  postMessage(message: { type: string; id: string; params: Parameters<typeof runAnnualAnalysisSync>[0] }) {
    this.posted.push(message);
  }
  complete(start: { id: string; params: Parameters<typeof runAnnualAnalysisSync>[0] }) {
    for (const l of [...this.listeners]) l({ data: { type: 'COMPLETE', id: start.id, output: runAnnualAnalysisSync(start.params) } });
  }
}

// Captured when the module loads, before any suite has touched the store: the state of a fresh page.
const PRISTINE: SolarStoreState = useSolarStore.getState();

export async function runProjectPersistenceTests() {
  console.log('💾 Starting Project Persistence Tests (A1)...\n');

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
  const pristine = PRISTINE;
  __setAnalysisWorkerForTests(null); // synchronous analysis; no fake worker left by other suites
  // A page reload: the store starts again from its defaults (module globals included).
  const reload = () => {
    useSolarStore.setState(pristine, true);
    st().resetFinancialDefaults();
    st().setCurrency('USD');
    st().setLocation(pristine.location);
  };
  const geometry = (panels: readonly PlacedPanel[]) =>
    JSON.stringify(panels.map((p) => [p.id, p.gridCol, p.gridRow, p.localX, p.localZ, p.width, p.length, p.orientation, p.tiltDegrees, p.wattage]));
  const ctx = { buildings: INITIAL_BUILDINGS, panelTypes: PANEL_TYPES };
  const panelsIn = (text: string | null) => (text ? (JSON.parse(text).placedPanels as unknown[]).length : -1);

  // Build a project the way a user would: Dhaka, second building, 450 W panels, custom economics.
  reload();
  const building = INITIAL_BUILDINGS[2];
  st().selectBuilding(building.id);
  st().setCityPreset('dhaka');
  st().setSelectedPanelType(PANEL_TYPES[1].id);
  st().setMonthlyConsumption(1234);
  st().setOptimizationMode('max_generation');
  await st().runAnalysisForSelectedBuilding();
  await st().generateSolarLayout();
  st().setCustomFinancials({ tariff: 12.25, costPerKW: 80000, baseCost: 20000, emissionFactor: 0.6, exportCreditRatio: 0.4 });
  st().setPanelOrientation('landscape');
  const saved = {
    buildingId: st().selectedBuildingId,
    latitude: st().location.latitude,
    city: st().location.city,
    panelTypeId: st().selectedPanelTypeId,
    demand: st().monthlyConsumptionKWh,
    mode: st().optimizationMode,
    currency: st().currency,
    tariff: st().customElectricityTariff,
    costPerKW: st().customCostPerKW,
    baseCost: st().customBaseCost,
    emission: st().customGridEmissionFactor,
    exportRatio: st().customExportCreditRatio,
    orientation: st().panelOrientation,
    layoutStatus: st().layoutStatus,
    maxPossiblePanels: st().maxPossiblePanels,
    geometry: geometry(st().placedPanels),
    count: st().placedPanels.length,
    annualKWh: st().energyProfile.annualGenerationKWh,
  };
  assert(saved.count > 0 && saved.currency === 'BDT' && saved.layoutStatus === 'generated', 'Setup: a Dhaka project with a generated layout exists', `${saved.count} panels, ${saved.layoutStatus}`);

  // ------------------------------------------------------------------------------------------
  // Save and restore. Fails if export drops a field or restore does not apply it.
  // ------------------------------------------------------------------------------------------
  const exported = JSON.parse(st().exportProjectState());
  assert(exported.schemaVersion === PROJECT_SCHEMA_VERSION && PROJECT_SCHEMA_VERSION === 2, 'Export: carries schema version 2');
  assert(
    exported.placedPanels.every((p: PlacedPanel) => p.annualKWh === undefined && p.monthlyKWh === undefined && p.yieldBasis === undefined),
    'Export: panels are stored as geometry only (estimates are recalculated, never trusted from storage)'
  );

  const storage = new MemoryStorage();
  const timers = new ManualTimers();
  let session = startProjectPersistence(useSolarStore, { storage, timers, debounceMs: 500 });
  assert(session.report.status === 'empty' && storage.writes === 0, 'Empty storage: nothing restored, nothing written at start');
  assert(session.restoreNotice() === null, 'L1: an empty workspace has no restore notice');
  st().setCustomFinancials({ tariff: 12.5 }); // the user's next edit is what gets saved
  saved.tariff = st().customElectricityTariff;
  timers.runAll();
  assert(storage.getItem(PROJECT_STORAGE_KEY) !== null, 'Autosave: a change is written after the debounce');
  session.stop();

  reload();
  assert(st().placedPanels.length === 0 && st().customElectricityTariff === null, 'Reload: store starts from defaults');
  session = startProjectPersistence(useSolarStore, { storage, timers, debounceMs: 500 });
  assert(session.report.status === 'restored', 'Restore: report says restored', session.report.status);
  assert(st().selectedBuildingId === saved.buildingId && st().location.latitude === saved.latitude && st().location.city === saved.city, 'Restore: building and location');
  assert(st().placedPanels.length === saved.count && geometry(st().placedPanels) === saved.geometry, 'Restore: placed panels, positions and sizes are identical after reload');
  assert(st().selectedPanelTypeId === saved.panelTypeId && st().panelOrientation === saved.orientation, 'Restore: panel type and orientation');
  assert(st().monthlyConsumptionKWh === saved.demand, 'Restore: demand', `${st().monthlyConsumptionKWh}`);
  assert(
    st().customElectricityTariff === saved.tariff && st().customCostPerKW === saved.costPerKW && st().customBaseCost === saved.baseCost &&
      st().customGridEmissionFactor === saved.emission && st().customExportCreditRatio === saved.exportRatio && st().currency === saved.currency,
    'Restore: tariff, costs, emission factor, export credit and currency'
  );
  assert(st().optimizationMode === saved.mode && st().maxPossiblePanels === saved.maxPossiblePanels, 'Restore: goal and roof capacity');
  assert(st().history.past.length === 0, 'Restore: undo history starts empty (undo cannot erase the restored layout)');

  // Estimates come back from the analysis, not from storage.
  await session.resumeAnalysis();
  assert(st().placedPanels.every((p) => typeof p.annualKWh === 'number'), 'Resume: restored panels get fresh estimates');
  assert(Math.abs(st().energyProfile.annualGenerationKWh - saved.annualKWh) < 0.5, 'Resume: annual generation matches the saved project', `${st().energyProfile.annualGenerationKWh} vs ${saved.annualKWh}`);
  assert(st().layoutStatus === saved.layoutStatus, 'Resume: a generated layout is not marked outdated by re-running its own analysis', st().layoutStatus);

  // ------------------------------------------------------------------------------------------
  // Hydration order. Fails if autosave is active before restore, or restore is overwritten.
  // ------------------------------------------------------------------------------------------
  session.stop();
  const savedText = storage.getItem(PROJECT_STORAGE_KEY);
  reload();
  const writesBefore = storage.writes;
  st().setMonthlyConsumption(500); // default-state activity before persistence starts
  st().setTimeOfDay(9);
  assert(storage.writes === writesBefore && storage.getItem(PROJECT_STORAGE_KEY) === savedText, 'Before hydration: nothing is written');
  session = startProjectPersistence(useSolarStore, { storage, timers, debounceMs: 500 });
  assert(st().monthlyConsumptionKWh === saved.demand && geometry(st().placedPanels) === saved.geometry, 'Hydration: saved data wins over default-state changes made before it');
  st().setTimeOfDay(15);
  st().setShowHeatmap(false);
  timers.runAll();
  assert(storage.writes === writesBefore && storage.getItem(PROJECT_STORAGE_KEY) === savedText, 'After hydration: view-only changes do not rewrite the project');

  // Debounce: several edits produce one write.
  st().setMonthlyConsumption(1500);
  st().setMonthlyConsumption(1600);
  st().setMonthlyConsumption(1700);
  assert(storage.writes === writesBefore && timers.pending.size === 1, 'Debounce: edits inside the window are not written yet, one save is pending');
  timers.runAll();
  assert(storage.writes === writesBefore + 1 && JSON.parse(storage.getItem(PROJECT_STORAGE_KEY) as string).demand.monthlyConsumptionKWh === 1700, 'Debounce: one write with the last value');
  st().setMonthlyConsumption(1800);
  session.flush();
  assert(JSON.parse(storage.getItem(PROJECT_STORAGE_KEY) as string).demand.monthlyConsumptionKWh === 1800 && timers.pending.size === 0, 'Flush: a pending save is written at once (page hide)');

  // Replacing a project with panels keeps the previous one as a backup.
  const beforeSwitch = storage.getItem(PROJECT_STORAGE_KEY);
  st().selectBuilding(INITIAL_BUILDINGS[0].id);
  session.flush();
  assert(readProjectBackups(storage).some((e) => e.raw === beforeSwitch && e.reason === 'building_changed'), 'Backup: switching building keeps the previous project with panels');
  session.stop();

  // ------------------------------------------------------------------------------------------
  // Validation. Fails if bad panels or bad files reach the store.
  // ------------------------------------------------------------------------------------------
  const good = JSON.parse(savedText as string);
  const badWattages: unknown[] = [0, -400, null, '400', 1e9];
  const withBad = { ...good, placedPanels: [...good.placedPanels, ...badWattages.map((w, i) => ({ ...good.placedPanels[0], id: `bad-${i}`, wattage: w }))] };
  const parsedBad = parseProjectDocument(JSON.stringify(withBad), ctx);
  assert(parsedBad.ok && parsedBad.project.placedPanels.length === good.placedPanels.length && parsedBad.droppedPanelCount === badWattages.length,
    'Validation: panels with wattage 0, negative, missing, text or absurd are rejected; valid ones kept');
  assert(parsedBad.ok && good.layout.status === 'generated' && parsedBad.project.layoutStatus === 'outdated',
    'Validation: a generated layout that lost panels is marked outdated (F11)', parsedBad.ok ? parsedBad.project.layoutStatus : '');
  const parsedEuro = parseProjectDocument(JSON.stringify({ ...good, financialParams: { ...good.financialParams, currency: 'EUR' } }), ctx);
  assert(parsedEuro.ok && parsedEuro.project.financial.currency === null && parsedEuro.warnings.some((w) => /currency/i.test(w)),
    'Validation: an unknown currency is ignored with a warning (F12)');
  const parsedGeom = parseProjectDocument(JSON.stringify({ ...good, placedPanels: [
    { ...good.placedPanels[0], id: 'far', localX: 9999 },
    { ...good.placedPanels[0], id: 'flat', width: 0 },
    { ...good.placedPanels[0], id: 'tilt', tiltDegrees: 120 },
    { ...good.placedPanels[0], id: 'orient', orientation: 'diagonal' },
    { ...good.placedPanels[0] },
    { ...good.placedPanels[0] },
  ] }), ctx);
  assert(parsedGeom.ok && parsedGeom.project.placedPanels.length === 1 && parsedGeom.droppedPanelCount === 5,
    'Validation: off-roof, zero-size, impossible tilt, unknown orientation and duplicate ids are rejected');

  reload();
  assert(st().importProjectState(JSON.stringify(withBad)) === true && st().placedPanels.length === good.placedPanels.length && st().placedPanels.every((p) => p.wattage > 0 && p.wattage < 2000),
    'Import: a file with bad wattages restores only its valid panels');
  const capacity = st().energyProfile.installedCapacityKW;
  assert(capacity > 0, 'Import: installed capacity counts only valid panels', `${capacity}`);

  const corrupt = ['{not json', 'null', '[]', '42', JSON.stringify({ schemaVersion: 2 }), JSON.stringify({ ...good, buildingId: 'no-such-building' }), JSON.stringify({ ...good, location: { ...good.location, latitude: 200 } })];
  for (const text of corrupt) {
    const r = parseProjectDocument(text, ctx);
    assert(!r.ok, `Corrupt: rejected ${text.slice(0, 32)}`, r.ok ? 'accepted' : r.reason);
  }
  reload();
  const before = st().selectedBuildingId;
  assert(st().importProjectState(JSON.stringify({ ...good, buildingId: 'no-such-building' })) === false && st().selectedBuildingId === before && st().placedPanels.length === 0,
    'Import: a rejected file changes nothing (no partial apply)');

  const future = JSON.stringify({ ...good, schemaVersion: 99 });
  const parsedFuture = parseProjectDocument(future, ctx);
  assert(!parsedFuture.ok && parsedFuture.reason === 'unsupported_version', 'Version: a newer schema is refused as unsupported');

  // Corrupt and unsupported stored data is kept and never silently replaced by defaults.
  for (const [label, text, notice] of [
    ['corrupt', '{"schemaVersion":2,"placedPanels":[{"id":', 'rejected'],
    ['unsupported', future, 'unsupported'],
    ['invalid', JSON.stringify({ ...good, buildingId: 'no-such-building' }), 'rejected'],
  ] as const) {
    const s = new MemoryStorage();
    const earlierBackup = JSON.stringify([{ raw: JSON.stringify(good), reason: 'building_changed', keptAt: '2026-12-15T00:00:00Z' }]);
    s.setItem(PROJECT_STORAGE_KEY, text);
    s.setItem(PROJECT_BACKUP_STORAGE_KEY, earlierBackup);
    reload();
    const sess = startProjectPersistence(useSolarStore, { storage: s, timers, debounceMs: 500 });
    assert(sess.report.status === 'rejected' && st().placedPanels.length === 0, `Stored ${label}: rejected, app starts from defaults`);
    assert(sess.restoreNotice() === notice, `L1: ${label} save shows a matching restore notice`);
    assert(readRejectedProjects(s).some((entry) => entry.raw === text) &&
      s.getItem(PROJECT_BACKUP_STORAGE_KEY) === earlierBackup, `Stored ${label}: original and earlier backup are preserved`);
    st().setTimeOfDay(11);
    timers.runAll();
    assert(s.getItem(PROJECT_STORAGE_KEY) === text, `Stored ${label}: not overwritten until the user changes the project`);
    st().setMonthlyConsumption(999);
    timers.runAll();
    assert(JSON.parse(s.getItem(PROJECT_STORAGE_KEY) as string).schemaVersion === 2, `Stored ${label}: replaced only after a real change, with the original still in the rejected key`);
    sess.stop();
  }

  {
    reload();
    const s = new MemoryStorage();
    s.setItem(PROJECT_STORAGE_KEY, '{broken');
    const backup = JSON.stringify(good);
    s.setItem(PROJECT_BACKUP_STORAGE_KEY, JSON.stringify([{ raw: backup, reason: 'building_changed', keptAt: '2026-12-15T00:00:00Z' }]));
    const sess = startProjectPersistence(useSolarStore, { storage: s, timers });
    const notices: unknown[] = [];
    const unsubscribe = sess.subscribeSaveStatus(() => notices.push(sess.restoreNotice()));
    sess.dismissRestoreNotice();
    assert(sess.restoreNotice() === null && notices.length === 1 && notices[0] === null &&
      s.getItem(PROJECT_STORAGE_KEY) === '{broken', 'L1: dismissal changes only the notice and notifies the mounted view');
    assert(!sess.restoreNow() && sess.restoreNotice() === null && notices.length === 1,
      'L1: retrying the same rejected save does not repeat the dismissed notice');
    s.setItem(PROJECT_STORAGE_KEY, future);
    assert(!sess.restoreNow() && sess.restoreNotice() === 'unsupported' && notices.at(-1) === 'unsupported',
      'L1: a different restore failure replaces the dismissed notice');
    assert(sess.restoreLatestBackup() === 'restored' && sess.restoreNotice() === null &&
      notices.at(-1) === null &&
      s.getItem(PROJECT_STORAGE_KEY) === backup && st().placedPanels.length === good.placedPanels.length &&
      readRejectedProjects(s).some((entry) => entry.raw === '{broken'),
      'L1: explicit backup recovery restores the valid project and retains the rejected original');
    unsubscribe();
    sess.stop();
  }

  {
    reload();
    const sess = startProjectPersistence(useSolarStore, { storage: null, timers });
    assert(sess.restoreNotice() === 'storageUnavailable', 'L1: unavailable storage is distinct from an empty workspace');
    sess.stop();
  }

  {
    class UnreadableArchive extends MemoryStorage {
      getItem(key: string) {
        if (key === PROJECT_REJECTED_STORAGE_KEY) throw new Error('Rejected archive read blocked');
        return super.getItem(key);
      }
    }
    const s = new UnreadableArchive();
    const earlierArchive = JSON.stringify([{ raw: '{previous broken', reason: 'malformed', keptAt: '2026-12-15T00:00:00Z' }]);
    s.setItem(PROJECT_REJECTED_STORAGE_KEY, earlierArchive);
    s.setItem(PROJECT_STORAGE_KEY, '{new broken');
    reload();
    const sess = startProjectPersistence(useSolarStore, { storage: s, timers });
    assert(sess.restoreNotice() === 'rejected' && s.data.get(PROJECT_REJECTED_STORAGE_KEY) === earlierArchive &&
      s.getItem(PROJECT_STORAGE_KEY) === '{new broken',
      'L1: failure to read the rejected archive preserves its contents and the newly rejected key');
    sess.stop();
  }

  {
    class UnreadableStorage extends MemoryStorage {
      blocked = true;
      getItem(key: string) {
        if (this.blocked && key === PROJECT_STORAGE_KEY) throw new Error('Saved project read blocked');
        return super.getItem(key);
      }
    }
    reload();
    const s = new UnreadableStorage();
    const saved = JSON.stringify(good);
    s.setItem(PROJECT_STORAGE_KEY, saved);
    const sess = startProjectPersistence(useSolarStore, { storage: s, timers });
    assert(sess.report.status === 'unavailable' && sess.restoreNotice() === 'storageUnavailable',
      'L1: a storage read error shows an unavailable notice');
    s.blocked = false;
    st().setMonthlyConsumption(3210);
    timers.runAll();
    assert(s.getItem(PROJECT_STORAGE_KEY) === saved, 'L1: recovering storage cannot autosave the fresh workspace over an unread save');
    assert(sess.restoreNow() && sess.restoreNotice() === null && st().placedPanels.length === good.placedPanels.length,
      'L1: reading the recovered storage clears the notice and restores the project');
    sess.stop();
  }

  // Panels dropped during restore: the full original is kept before anything is saved.
  {
    const s = new MemoryStorage();
    s.setItem(PROJECT_STORAGE_KEY, JSON.stringify(withBad));
    reload();
    const sess = startProjectPersistence(useSolarStore, { storage: s, timers, debounceMs: 500 });
    assert(sess.report.status === 'restored_with_warnings' && sess.report.droppedPanelCount === badWattages.length, 'Partial: restored with warnings and a dropped-panel count');
    assert(sess.restoreNotice() === 'partial', 'L1: dropped panels show a partial restore notice');
    assert(s.getItem(PROJECT_REJECTED_STORAGE_KEY)?.includes('bad-0') === true, 'Partial: the original file is preserved before autosave can replace it');
    sess.stop();
  }

  // ------------------------------------------------------------------------------------------
  // Migration from the unversioned v1 export. Fails if old saves are lost or misread.
  // ------------------------------------------------------------------------------------------
  const v1 = {
    name: 'Old plan',
    buildingId: good.buildingId,
    location: good.location,
    panelConfig: { panelId: good.panelConfig.panelId, wattage: 450, tiltDegrees: 10, orientation: 'landscape' },
    placedPanels: good.placedPanels.map((p: PlacedPanel) => ({ ...p, annualKWh: 99999 })),
    financialParams: { currency: 'BDT', tariffPerKWh: 0.15, exportCreditRatio: 0.5 },
  };
  const parsedV1 = parseProjectDocument(JSON.stringify(v1), ctx);
  assert(parsedV1.ok && parsedV1.migratedFrom === 1, 'Migration: an unversioned v1 file is read as version 1');
  assert(parsedV1.ok && parsedV1.project.financial.tariffPerKWh === 0.15 && parsedV1.project.financial.exportCreditRatio === 0.5,
    'Migration: v1 tariff 0.15 and export 0.5 are kept exactly as written, not guessed to be defaults (F7)');
  assert(parsedV1.ok && parsedV1.unconfirmedFields.includes('tariffPerKWh') && parsedV1.unconfirmedFields.includes('exportCreditRatio'),
    'Migration: v1 values that may be the old placeholders are reported as unconfirmed (F7)');
  const parsedV1Custom = parseProjectDocument(JSON.stringify({ ...v1, financialParams: { currency: 'BDT', tariffPerKWh: 9.5, exportCreditRatio: 0.3 } }), ctx);
  assert(parsedV1Custom.ok && parsedV1Custom.unconfirmedFields.length === 0 && parsedV1Custom.project.financial.tariffPerKWh === 9.5,
    'Migration: v1 values that cannot be the old placeholders are not flagged');
  assert(parsedV1.ok && parsedV1.project.layoutStatus === 'not_generated' && parsedV1.project.monthlyConsumptionKWh === null,
    'Migration: v1 has no layout status or demand; neither is invented');
  {
    const s = new MemoryStorage();
    s.setItem(LEGACY_PROJECT_STORAGE_KEY, JSON.stringify(v1));
    reload();
    const sess = startProjectPersistence(useSolarStore, { storage: s, timers, debounceMs: 500 });
    assert(sess.report.migratedFrom === 1 && sess.report.status !== 'rejected' && st().placedPanels.length === good.placedPanels.length,
      'Migration: a v1 project under the old key is restored');
    assert(sess.report.unconfirmedFields.includes('tariffPerKWh') && st().customElectricityTariff === 0.15,
      'Migration: the restore report lists the unconfirmed v1 tariff, and the store holds the value as written');
    assert(st().placedPanels.every((p) => p.annualKWh !== 99999), 'Migration: stored v1 estimates are ignored');
    assert(s.getItem(LEGACY_PROJECT_STORAGE_KEY) === JSON.stringify(v1), 'Migration: the old key is left untouched');
    sess.stop();
  }

  // ------------------------------------------------------------------------------------------
  // E3: estimates written by an older yield model (PR 0.82, version 1) are never restored, and the
  // resume recomputes them with the current model. Fails if restore keeps stored kWh or resume
  // skips panels whose yieldModelVersion is not current.
  // ------------------------------------------------------------------------------------------
  {
    const stale = JSON.parse(savedText as string);
    stale.placedPanels = stale.placedPanels.map((p: PlacedPanel) => ({
      ...p, annualKWh: 99999, monthlyKWh: new Array(12).fill(8333), unshadedAnnualKWh: 99999, yieldBasis: 'clear_sky_unadjusted', yieldModelVersion: 1,
    }));
    const s = new MemoryStorage();
    s.setItem(PROJECT_STORAGE_KEY, JSON.stringify(stale));
    reload();
    const sess = startProjectPersistence(useSolarStore, { storage: s, timers, debounceMs: 500 });
    assert(
      st().placedPanels.length === stale.placedPanels.length &&
        st().placedPanels.every((p) => p.annualKWh === undefined && p.monthlyKWh === undefined && p.unshadedAnnualKWh === undefined && p.yieldBasis === undefined && p.yieldModelVersion === undefined),
      'E3: restore drops annualKWh, monthlyKWh, unshadedAnnualKWh, yieldBasis of a version-1 save'
    );
    await sess.resumeAnalysis();
    assert(
      st().placedPanels.every((p) => typeof p.annualKWh === 'number' && p.annualKWh !== 99999 && p.yieldModelVersion === YIELD_MODEL_VERSION),
      `E3: resume recomputes them with yield model version ${YIELD_MODEL_VERSION}`
    );
    sess.stop();
  }

  // ------------------------------------------------------------------------------------------
  // A building that moved or turned since the save: panels are kept, the layout is no longer current.
  // ------------------------------------------------------------------------------------------
  {
    const read = (change: (doc: any) => void) => {
      const doc = JSON.parse(savedText as string);
      doc.layout.status = 'generated';
      doc.placedPanels = [{ ...doc.placedPanels[0], localX: 0, localZ: 0 }];
      change(doc);
      const r = parseProjectDocument(JSON.stringify(doc), { buildings: st().buildings, panelTypes: PANEL_TYPES });
      return r.ok ? r.project : null;
    };
    const onHouse = (site?: string) => (doc: any) => { doc.buildingId = 'house-7'; if (site) doc.layout.site = site; else delete doc.layout.site; };
    const current = buildProjectDocument(st(), new Date(), 'house-7').layout as { site?: string };
    assert(typeof current.site === 'string' && read(onHouse(current.site))?.layoutStatus === 'generated', 'Moved building: a plan saved where the house stands now stays current');
    const before = read(onHouse());
    assert(before?.layoutStatus === 'outdated' && before.placedPanels.length === 1, 'Moved building: a house plan from before the sites were recorded keeps its panels and is outdated');
    assert(read(onHouse('0,0,0,1,1,0'))?.layoutStatus === 'outdated', 'Moved building: a plan saved on another site is outdated');
    const byHand = read((doc) => { onHouse()(doc); doc.layout.status = 'not_generated'; });
    assert(byHand?.layoutStatus === 'outdated', 'Moved building: hand-placed panels are marked too');
    assert(read((doc) => { onHouse()(doc); doc.layout.status = 'not_generated'; doc.placedPanels = []; })?.layoutStatus === 'not_generated', 'Moved building: an empty roof has nothing to mark');
    assert(read((doc) => { delete doc.layout.site; })?.layoutStatus === 'generated', 'Moved building: the eight never moved, so their older plans stay current');
  }

  // ------------------------------------------------------------------------------------------
  // Review cycle 1 regressions. Each names the finding it guards.
  // ------------------------------------------------------------------------------------------
  const restoredSession = (s: MemoryStorage = new MemoryStorage(), extra: Parameters<typeof startProjectPersistence>[1] = {}) => {
    if (s.getItem(PROJECT_STORAGE_KEY) === null) s.setItem(PROJECT_STORAGE_KEY, savedText as string);
    reload();
    const sess = startProjectPersistence(useSolarStore, { storage: s, timers, debounceMs: 500, ...extra });
    return { s, sess };
  };
  const mainDoc = (s: MemoryStorage) => JSON.parse(s.getItem(PROJECT_STORAGE_KEY) as string);

  // F1: Reset view deselects the building; that is view state and must not save an unrestorable project.
  {
    const { s, sess } = restoredSession();
    st().resetToDefaultView();
    timers.runAll();
    sess.flush();
    assert(mainDoc(s).buildingId === saved.buildingId && mainDoc(s).placedPanels.length === saved.count, 'F1 Reset view: the saved project keeps its building and panels');
    sess.stop();
    const again = restoredSession(s);
    assert(again.sess.report.status === 'restored' && st().placedPanels.length === saved.count, 'F1 Reset view: the project is restored after a reload');
    again.sess.stop();
  }

  // F2: the demo replaces the project on the same building; the user's project must stay recoverable.
  {
    const { s, sess } = restoredSession();
    const before = s.getItem(PROJECT_STORAGE_KEY);
    useSolarStore.setState({ isDemoPlaying: true });
    st().setSelectedPanelType(PANEL_TYPES[0].id);
    st().setOptimizationMode('need');
    timers.runAll();
    assert(s.getItem(PROJECT_STORAGE_KEY) === before, 'F2 Demo: nothing is saved while the demo plays');
    useSolarStore.setState({ isDemoPlaying: false });
    timers.runAll();
    // S1: the finished demo plan is shown but never written over the saved project.
    assert(s.getItem(PROJECT_STORAGE_KEY) === before, 'F2 Demo: the finished demo plan is not written over the saved project');
    st().setMonthlyConsumption(2345); // the user keeps working on the demo plan
    timers.runAll();
    assert(mainDoc(s).optimizationMode === 'need' && mainDoc(s).demand.monthlyConsumptionKWh === 2345, 'F2 Demo: an edit after the demo is saved');
    assert(readProjectBackups(s).some((e) => e.raw === before && e.reason === 'before_demo'), 'F2 Demo: the project saved before the demo is kept as a backup');
    sess.stop();
  }

  // F3: when the safety copy cannot be written, the saved project is not overwritten.
  {
    const text = savedText as string;
    const s = new QuotaStorage(text.length * 1.5 + 400);
    s.setItem(PROJECT_STORAGE_KEY, text);
    const { sess } = restoredSession(s);
    st().selectBuilding(INITIAL_BUILDINGS[0].id); // would replace a project with panels: needs a backup
    timers.runAll();
    assert(s.getItem(PROJECT_STORAGE_KEY) === text && readProjectBackups(s).length === 0, 'F3 Quota: a failed backup leaves the saved project untouched');
    assert(sess.saveIssue() === 'backup_failed', 'F3 Quota: the session reports that saving is blocked', String(sess.saveIssue()));
    sess.stop();

    const partial = JSON.stringify(withBad);
    const q = new QuotaStorage(partial.length + 200);
    q.setItem(PROJECT_STORAGE_KEY, partial);
    reload();
    const sp = startProjectPersistence(useSolarStore, { storage: q, timers, debounceMs: 500 });
    st().setMonthlyConsumption(2468);
    timers.runAll();
    assert(q.getItem(PROJECT_STORAGE_KEY) === partial, 'F3 Quota: a partly invalid original is not overwritten when its copy could not be kept');
    sp.stop();
  }

  // F4: an edit made while the restore analysis runs keeps the layout outdated.
  {
    const { sess } = restoredSession();
    useSolarStore.setState({ annualAnalysisOutputs: {} });
    const fake = new FakeWorker();
    __setAnalysisWorkerForTests(fake as unknown as Worker);
    const running = sess.resumeAnalysis();
    st().setMonthlyConsumption(st().monthlyConsumptionKWh * 3);
    const start = fake.posted.find((m) => m.type === 'START');
    if (start) fake.complete(start);
    await running;
    __setAnalysisWorkerForTests(null);
    assert(start !== undefined && st().layoutStatus === 'outdated', 'F4 Resume: a layout the user changed during the analysis stays outdated', st().layoutStatus);
    sess.stop();
  }

  // F5: more than one replacement keeps earlier projects recoverable.
  {
    const { s, sess } = restoredSession();
    const first = s.getItem(PROJECT_STORAGE_KEY);
    st().selectBuilding(INITIAL_BUILDINGS[0].id);
    await st().runAnalysisForSelectedBuilding();
    await st().generateSolarLayout();
    timers.runAll();
    const second = s.getItem(PROJECT_STORAGE_KEY);
    st().selectBuilding(INITIAL_BUILDINGS[1].id);
    timers.runAll();
    const raws = readProjectBackups(s).map((e) => e.raw);
    assert(panelsIn(second) > 0 && raws.includes(first as string) && raws.includes(second as string), 'F5 Backups: two building switches keep both earlier projects');
    sess.stop();
  }

  // F6: another tab's save is kept, not silently overwritten.
  {
    const { s, sess } = restoredSession();
    const otherTab = JSON.stringify({ ...good, demand: { monthlyConsumptionKWh: 4444 } });
    s.setItem(PROJECT_STORAGE_KEY, otherTab);
    st().setMonthlyConsumption(777);
    timers.runAll();
    assert(mainDoc(s).demand.monthlyConsumptionKWh === 777, 'F6 Two tabs: this tab still saves its own change');
    assert(readProjectBackups(s).some((e) => e.raw === otherTab && e.reason === 'changed_in_another_tab'), 'F6 Two tabs: the other tab\'s project is kept as a backup');
    sess.stop();
  }

  // F8: every distinct unrestorable project is kept, and the same one is not stored twice.
  {
    const s = new MemoryStorage();
    const newer = JSON.stringify({ ...good, schemaVersion: 99 });
    s.setItem(PROJECT_STORAGE_KEY, newer);
    reload();
    let sess = startProjectPersistence(useSolarStore, { storage: s, timers, debounceMs: 500 });
    st().setMonthlyConsumption(1001);
    timers.runAll();
    sess.stop();
    const broken = '{"schemaVersion":2,"broken":';
    s.setItem(PROJECT_STORAGE_KEY, broken);
    for (let i = 0; i < 2; i++) {
      reload();
      sess = startProjectPersistence(useSolarStore, { storage: s, timers, debounceMs: 500 });
      sess.stop();
    }
    const kept = readRejectedProjects(s).map((e) => e.raw);
    assert(kept.includes(newer) && kept.includes(broken) && kept.length === 2, 'F8 Rejected: two different unrestorable projects are both kept, once each', `${kept.length}`);
  }

  // F9: a share link for the restored building does not reset it; other cases behave as before.
  {
    const restored = { status: 'restored' as const };
    assert(!shouldApplyUrlBuilding('bldg-2', 'bldg-2', restored), 'F9 URL: the restored building is not re-selected (keeps demand and panels)');
    assert(shouldApplyUrlBuilding('bldg-3', 'bldg-2', restored), 'F9 URL: a link to another building still opens it');
    assert(shouldApplyUrlBuilding('bldg-2', 'bldg-2', { status: 'empty' }), 'F9 URL: without a restored project the link behaves as before');
  }

  // F10: restoring on the landing page starts no weather download.
  {
    const s = new MemoryStorage();
    s.setItem(PROJECT_STORAGE_KEY, savedText as string);
    reload();
    let loads = 0;
    const realLoad = st().loadSolarResource;
    useSolarStore.setState({ loadSolarResource: async () => { loads++; } });
    const sess = startProjectPersistence(useSolarStore, { storage: s, timers, debounceMs: 500 });
    assert(st().placedPanels.length === saved.count && loads === 0, 'F10 Restore: applying the saved project downloads no weather data', `${loads} loads`);
    sess.stop();
    useSolarStore.setState({ loadSolarResource: realLoad });
  }

  // F5 (links): opening a share link over a restored project keeps the restored project first.
  {
    const { s, sess } = restoredSession();
    const before = s.getItem(PROJECT_STORAGE_KEY);
    sess.protectCurrent('opened_link');
    st().setCityPreset('lon');
    timers.runAll();
    assert(mainDoc(s).location.city !== saved.city && readProjectBackups(s).some((e) => e.raw === before && e.reason === 'opened_link'),
      'F5 Link: a link that changes the restored project keeps the restored one as a backup');
    sess.stop();
  }

  // F13: a hidden tab saves at once; no beforeunload handler.
  {
    const listeners = new Map<string, () => void>();
    let hidden = false;
    const page = {
      addEventListener: (type: string, fn: () => void) => listeners.set(type, fn),
      removeEventListener: (type: string) => listeners.delete(type),
      isHidden: () => hidden,
    };
    const { s, sess } = restoredSession(new MemoryStorage(), { page });
    st().setMonthlyConsumption(2222);
    hidden = true;
    listeners.get('visibilitychange')?.();
    assert(mainDoc(s).demand.monthlyConsumptionKWh === 2222, 'F13 Page: a pending save is written as soon as the tab is hidden');
    assert(listeners.has('pagehide') && !listeners.has('beforeunload'), 'F13 Page: saves on pagehide, no beforeunload handler');
    sess.stop();
    assert(listeners.size === 0, 'F13 Page: listeners are removed when the session stops');
  }

  // F14: the store's own save and restore go through the session (backups, bookkeeping).
  {
    const s = new MemoryStorage();
    s.setItem(PROJECT_STORAGE_KEY, savedText as string);
    reload();
    initProjectPersistence(useSolarStore, { storage: s, timers, debounceMs: 500 });
    st().setMonthlyConsumption(3131);
    st().saveActiveProjectToStorage();
    assert(mainDoc(s).demand.monthlyConsumptionKWh === 3131 && timers.pending.size === 0, 'F14 Store save: writes now through the session');
    const writes = s.writes;
    timers.runAll();
    assert(s.writes === writes, 'F14 Store save: the session does not write the same project again');
    st().setMonthlyConsumption(100);
    assert(st().restoreActiveProjectFromStorage() === true && st().monthlyConsumptionKWh === 3131, 'F14 Store restore: reads the saved project through the session');
    stopProjectPersistence();
  }

  // ------------------------------------------------------------------------------------------
  // Review cycle 2 regressions (N1–N9).
  // ------------------------------------------------------------------------------------------
  // N1: two tabs saving in turn must not push out an earlier project's backup.
  {
    const { s, sess } = restoredSession();
    const first = s.getItem(PROJECT_STORAGE_KEY) as string;
    st().selectBuilding(INITIAL_BUILDINGS[0].id);
    timers.runAll();
    for (let i = 0; i < PROJECT_BACKUP_LIMIT + 2; i++) {
      s.setItem(PROJECT_STORAGE_KEY, JSON.stringify({ ...good, demand: { monthlyConsumptionKWh: 5000 + i } }));
      st().setMonthlyConsumption(600 + i);
      timers.runAll();
    }
    const list = readProjectBackups(s);
    assert(list.some((e) => e.raw === first && e.reason === 'building_changed'), 'N1 Two tabs: alternating saves keep the earlier building_changed backup');
    assert(list.filter((e) => e.reason === 'changed_in_another_tab').length === 1 && list[0].raw.includes(`${5000 + PROJECT_BACKUP_LIMIT + 1}`),
      'N1 Two tabs: only the other tab\'s latest project is kept');
    sess.stop();
  }

  // N2 + N3: backups give way to the main save when storage is full, and the trim is reported.
  {
    reload();
    const small = new MemoryStorage();
    const smallSess = startProjectPersistence(useSolarStore, { storage: small, timers, debounceMs: 500 });
    st().selectBuilding(INITIAL_BUILDINGS[1].id);
    await st().runAnalysisForSelectedBuilding();
    await st().generateSolarLayout();
    const keep = st().placedPanels.slice(0, 3);
    st().setPlacedPanelsWithHistory(keep);
    timers.runAll();
    smallSess.stop();
    const smallText = small.getItem(PROJECT_STORAGE_KEY) as string;
    const olderBackup = JSON.stringify([{ reason: 'building_changed', keptAt: '2026-01-01T00:00:00.000Z', raw: savedText }]);
    // Room for the small project plus its backup next to the older one, but not for the bigger new save.
    const withSmall = JSON.stringify([{ reason: 'building_changed', keptAt: new Date().toISOString(), raw: smallText }, ...JSON.parse(olderBackup)]);
    const keys = PROJECT_STORAGE_KEY.length + 'roofray_active_project_backup'.length;
    const q = new QuotaStorage(keys + smallText.length + withSmall.length + 200);
    q.setItem(PROJECT_STORAGE_KEY, smallText);
    q.setItem('roofray_active_project_backup', olderBackup);
    reload();
    const sess = startProjectPersistence(useSolarStore, { storage: q, timers, debounceMs: 500 });
    st().selectBuilding(building.id);
    await st().runAnalysisForSelectedBuilding();
    await st().generateSolarLayout();
    timers.runAll();
    assert(mainDoc(q).buildingId === building.id && mainDoc(q).placedPanels.length === st().placedPanels.length,
      'N2 Quota: the new project is saved after older backups make room', String(sess.saveIssue()));
    assert(readProjectBackups(q).some((e) => e.raw === smallText), 'N2 Quota: the project it replaced is still kept');
    assert(sess.saveIssue() === 'backups_trimmed', 'N3 Quota: dropping older backups to make room is reported', String(sess.saveIssue()));
    sess.stop();
  }

  // N4: the restore's own analysis may already be running (heatmap request); the layout stays generated.
  {
    const { s, sess } = restoredSession();
    useSolarStore.setState({ annualAnalysisOutputs: {}, annualAnalysisResult: null });
    const fake = new FakeWorker();
    __setAnalysisWorkerForTests(fake as unknown as Worker);
    st().setHeatmapMode('annual');
    const running = sess.resumeAnalysis();
    await new Promise((r) => setTimeout(r, 0)); // the resume has returned from its own analysis call
    const start = fake.posted.find((m) => m.type === 'START');
    if (start) fake.complete(start);
    await running;
    __setAnalysisWorkerForTests(null);
    timers.runAll();
    assert(start !== undefined && st().layoutStatus === 'generated' && mainDoc(s).layout.status === 'generated',
      'N4 Resume: an analysis already running for the restore does not mark the untouched layout outdated', st().layoutStatus);
    sess.stop();
  }

  // N5: edits made after Reset view are saved on the project's building.
  {
    const { s, sess } = restoredSession();
    st().resetToDefaultView();
    st().setCustomFinancials({ tariff: 55 });
    timers.runAll();
    assert(mainDoc(s).financialParams.tariffPerKWh === 55 && mainDoc(s).buildingId === saved.buildingId && mainDoc(s).placedPanels.length === saved.count,
      'N5 Reset view: a later edit is saved, still on the project\'s building');
    sess.stop();
  }

  // N6: a protected change that changes nothing does not label a later backup.
  {
    const { s, sess } = restoredSession();
    sess.protectCurrent('opened_link');
    st().setCityPreset('dhaka'); // the city the project is already in
    sess.endProtectedChange();
    st().setMonthlyConsumption(2020);
    timers.runAll();
    assert(mainDoc(s).demand.monthlyConsumptionKWh === 2020 && !readProjectBackups(s).some((e) => e.reason === 'opened_link'),
      'N6 Link: a link that changed nothing leaves no backup behind');
    sess.stop();
  }

  // N7: an edit made just before the demo starts is kept in the pre-demo backup.
  {
    const s = new MemoryStorage();
    s.setItem(PROJECT_STORAGE_KEY, savedText as string);
    reload();
    initProjectPersistence(useSolarStore, { storage: s, timers, debounceMs: 500 });
    st().setMonthlyConsumption(1357);
    // Hold the demo's scheduled steps so they never run in this test.
    const realSetTimeout = globalThis.setTimeout;
    (globalThis as { setTimeout: unknown }).setTimeout = () => 0;
    try {
      st().startDemoTour();
    } finally {
      (globalThis as { setTimeout: unknown }).setTimeout = realSetTimeout;
    }
    st().setOptimizationMode('need');
    st().stopDemoTour();
    timers.runAll();
    assert(mainDoc(s).demand.monthlyConsumptionKWh === 1357, 'N7 Demo: the user\'s last edit is saved before the demo starts');
    st().setMonthlyConsumption(2468); // S1: only an edit after the demo replaces the saved project
    timers.runAll();
    assert(readProjectBackups(s).some((e) => e.reason === 'before_demo' && JSON.parse(e.raw).demand.monthlyConsumptionKWh === 1357),
      'N7 Demo: the backup taken before the demo includes the user\'s last edit');
    stopProjectPersistence();
  }

  // N8: restoreNow with nothing to restore keeps unsaved edits pending.
  {
    reload();
    const s = new MemoryStorage();
    const sess = startProjectPersistence(useSolarStore, { storage: s, timers, debounceMs: 500 });
    st().setMonthlyConsumption(4321);
    assert(sess.restoreNow() === false && sess.report.status === 'empty', 'N8 Restore now: nothing to restore returns false');
    timers.runAll();
    assert(s.getItem(PROJECT_STORAGE_KEY) !== null && mainDoc(s).demand.monthlyConsumptionKWh === 4321, 'N8 Restore now: the unsaved edit is still saved');
    sess.stop();
  }

  // N9: when the new key cannot be restored, a valid old-format save is used instead.
  {
    const s = new MemoryStorage();
    s.setItem(PROJECT_STORAGE_KEY, '{"schemaVersion":2,"broken":');
    s.setItem(LEGACY_PROJECT_STORAGE_KEY, JSON.stringify(v1));
    reload();
    const sess = startProjectPersistence(useSolarStore, { storage: s, timers, debounceMs: 500 });
    assert(sess.report.source === LEGACY_PROJECT_STORAGE_KEY && st().placedPanels.length === good.placedPanels.length,
      'N9 Fallback: an unreadable save falls back to the old-format save', String(sess.report.status));
    assert(sess.restoreNotice() === 'olderSave', 'L1: the fallback notice identifies the older save that opened');
    assert(readRejectedProjects(s).some((e) => e.raw === '{"schemaVersion":2,"broken":'), 'N9 Fallback: the unreadable save is still kept');
    sess.stop();
  }

  {
    const s = new MemoryStorage();
    s.setItem(PROJECT_STORAGE_KEY, '{broken');
    s.setItem(LEGACY_PROJECT_STORAGE_KEY, JSON.stringify(withBad));
    reload();
    const sess = startProjectPersistence(useSolarStore, { storage: s, timers });
    assert(sess.report.source === LEGACY_PROJECT_STORAGE_KEY && sess.report.droppedPanelCount > 0 &&
      sess.restoreNotice() === 'olderPartial',
      'L1: a partial fallback identifies both the older save and the panels that could not be restored');
    sess.stop();
  }

  // ------------------------------------------------------------------------------------------
  // Review cycle 3 regressions (R1, R2, R4).
  // ------------------------------------------------------------------------------------------
  // R1: after switching building and then Reset view, the save names the building the panels are on.
  {
    const { s, sess } = restoredSession();
    st().selectBuilding(INITIAL_BUILDINGS[0].id);
    st().resetToDefaultView();
    timers.runAll();
    assert(mainDoc(s).buildingId === INITIAL_BUILDINGS[0].id, 'R1 Reset view: the save is on the building the user switched to', mainDoc(s).buildingId);
    sess.stop();
  }

  // R2: a save that still fails after making room leaves every backup in place.
  {
    const q = new QuotaStorage(Number.MAX_SAFE_INTEGER);
    q.setItem('roofray_active_project_backup', JSON.stringify([{ reason: 'building_changed', keptAt: '2026-01-01T00:00:00.000Z', raw: '{"a":1}' }]));
    const { sess } = restoredSession(q);
    const backupsBefore = q.getItem('roofray_active_project_backup');
    let used = 0;
    for (const [k, v] of q.data) used += k.length + v.length;
    q.limit = used + 50;
    const extra = st().placedPanels.slice(0, 3).map((p, i) => ({ ...p, id: `extra-${i}` }));
    st().setPlacedPanelsWithHistory([...st().placedPanels, ...extra]);
    timers.runAll();
    assert(sess.saveIssue() === 'write_failed' && q.getItem('roofray_active_project_backup') === backupsBefore,
      'R2 Quota: when the save fails anyway, no backup was given up for it', String(sess.saveIssue()));
    sess.stop();
  }

  // R4: an export made after Reset view can be imported again.
  {
    const s = new MemoryStorage();
    s.setItem(PROJECT_STORAGE_KEY, savedText as string);
    reload();
    initProjectPersistence(useSolarStore, { storage: s, timers, debounceMs: 500 });
    st().resetToDefaultView();
    const exportedAfterReset = st().exportProjectState();
    assert(JSON.parse(exportedAfterReset).buildingId === saved.buildingId && st().importProjectState(exportedAfterReset) === true,
      'R4 Export: a project exported after Reset view keeps its building and imports');
    stopProjectPersistence();
  }

  // Project data stays separate from UI preferences.
  assert(
    ['showHeatmap', 'heatmapMode', 'dateTime', 'cameraPositionTarget', 'language', 'theme', 'uiMode'].every((k) => !(k in good)),
    'Separation: the project document holds no view or UI preference fields'
  );

  // L2: a placed panel rotates in place and persists separately from the next-panel setting.
  {
    reload();
    const roof = INITIAL_BUILDINGS[0];
    st().selectBuilding(roof.id);
    await st().runAnalysisForSelectedBuilding();
    const storage = new MemoryStorage();
    const session = startProjectPersistence(useSolarStore, { storage, timers });
    const model = PANEL_TYPES[0];
    const panelAt = (id: string, localX: number, localZ: number): PlacedPanel => ({
      id, localX, localZ, width: model.width, length: model.length, gridCol: 0, gridRow: 0,
      wattage: model.wattage, tiltDegrees: 10, orientation: 'portrait', exposureScore: 0,
    });
    assert(st().addPlacedPanel(panelAt('rotate', 4, 6.4)) && st().addPlacedPanel(panelAt('near-edge', 6.1, -4.8)),
      'L2 setup: panels fit before rotation');
    st().setPanelOrientation('portrait');
    const original = st().placedPanels;
    const rotation = () => st().rotatePanel();
    st().setSelectedPanelIds(['rotate']);
    rotation();
    const [rotated, neighbor] = st().placedPanels;
    assert(rotated.orientation === 'landscape' && rotated.width === original[0].length && rotated.length === original[0].width,
      'L2: the selected panel rotates by swapping its footprint dimensions');
    assert(rotated.localX === original[0].localX && rotated.localZ === original[0].localZ &&
      rotated.id === original[0].id && rotated.tiltDegrees === original[0].tiltDegrees &&
      neighbor === original[1] && st().placedPanels.length === original.length,
      'L2: rotation preserves the panel center, tilt, ID, and unrelated panel');
    assert(st().panelOrientation === 'portrait' && st().selectedPanelIds[0] === 'rotate',
      'L2: rotation preserves next-placement orientation and selection');
    const yieldContext = st().getPanelYieldContext()!;
    const footprint = getPanelBounds(rotated.localX, rotated.localZ, model.length, model.width);
    const expected = estimatePanelYield({ footprint, ratedPowerW: rotated.wattage, tiltDeg: rotated.tiltDegrees }, yieldContext);
    assert(expected !== null && rotated.annualKWh !== original[0].annualKWh && rotated.annualKWh === expected.annualKWh &&
      JSON.stringify(rotated.monthlyKWh) === JSON.stringify(expected.monthlyKWh),
      'L2: the rotated footprint receives the canonical annual and monthly yield');

    const afterRotation = geometry(st().placedPanels);
    assert(st().undo() && geometry(st().placedPanels) === geometry(original), 'L2: Undo restores panel orientation and positions');
    assert(st().redo() && geometry(st().placedPanels) === afterRotation && st().placedPanels[0].orientation === 'landscape',
      'L2: Redo restores the rotated placement');

    st().setSelectedPanelIds(['rotate', 'near-edge']);
    const beforeBlocked = st().history;
    rotation();
    assert(geometry(st().placedPanels) === afterRotation && st().history === beforeBlocked && st().panelOrientation === 'portrait',
      'L2: a rotation into the setback leaves the whole selection and history intact');
    st().setSelectedPanelIds([]);
    rotation();
    assert(st().panelOrientation === 'landscape' && geometry(st().placedPanels) === afterRotation && st().history === beforeBlocked,
      'L2: an empty selection toggles only the next-placement orientation');
    rotation();
    timers.runAll();
    assert(mainDoc(storage).placedPanels[0].orientation === 'landscape' && mainDoc(storage).panelConfig.orientation === 'portrait',
      'L2: autosave records placed and next-placement orientations independently');
    session.stop();
    reload();
    const reopened = startProjectPersistence(useSolarStore, { storage, timers });
    assert(geometry(st().placedPanels) === afterRotation && st().placedPanels[0].orientation === 'landscape' &&
      st().panelOrientation === 'portrait', 'L2: reload restores the rotated placement and next orientation');
    st().setSelectedPanelIds(['rotate']);
    st().resetToDefaultView();
    rotation();
    assert(st().selectedBuildingId === null && st().panelOrientation === 'landscape' &&
      geometry(st().placedPanels) === afterRotation,
      'L2: Reset View leaves no active rooftop selection and the shortcut still toggles placement');
    reopened.stop();
  }

  // A move previews the same snapped footprint it commits and changes one history entry.
  {
    reload();
    const roof = INITIAL_BUILDINGS[0];
    st().selectBuilding(roof.id);
    await st().runAnalysisForSelectedBuilding();
    const storage = new MemoryStorage();
    const session = startProjectPersistence(useSolarStore, { storage, timers });
    const model = PANEL_TYPES[0];
    const panelAt = (id: string, localX: number, localZ: number): PlacedPanel => ({
      id, localX, localZ, width: model.width, length: model.length, gridCol: 0, gridRow: 0,
      wattage: model.wattage, tiltDegrees: 10, orientation: 'portrait', exposureScore: 0,
    });
    assert(st().addPlacedPanel(panelAt('move-test', 4, 6.4)) && st().addPlacedPanel(panelAt('move-neighbor', 6.1, -4.8)),
      'Move setup: two panels have separate footprints');
    const original = st().placedPanels;
    const history = st().history;
    const previewMove = (x: number, z: number) => st().previewPanelMove('move-test', x, z);
    const preview = previewMove(4.13, -4.82);
    assert(preview?.localX === 4 && preview.localZ === -5 && preview.validation.isValid &&
      st().placedPanels === original && st().history === history,
      'Move: a valid preview snaps without editing the layout or history');
    const obstacle = roof.roofObstacles[0];
    assert(previewMove(7, -4.8)?.validation.rejectionReason === 'outside_setback' &&
      previewMove(obstacle.relX, obstacle.relZ)?.validation.rejectionReason === 'obstacle_collision' &&
      previewMove(6.1, -4.8)?.validation.rejectionReason === 'panel_collision',
      'Move: preview reports setback, obstacle and panel collision reasons');
    const noChange = previewMove(4.13, 6.4);
    assert(noChange?.isOrigin === true && noChange.localX === 4 && noChange.localZ === 6.4 &&
      !st().movePanel('move-test', 4.13, 6.4) && st().history === history,
      'Move: the original slot previews its true off-grid center and creates no undo entry');
    assert(!st().movePanel('move-test', 7, -4.8) && st().placedPanels === original && st().history === history,
      'Move: an invalid drop changes neither layout nor history');
    assert(st().movePanel('move-test', 4.13, -4.82) && st().history.past.length === history.past.length + 1,
      'Move: a valid drop commits one history entry');
    const [moved, other] = st().placedPanels;
    const context = st().getPanelYieldContext()!;
    const expected = estimatePanelYield({
      footprint: getPanelBounds(moved.localX, moved.localZ, model.width, model.length), ratedPowerW: model.wattage, tiltDeg: 10,
    }, context);
    assert(moved.id === original[0].id && moved.localX === preview?.localX && moved.localZ === preview.localZ &&
      moved.orientation === original[0].orientation && moved.tiltDegrees === original[0].tiltDegrees &&
      moved.wattage === original[0].wattage && other === original[1] && st().placedPanels.length === original.length,
      'Move: the committed footprint matches the preview and leaves the other panel intact');
    assert(expected !== null && moved.annualKWh !== original[0].annualKWh && moved.annualKWh === expected.annualKWh &&
      JSON.stringify(moved.monthlyKWh) === JSON.stringify(expected.monthlyKWh) &&
      moved.unshadedAnnualKWh === expected.unshadedAnnualKWh,
      'Move: destination yield and shading use the existing footprint calculation');
    const after = geometry(st().placedPanels);
    assert(st().undo() && geometry(st().placedPanels) === geometry(original) &&
      st().redo() && geometry(st().placedPanels) === after, 'Move: Undo and Redo restore exactly one move');
    const beforeInvalid = st().placedPanels;
    assert(!st().movePanel('move-test', Number.NaN, -4.8) && st().placedPanels === beforeInvalid,
      'Move: non-finite positions cannot corrupt panel geometry');
    timers.runAll();
    session.stop();
    reload();
    const reopened = startProjectPersistence(useSolarStore, { storage, timers });
    assert(geometry(st().placedPanels) === after, 'Move: reload preserves panel centers and identity');
    reopened.stop();
  }

  reload();
  console.log(`\n========================================`);
  console.log(`Project Persistence Tests: ${passed} passed, ${failed} failed.`);
  console.log(`========================================\n`);
  return { passed, failed };
}
