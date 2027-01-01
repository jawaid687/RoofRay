/**
 * Project persistence (A1): the saved project document, its validation and migration, and the
 * session that restores it on start and saves changes after a short pause.
 *
 * The document holds project data only: building, location, panels, panel type, demand, goal and
 * economics. View state (time of day, heatmap, camera) and UI preferences (language, future mode
 * and theme) are not part of it and keep their own storage keys.
 *
 * Panel estimates (kWh) are never stored: they are recalculated from the analysis after restore,
 * so a saved file cannot bring back numbers from an older model or another location.
 */

import { analysisSettled } from './analysisSettled';
import type { StoreApi } from 'zustand';
import type { SolarStoreState } from './useSolarStore';
import type {
  BackupSettings,
  LoanTerms,
  Building,
  CurrencyCode,
  LayoutStatus,
  LocationState,
  OptimizationMode,
  PanelOrientation,
  PanelType,
  PlacedPanel,
} from '../types';
import { SIMULATION_ASSUMPTIONS } from '../config/assumptions';
import { PANEL_TYPES } from '../data/panelTypes';
import { isColonyHouse } from '../data/colony';
import { YIELD_MODEL_VERSION } from '../calculations/yieldModel';

export const PROJECT_SCHEMA_VERSION = 2;
export const PROJECT_STORAGE_KEY = 'roofray_active_project';
/** Written by the unversioned export before A1; read once for migration, never written or removed. */
export const LEGACY_PROJECT_STORAGE_KEY = 'roof_ray_active_project_v1';
/**
 * Earlier projects (newest first, up to PROJECT_BACKUP_LIMIT), kept whenever a save would replace a
 * project with panels by a different one: another building, an empty roof, the demo, a share link,
 * or a save from another tab.
 */
export const PROJECT_BACKUP_STORAGE_KEY = 'roofray_active_project_backup';
/** Stored projects that could not be restored in full (newest first, up to PROJECT_REJECTED_LIMIT). */
export const PROJECT_REJECTED_STORAGE_KEY = 'roofray_active_project_rejected';
export const PROJECT_BACKUP_LIMIT = 5;
export const PROJECT_REJECTED_LIMIT = 3;

const MAX_PANELS = 5000;
const MAX_PANEL_WATTAGE_W = 1000;
const MAX_PANEL_SIDE_M = 5;
const ROOF_EDGE_TOLERANCE_M = 0.5;
const OPTIMIZATION_MODES: readonly OptimizationMode[] = ['need', 'max_generation', 'lowest_cost', 'balanced'];
const ORIENTATIONS: readonly PanelOrientation[] = ['portrait', 'landscape'];
const CURRENCIES: readonly CurrencyCode[] = ['USD', 'BDT'];
// The unversioned export wrote these when the user had not set a value (`?? 0.15`, `?? 0.5`), so a
// version 1 file holding exactly these cannot say whether the user chose them. They are kept as
// written (as the version 1 importer applied them) and reported as unconfirmed, never guessed.
const V1_PLACEHOLDER_TARIFF = 0.15;
const V1_PLACEHOLDER_EXPORT_RATIO = 0.5;

/** Panel fields that describe where a panel is; estimates are left out on purpose. */
export type StoredPanel = Pick<
  PlacedPanel,
  'id' | 'gridCol' | 'gridRow' | 'localX' | 'localZ' | 'width' | 'length' | 'orientation' | 'tiltDegrees' | 'wattage' | 'exposureScore'
>;

/** Prices typed in one currency, kept while the other is in use. */
export interface PricesSetAside {
  currency: CurrencyCode;
  tariffPerKWh: number | null;
  costPerKW: number | null;
  baseCost: number | null;
}

export interface ProjectFinancials {
  currency: CurrencyCode | null;
  tariffPerKWh: number | null;
  costPerKW: number | null;
  baseCost: number | null;
  emissionFactor: number | null;
  exportCreditRatio: number | null;
  /** null: nothing was typed in the other currency (or the file predates this). */
  setAside: PricesSetAside | null;
  /** null: the file predates saved loan terms, or they were invalid; the example terms apply. */
  loan: LoanTerms | null;
  /** null: the file predates saved backup settings, or they were invalid; the example battery applies. */
  backup: BackupSettings | null;
}

/** A project that passed validation, ready to apply to the store. */
export interface RestoredProject {
  buildingId: string;
  location: LocationState;
  panelTypeId: string | null;
  panelOrientation: PanelOrientation;
  placedPanels: StoredPanel[];
  /** null: keep the building's default demand (the file did not record one). */
  monthlyConsumptionKWh: number | null;
  optimizationMode: OptimizationMode | null;
  layoutStatus: Exclude<LayoutStatus, 'generating'>;
  maxPossiblePanels: number;
  financial: ProjectFinancials;
}

export type ProjectRejectReason = 'malformed' | 'unsupported_version' | 'invalid';

export type ProjectParseResult =
  | {
      ok: true;
      project: RestoredProject;
      /** 1 when an unversioned file was migrated, otherwise null. */
      migratedFrom: number | null;
      droppedPanelCount: number;
      warnings: string[];
      /** Migrated values that may be old placeholders rather than the user's choice (kept as written). */
      unconfirmedFields: string[];
    }
  | { ok: false; reason: ProjectRejectReason; detail: string };

export interface ProjectValidationContext {
  buildings: readonly Building[];
  panelTypes: readonly PanelType[];
}

// ---------------------------------------------------------------------------------------------
// Writing
// ---------------------------------------------------------------------------------------------

export function toStoredPanel(p: PlacedPanel): StoredPanel {
  return {
    id: p.id,
    gridCol: p.gridCol,
    gridRow: p.gridRow,
    localX: p.localX,
    localZ: p.localZ,
    width: p.width,
    length: p.length,
    orientation: p.orientation,
    tiltDegrees: p.tiltDegrees,
    wattage: p.wattage,
    exposureScore: p.exposureScore,
  };
}

/** Where a building stands, its size and the way it faces: a layout made for another site is out of date. */
const siteOf = (b: Building): string => [...b.position, b.width, b.length, b.roof?.front ?? 0].join(',');

/** The saved document for the store's current project (schema version 2). */
export function buildProjectDocument(
  state: SolarStoreState,
  savedAt: Date = new Date(),
  buildingId: string | null = state.selectedBuildingId
) {
  const building = state.buildings.find((b) => b.id === buildingId);
  const panelType = state.getCurrentPanelType();
  return {
    schemaVersion: PROJECT_SCHEMA_VERSION,
    savedAt: savedAt.toISOString(),
    name: building ? `${building.name} Solar Plan` : 'RoofRay Solar Project',
    buildingId,
    location: {
      city: state.location.city,
      country: state.location.country,
      latitude: state.location.latitude,
      longitude: state.location.longitude,
      timezone: state.location.timezone,
      northOffsetDeg: state.location.northOffsetDeg,
    },
    panelConfig: {
      panelId: panelType.id,
      panelName: panelType.name,
      wattage: panelType.wattage,
      tiltDegrees: state.placedPanels[0]?.tiltDegrees ?? SIMULATION_ASSUMPTIONS.installedPanelTiltDeg,
      orientation: state.panelOrientation,
    },
    placedPanels: state.placedPanels.map(toStoredPanel),
    layout: {
      // A layout still being generated is saved as outdated: its panels may predate the request.
      status: state.layoutStatus === 'generating' ? 'outdated' : state.layoutStatus,
      maxPossiblePanels: state.maxPossiblePanels,
      ...(building && { site: siteOf(building) }),
    },
    demand: { monthlyConsumptionKWh: state.monthlyConsumptionKWh },
    optimizationMode: state.optimizationMode,
    financialParams: {
      currency: state.currency,
      tariffPerKWh: state.customElectricityTariff,
      costPerKW: state.customCostPerKW,
      baseCost: state.customBaseCost,
      emissionFactor: state.customGridEmissionFactor,
      exportCreditRatio: state.customExportCreditRatio,
      ...(state.pricesSetAside ? { setAside: state.pricesSetAside } : {}),
      loan: { ...state.loanTerms },
      backup: { ...state.backupSettings },
    },
    // Informational only (reports, sharing). Never read back: restore recalculates everything.
    simulationSummary: {
      installedCapacityKW: state.energyProfile.installedCapacityKW,
      panelCount: state.energyProfile.panelCount,
      annualGenerationKWh: state.energyProfile.annualGenerationKWh,
      annualConsumptionKWh: state.energyProfile.annualConsumptionKWh,
      solarCoveragePercent: state.energyProfile.solarCoveragePercent,
      surplusKWh: state.energyProfile.surplusKWh,
      totalSystemCost: state.financialResult.totalSystemCost,
      annualSavings: state.financialResult.annualSavingsUSD,
      paybackYears: state.financialResult.paybackYears,
      twentyYearNetSavings: state.financialResult.twentyYearNetSavingsUSD,
      roiPercent: state.financialResult.roiPercent,
      annualCO2ReductionTonnes: state.environmentalResult.annualCO2ReductionTonnes,
      equivalentTreesPlanted: state.environmentalResult.equivalentTreesPlanted,
    },
  };
}

// ---------------------------------------------------------------------------------------------
// Reading: validation and migration
// ---------------------------------------------------------------------------------------------

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const isFiniteNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
// Same rule as the D8 yield guard: a wattage must be a real, positive, finite number.
const isPositiveFinite = (v: unknown): v is number => isFiniteNumber(v) && v > 0;
const isText = (v: unknown): v is string => typeof v === 'string';

function isValidTimeZone(tz: unknown): tz is string {
  if (!isText(tz) || tz.length === 0) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

function readLocation(raw: unknown): LocationState | null {
  if (!isObj(raw)) return null;
  const { latitude, longitude, timezone } = raw;
  if (!isFiniteNumber(latitude) || latitude < -90 || latitude > 90) return null;
  if (!isFiniteNumber(longitude) || longitude < -180 || longitude > 180) return null;
  if (!isValidTimeZone(timezone)) return null;
  return {
    city: isText(raw.city) ? raw.city : '',
    country: isText(raw.country) ? raw.country : '',
    latitude,
    longitude,
    timezone,
    northOffsetDeg: isFiniteNumber(raw.northOffsetDeg) ? raw.northOffsetDeg : SIMULATION_ASSUMPTIONS.sceneNorthOffsetDeg,
  };
}

/**
 * One panel, or null when any field is missing, not a number, or physically impossible.
 * Only geometry is read. Stored estimates (annualKWh, monthlyKWh, unshadedAnnualKWh, yieldBasis,
 * yieldModelVersion) are never restored, whatever yield model version wrote them: resumeAnalysis
 * recomputes them with the current model (YIELD_MODEL_VERSION).
 */
function readPanel(raw: unknown, building: Building): StoredPanel | null {
  if (!isObj(raw)) return null;
  const { id, gridCol, gridRow, localX, localZ, width, length, orientation, tiltDegrees, wattage, exposureScore } = raw;
  if (!isText(id) || id.length === 0) return null;
  if (!isPositiveFinite(wattage) || wattage > MAX_PANEL_WATTAGE_W) return null;
  if (!isPositiveFinite(width) || !isPositiveFinite(length) || width > MAX_PANEL_SIDE_M || length > MAX_PANEL_SIDE_M) return null;
  if (!isFiniteNumber(localX) || !isFiniteNumber(localZ)) return null;
  // The panel's centre must lie on this building's roof.
  if (Math.abs(localX) > building.width / 2 + ROOF_EDGE_TOLERANCE_M) return null;
  if (Math.abs(localZ) > building.length / 2 + ROOF_EDGE_TOLERANCE_M) return null;
  if (!isFiniteNumber(tiltDegrees) || tiltDegrees < 0 || tiltDegrees > 90) return null;
  if (!ORIENTATIONS.includes(orientation as PanelOrientation)) return null;
  return {
    id,
    gridCol: isFiniteNumber(gridCol) ? gridCol : 0,
    gridRow: isFiniteNumber(gridRow) ? gridRow : 0,
    localX,
    localZ,
    width,
    length,
    orientation: orientation as PanelOrientation,
    tiltDegrees,
    wattage,
    exposureScore: isFiniteNumber(exposureScore) ? exposureScore : 0,
  };
}

/** All-or-nothing: every field a finite number in [0, max], or the whole group is ignored with a warning. */
function readSettings<T extends Record<string, number>>(raw: unknown, max: T, label: string, warnings: string[]): T | null {
  if (raw === undefined || raw === null) return null;
  const from = isObj(raw) ? raw : {};
  const ok = isObj(raw) && Object.keys(max).every((k) => isFiniteNumber(from[k]) && (from[k] as number) >= 0 && (from[k] as number) <= max[k]);
  if (!ok) {
    warnings.push(`Ignored invalid ${label}`);
    return null;
  }
  return Object.fromEntries(Object.keys(max).map((k) => [k, from[k] as number])) as T;
}

function readOptionalAmount(raw: Obj, key: string, valid: (v: number) => boolean, warnings: string[]): number | null {
  const v = raw[key];
  if (v === undefined || v === null) return null;
  if (!isFiniteNumber(v) || !valid(v)) {
    warnings.push(`Ignored invalid ${key}`);
    return null;
  }
  return v;
}

/**
 * Validates a saved project. Never throws. Accepts schema version 2 and the unversioned export
 * (version 1, migrated); refuses newer versions. A file whose building or location is unusable is
 * refused whole; individual bad panels are dropped and counted.
 */
export function parseProjectDocument(text: string, ctx: ProjectValidationContext): ProjectParseResult {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, reason: 'malformed', detail: 'Not valid JSON' };
  }
  if (!isObj(data)) return { ok: false, reason: 'malformed', detail: 'Not a project object' };

  let version: number;
  if (data.schemaVersion === undefined) {
    version = 1;
  } else if (Number.isInteger(data.schemaVersion) && (data.schemaVersion as number) >= 1) {
    version = data.schemaVersion as number;
  } else {
    return { ok: false, reason: 'invalid', detail: 'Schema version is not a positive whole number' };
  }
  if (version > PROJECT_SCHEMA_VERSION) {
    return { ok: false, reason: 'unsupported_version', detail: `Schema version ${version} is newer than ${PROJECT_SCHEMA_VERSION}` };
  }
  const isV1 = version === 1;

  const building = ctx.buildings.find((b) => b.id === data.buildingId);
  if (!building) return { ok: false, reason: 'invalid', detail: 'Unknown or missing building' };
  const location = readLocation(data.location);
  if (!location) return { ok: false, reason: 'invalid', detail: 'Missing or invalid location' };

  const rawPanels = data.placedPanels === undefined ? [] : data.placedPanels;
  if (!Array.isArray(rawPanels)) return { ok: false, reason: 'invalid', detail: 'Panels are not a list' };
  if (rawPanels.length > MAX_PANELS) return { ok: false, reason: 'invalid', detail: 'Too many panels' };

  const warnings: string[] = [];
  const placedPanels: StoredPanel[] = [];
  const seen = new Set<string>();
  for (const raw of rawPanels) {
    const panel = readPanel(raw, building);
    if (!panel || seen.has(panel.id)) continue;
    seen.add(panel.id);
    placedPanels.push(panel);
  }
  const droppedPanelCount = rawPanels.length - placedPanels.length;
  if (droppedPanelCount > 0) warnings.push(`Dropped ${droppedPanelCount} invalid panel(s)`);

  const panelConfig = isObj(data.panelConfig) ? data.panelConfig : {};
  let panelTypeId: string | null = null;
  if (panelConfig.panelId !== undefined) {
    if (ctx.panelTypes.some((t) => t.id === panelConfig.panelId)) panelTypeId = panelConfig.panelId as string;
    else warnings.push('Unknown panel type; using the current one');
  }
  const panelOrientation = ORIENTATIONS.includes(panelConfig.orientation as PanelOrientation)
    ? (panelConfig.orientation as PanelOrientation)
    : 'portrait';

  const demand = isObj(data.demand) ? data.demand.monthlyConsumptionKWh : undefined;
  let monthlyConsumptionKWh: number | null = null;
  if (demand !== undefined) {
    if (isPositiveFinite(demand)) monthlyConsumptionKWh = demand;
    else warnings.push('Ignored invalid demand');
  }

  let optimizationMode: OptimizationMode | null = null;
  if (data.optimizationMode !== undefined) {
    if (OPTIMIZATION_MODES.includes(data.optimizationMode as OptimizationMode)) optimizationMode = data.optimizationMode as OptimizationMode;
    else warnings.push('Ignored unknown optimisation goal');
  }

  const layout = isObj(data.layout) ? data.layout : {};
  // Version 1 recorded no layout status: nothing claims the panels came from the generator.
  let layoutStatus: RestoredProject['layoutStatus'] = 'not_generated';
  if (layout.status === 'generated' || layout.status === 'outdated') layoutStatus = layout.status;
  // Panels were dropped, so the roof no longer holds the layout that was generated.
  if (layoutStatus === 'generated' && droppedPanelCount > 0) layoutStatus = 'outdated';
  // The building has moved or turned since: keep the panels, but ask for a new layout. Files without a site
  // predate the record; the houses have all moved since then, the eight named buildings never have.
  const moved = layout.site === undefined ? isColonyHouse(building) : layout.site !== siteOf(building);
  if (moved && placedPanels.length > 0) layoutStatus = 'outdated';
  const maxPossiblePanels =
    isFiniteNumber(layout.maxPossiblePanels) && layout.maxPossiblePanels >= 0 ? Math.floor(layout.maxPossiblePanels) : 0;

  const fin = isObj(data.financialParams) ? data.financialParams : {};
  let currency: CurrencyCode | null = null;
  if (fin.currency !== undefined && fin.currency !== null) {
    if (CURRENCIES.includes(fin.currency as CurrencyCode)) currency = fin.currency as CurrencyCode;
    else warnings.push('Ignored unknown currency');
  }
  const readPrices = (from: Record<string, unknown>) => ({
    tariffPerKWh: readOptionalAmount(from, 'tariffPerKWh', (v) => v > 0, warnings),
    costPerKW: readOptionalAmount(from, 'costPerKW', (v) => v > 0, warnings),
    baseCost: readOptionalAmount(from, 'baseCost', (v) => v >= 0, warnings),
  });
  const aside = isObj(fin.setAside) && CURRENCIES.includes(fin.setAside.currency as CurrencyCode) ? fin.setAside : null;
  const financial: ProjectFinancials = {
    currency,
    ...readPrices(fin),
    setAside: aside && { currency: aside.currency as CurrencyCode, ...readPrices(aside) },
    emissionFactor: readOptionalAmount(fin, 'emissionFactor', (v) => v >= 0, warnings),
    exportCreditRatio: readOptionalAmount(fin, 'exportCreditRatio', (v) => v >= 0 && v <= 1, warnings),
    loan: readSettings(fin.loan, { ratePercent: 40, years: 30, downPaymentPercent: 100 }, 'loan terms', warnings),
    backup: readSettings(fin.backup, { batteryKWh: 100, essentialLoadW: 20000 }, 'backup settings', warnings),
  };
  const unconfirmedFields: string[] = [];
  if (isV1 && financial.tariffPerKWh === V1_PLACEHOLDER_TARIFF) unconfirmedFields.push('tariffPerKWh');
  if (isV1 && financial.exportCreditRatio === V1_PLACEHOLDER_EXPORT_RATIO) unconfirmedFields.push('exportCreditRatio');
  if (unconfirmedFields.length > 0) {
    warnings.push(`Kept version 1 values that may be old defaults, as written: ${unconfirmedFields.join(', ')}`);
  }

  return {
    ok: true,
    project: {
      buildingId: building.id,
      location,
      panelTypeId,
      panelOrientation,
      placedPanels,
      monthlyConsumptionKWh,
      optimizationMode,
      layoutStatus,
      maxPossiblePanels,
      financial,
    },
    migratedFrom: isV1 ? 1 : null,
    droppedPanelCount,
    warnings,
    unconfirmedFields,
  };
}

// ---------------------------------------------------------------------------------------------
// Session: restore on start, then debounced autosave
// ---------------------------------------------------------------------------------------------

export interface ProjectStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface PersistenceTimers {
  set(fn: () => void, ms: number): unknown;
  clear(handle: unknown): void;
}

/** Page lifecycle events used to save before the tab is hidden or closed. */
export interface PageLifecycle {
  addEventListener(type: 'pagehide' | 'visibilitychange', fn: () => void): void;
  removeEventListener(type: 'pagehide' | 'visibilitychange', fn: () => void): void;
  isHidden(): boolean;
}

export type RestoreStatus = 'empty' | 'restored' | 'restored_with_warnings' | 'rejected' | 'unavailable';

export interface RestoreReport {
  status: RestoreStatus;
  /** Which key the project came from, if any. */
  source: string | null;
  migratedFrom: number | null;
  droppedPanelCount: number;
  warnings: string[];
  rejectReason: ProjectRejectReason | null;
  /** Migrated values kept as written that may be old placeholders (see parseProjectDocument). */
  unconfirmedFields: string[];
}

/**
 * 'backup_failed' / 'write_failed': the last save was held back (the previous save is unchanged).
 * 'backups_trimmed': the last save worked, but older backups were dropped to make room for it.
 */
export type SaveIssue = 'backup_failed' | 'write_failed' | 'backups_trimmed';

export type BackupReason =
  | 'building_changed'
  | 'panels_cleared'
  | 'before_demo'
  | 'opened_link'
  | 'changed_in_another_tab'
  | 'not_fully_restorable'
  /** The project on screen, kept before "Restore previous version" replaces it. */
  | 'before_restore'
  /** Edits made in a tab whose saving was paused because another tab saved a newer project. */
  | 'edited_while_paused';

/**
 * 'ok': saving works. 'blocked': the last save was held back (storage full or blocked; the saved
 * project is unchanged). 'paused_demo': the demo is playing and is never saved. 'paused_other_tab':
 * another tab saved a newer project, so this tab no longer writes over it.
 */
export type SaveStatus = 'ok' | 'blocked' | 'paused_demo' | 'paused_other_tab';

export type RestoreBackupResult = 'restored' | 'nothing' | 'failed';

/** Tells the session when another tab writes to storage (the browser's 'storage' event). */
export interface TabSync {
  subscribe(fn: (key: string | null, newValue: string | null) => void): () => void;
}

export interface RecoveryEntry {
  reason: string;
  keptAt: string;
  /** The stored project text exactly as it was. */
  raw: string;
}

/** A plan other than the open one that the person can open again. */
export interface SavedPlan {
  /** The stored text itself, which is also what opens it. */
  id: string;
  savedAt: string;
  buildingId: string;
  city: string;
  panelCount: number;
  systemKW: number;
}

const NO_PLANS: readonly SavedPlan[] = [];

export interface ProjectPersistenceSession {
  readonly report: RestoreReport;
  /** Writes a pending save now (used when the page is hidden or closed). */
  flush(): void;
  /** Saves the current project now, with the same safety copies as autosave. */
  saveNow(): void;
  /** Flushes the open layout and keeps its exact text as a backup before an interactive switch. */
  saveBeforeBuildingSwitch(): boolean;
  /** Reads the saved project again and applies it. Returns false when there is nothing usable. */
  restoreNow(): boolean;
  /** Keeps the current saved project as a backup before the next save replaces it (share links). */
  protectCurrent(reason: BackupReason): void;
  /** Ends protectCurrent when the protected step changed nothing, so no later save is mislabelled. */
  endProtectedChange(): void;
  /** Null while saving works; otherwise why the last save was held back. */
  saveIssue(): SaveIssue | null;
  /** Whether changes are being saved now (see SaveStatus). */
  saveStatus(): SaveStatus;
  /** The current restore outcome, if the user has a notice to see. */
  restoreNotice(): RestoreNoticeKind | null;
  /** Dismisses that outcome for this persistence session. */
  dismissRestoreNotice(): void;
  /** Calls `fn` when the save status, restore notice or saved plans change. Returns the unsubscribe function. */
  subscribeSaveStatus(fn: () => void): () => void;
  /**
   * Makes the newest restorable backup the saved project and applies it. The saved project and
   * any unsaved edits are kept as backups first; if they cannot be kept nothing changes ('failed').
   */
  restoreLatestBackup(): RestoreBackupResult;
  /** Kept plans with panels, newest first. The same array until the list changes. */
  savedPlans(): readonly SavedPlan[];
  /**
   * Opens one of savedPlans(), which takes its place back as the open project. Pending edits are
   * saved and the project it replaces is kept first; if that is not possible nothing changes
   * ('failed'). After the demo, `keepDemoPlan` keeps the demo's plan too.
   */
  openSavedPlan(id: string, keepDemoPlan?: boolean): RestoreBackupResult;
  /** The building the project's panels are on, also while Reset view has cleared the selection. */
  projectBuildingId(): string | null;
  /** Recalculates estimates for restored panels; call once the workspace is shown. */
  resumeAnalysis(): Promise<void>;
  stop(): void;
}

export interface ProjectPersistenceOptions {
  storage?: ProjectStorage | null;
  timers?: PersistenceTimers;
  debounceMs?: number;
  page?: PageLifecycle | null;
  tabSync?: TabSync | null;
}

const DEFAULT_TIMERS: PersistenceTimers = {
  set: (fn, ms) => setTimeout(fn, ms),
  clear: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
};

export function getBrowserProjectStorage(): ProjectStorage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage ?? null;
  } catch {
    return null;
  }
}

function getBrowserPage(): PageLifecycle | null {
  if (typeof window === 'undefined' || typeof window.addEventListener !== 'function' || typeof document === 'undefined') return null;
  // visibilitychange fires on the document, pagehide on the window.
  const target = (type: string) => (type === 'visibilitychange' ? document : window);
  return {
    addEventListener: (type, fn) => target(type).addEventListener(type, fn),
    removeEventListener: (type, fn) => target(type).removeEventListener(type, fn),
    isHidden: () => document.visibilityState === 'hidden',
  };
}

function getBrowserTabSync(): TabSync | null {
  if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return null;
  return {
    subscribe: (fn) => {
      const onStorage = (e: StorageEvent) => {
        // Only localStorage changes made by other tabs of this site; this tab's own writes never fire it.
        if (e.storageArea !== null && e.storageArea !== window.localStorage) return;
        fn(e.key, e.newValue);
      };
      window.addEventListener('storage', onStorage);
      return () => window.removeEventListener('storage', onStorage);
    },
  };
}

function safeGet(storage: ProjectStorage, key: string): string | null {
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

function trySet(storage: ProjectStorage, key: string, value: string): boolean {
  try {
    storage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function parseRecoveryEntries(text: string | null): RecoveryEntry[] {
  if (!text) return [];
  try {
    const list: unknown = JSON.parse(text);
    return Array.isArray(list)
      ? list.filter((e): e is RecoveryEntry => isObj(e) && isText(e.raw) && isText(e.reason) && isText(e.keptAt))
      : [];
  } catch {
    return [];
  }
}

function readEntries(storage: ProjectStorage, key: string): RecoveryEntry[] {
  return parseRecoveryEntries(safeGet(storage, key));
}

/** Earlier projects kept by autosave, newest first. */
export const readProjectBackups = (storage: ProjectStorage): RecoveryEntry[] => readEntries(storage, PROJECT_BACKUP_STORAGE_KEY);
/** Stored projects that could not be restored in full, newest first. */
export const readRejectedProjects = (storage: ProjectStorage): RecoveryEntry[] => readEntries(storage, PROJECT_REJECTED_STORAGE_KEY);

const isKept = (storage: ProjectStorage, raw: string) =>
  readRejectedProjects(storage).some((e) => e.raw === raw) || readProjectBackups(storage).some((e) => e.raw === raw);

const TAB_SYNC_REASON: BackupReason = 'changed_in_another_tab';
const PAUSED_TAB_REASON: BackupReason = 'edited_while_paused';
const EVICT_FIRST: readonly BackupReason[] = [TAB_SYNC_REASON, PAUSED_TAB_REASON, 'before_restore'];

/** The building and city a stored project is for, or null when it cannot be read. */
function planKey(raw: string): string | null {
  try {
    const doc: unknown = JSON.parse(raw);
    return isObj(doc) && isObj(doc.location) ? JSON.stringify([doc.buildingId, doc.location.city]) : null;
  } catch {
    return null;
  }
}

/**
 * The entry to give up first when a list must shrink: another tab's copy, then edits from a paused
 * tab, then the oldest copy kept by a restore (so repeated restores cannot push out other kinds),
 * then an old copy of a building's plan that has a newer one for the same city, then the oldest. `keepRaw` (the copy being protected) is never chosen. -1 when nothing can go.
 */
function evictionIndex(entries: readonly RecoveryEntry[], keepRaw: string | null): number {
  for (const reason of EVICT_FIRST) {
    for (let i = entries.length - 1; i >= 0; i--) {
      if (entries[i].reason === reason && entries[i].raw !== keepRaw) return i;
    }
  }
  const plans = entries.map((e) => planKey(e.raw));
  for (let i = entries.length - 1; i > 0; i--) {
    if (entries[i].reason === 'building_changed' && entries[i].raw !== keepRaw && plans[i] !== null && plans.indexOf(plans[i]) < i) return i;
  }
  for (let i = entries.length - 1; i >= 0; i--) {
    if (entries[i].raw !== keepRaw) return i;
  }
  return -1;
}

type KeepResult = 'kept' | 'trimmed' | 'failed';

/**
 * Adds `raw` to a recovery list (newest first, at most `limit`). The same text is never stored
 * twice, and only the latest copy from another tab is kept, so two tabs saving in turn cannot push
 * out other backups. When storage is nearly full, older entries are dropped to make room
 * ('trimmed'); 'failed' only if even the new entry alone cannot be written.
 */
function keepEntry(
  storage: ProjectStorage, key: string, limit: number, reason: string, raw: string,
  entries?: RecoveryEntry[]
): KeepResult {
  if (entries === undefined) {
    try {
      entries = parseRecoveryEntries(storage.getItem(key));
    } catch {
      console.warn(`RoofRay left the recovery list under ${key} intact because it could not read it.`);
      return 'failed';
    }
  }
  if (entries.some((e) => e.raw === raw)) return 'kept';
  // Only the latest copy of a stream of tab-related saves is kept, so they cannot push out others.
  if (reason === TAB_SYNC_REASON || reason === PAUSED_TAB_REASON) entries = entries.filter((e) => e.reason !== reason);
  const next = [{ reason, keptAt: new Date().toISOString(), raw }, ...entries];
  while (next.length > limit) next.splice(evictionIndex(next, raw), 1);
  let trimmed = false;
  for (;;) {
    if (trySet(storage, key, JSON.stringify(next))) return trimmed ? 'trimmed' : 'kept';
    const i = evictionIndex(next, raw);
    if (i < 0) break;
    next.splice(i, 1);
    trimmed = true;
  }
  console.warn(`RoofRay could not keep a copy of the saved project under ${key} (storage full or blocked).`);
  return 'failed';
}

/** Timestamps and calculated summaries do not change the recoverable project. */
function matchesSavedProject(text: string, doc: ReturnType<typeof buildProjectDocument>): boolean {
  try {
    const saved: unknown = JSON.parse(text);
    if (!isObj(saved)) return false;
    const content = (value: Obj) => JSON.stringify({ ...value, savedAt: undefined, simulationSummary: undefined });
    return content(saved) === content(doc);
  } catch {
    return false;
  }
}

/** Drops one backup (never `keepRaw`) to free space for the main save. False when none can go. */
function dropOneBackup(storage: ProjectStorage, keepRaw: string | null): boolean {
  const entries = readProjectBackups(storage);
  const i = evictionIndex(entries, keepRaw);
  if (i < 0) return false;
  entries.splice(i, 1);
  if (entries.length > 0) return trySet(storage, PROJECT_BACKUP_STORAGE_KEY, JSON.stringify(entries));
  try {
    storage.removeItem(PROJECT_BACKUP_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

/** Everything the saved document depends on. Estimates are excluded, so recalculation is not a change. */
function projectFingerprint(state: SolarStoreState): string {
  const l = state.location;
  return JSON.stringify([
    state.selectedBuildingId,
    l.city, l.country, l.latitude, l.longitude, l.timezone, l.northOffsetDeg,
    state.selectedPanelTypeId,
    state.panelOrientation,
    state.monthlyConsumptionKWh,
    state.optimizationMode,
    state.layoutStatus === 'generating' ? 'outdated' : state.layoutStatus,
    state.maxPossiblePanels,
    state.currency,
    state.customElectricityTariff, state.customCostPerKW, state.customBaseCost,
    state.customGridEmissionFactor, state.customExportCreditRatio, state.pricesSetAside,
    state.loanTerms, state.backupSettings,
    panelGeometry(state.placedPanels),
  ]);
}

function panelGeometry(panels: readonly PlacedPanel[]) {
  return panels.map((p) => [p.id, p.gridCol, p.gridRow, p.localX, p.localZ, p.width, p.length, p.orientation, p.tiltDegrees, p.wattage]);
}

/** Cheap check before the fingerprint: only these references can change the saved document. */
function mayHaveChanged(a: SolarStoreState, b: SolarStoreState): boolean {
  return (
    a.placedPanels !== b.placedPanels || a.location !== b.location || a.selectedBuildingId !== b.selectedBuildingId ||
    a.selectedPanelTypeId !== b.selectedPanelTypeId || a.panelOrientation !== b.panelOrientation ||
    a.monthlyConsumptionKWh !== b.monthlyConsumptionKWh || a.optimizationMode !== b.optimizationMode ||
    a.layoutStatus !== b.layoutStatus || a.maxPossiblePanels !== b.maxPossiblePanels || a.currency !== b.currency ||
    a.customElectricityTariff !== b.customElectricityTariff || a.customCostPerKW !== b.customCostPerKW ||
    a.customBaseCost !== b.customBaseCost || a.customGridEmissionFactor !== b.customGridEmissionFactor ||
    a.customExportCreditRatio !== b.customExportCreditRatio || a.pricesSetAside !== b.pricesSetAside ||
    a.loanTerms !== b.loanTerms || a.backupSettings !== b.backupSettings
  );
}

/** True when an edit changed what the layout was generated for (estimates refreshing are not edits). */
function layoutInputsChanged(a: SolarStoreState, b: SolarStoreState): boolean {
  if (
    a.selectedBuildingId !== b.selectedBuildingId || a.location !== b.location || a.selectedPanelTypeId !== b.selectedPanelTypeId ||
    a.monthlyConsumptionKWh !== b.monthlyConsumptionKWh || a.optimizationMode !== b.optimizationMode ||
    a.panelOrientation !== b.panelOrientation
  ) {
    return true;
  }
  return a.placedPanels !== b.placedPanels && JSON.stringify(panelGeometry(a.placedPanels)) !== JSON.stringify(panelGeometry(b.placedPanels));
}

const EMPTY_REPORT: RestoreReport = {
  status: 'empty', source: null, migratedFrom: null, droppedPanelCount: 0, warnings: [], rejectReason: null, unconfirmedFields: [],
};

/**
 * Reads the stored project and applies it. Synchronous: storage is local. The new key wins; the
 * old-format key is used when the new key is missing or cannot be restored.
 */
function hydrate(store: StoreApi<SolarStoreState>, storage: ProjectStorage | null): { report: RestoreReport; project: RestoredProject | null } {
  if (!storage) return { report: { ...EMPTY_REPORT, status: 'unavailable' }, project: null };

  const state = store.getState();
  const ctx = { buildings: state.buildings, panelTypes: PANEL_TYPES };
  let rejected: RestoreReport | null = null;
  for (const source of [PROJECT_STORAGE_KEY, LEGACY_PROJECT_STORAGE_KEY]) {
    let text: string | null;
    try {
      text = storage.getItem(source);
    } catch {
      return { report: { ...EMPTY_REPORT, status: 'unavailable' }, project: null };
    }
    if (text === null) continue;
    const parsed = parseProjectDocument(text, ctx);
    if (!parsed.ok) {
      // The old-format key is never written or removed, so only the new key's text needs a copy.
      if (source === PROJECT_STORAGE_KEY) {
        keepEntry(storage, PROJECT_REJECTED_STORAGE_KEY, PROJECT_REJECTED_LIMIT, `${parsed.reason}: ${parsed.detail}`, text);
        console.warn(`RoofRay could not restore the saved project (${parsed.reason}: ${parsed.detail}).`);
      }
      rejected ??= { ...EMPTY_REPORT, status: 'rejected', source, rejectReason: parsed.reason, warnings: [parsed.detail] };
      continue;
    }

    if (parsed.droppedPanelCount > 0 && source === PROJECT_STORAGE_KEY) {
      // The full original stays recoverable after autosave writes the cleaned project. If this copy
      // cannot be written, autosave keeps the original in place (see save).
      keepEntry(storage, PROJECT_REJECTED_STORAGE_KEY, PROJECT_REJECTED_LIMIT, parsed.warnings.join('; '), text);
    }
    const warnings = rejected ? [`The newer save could not be read (${rejected.warnings[0]}); restored the older save`, ...parsed.warnings] : parsed.warnings;
    if (warnings.length > 0) console.warn('RoofRay restored the saved project with warnings:', warnings);

    state.applyRestoredProject(parsed.project);
    return {
      report: {
        status: warnings.length > 0 ? 'restored_with_warnings' : 'restored',
        source,
        migratedFrom: parsed.migratedFrom,
        droppedPanelCount: parsed.droppedPanelCount,
        warnings,
        rejectReason: rejected?.rejectReason ?? null,
        unconfirmedFields: parsed.unconfirmedFields,
      },
      project: parsed.project,
    };
  }
  return { report: rejected ?? { ...EMPTY_REPORT }, project: null };
}

/**
 * Restores the saved project, then saves project changes after `debounceMs` of quiet.
 * Autosave is only subscribed after the restore has been applied, so default state can never be
 * written over a saved project before it is read. Nothing is written until the project actually
 * differs from what was restored (or from the defaults when nothing could be restored).
 *
 * A save never destroys the only copy of a project: when it would replace a project with panels by
 * a different one, or replace text this session did not write, the old text is first added to the
 * backups. If that copy cannot be written the save is held back (saveIssue() says so) and retried
 * on the next change.
 */
export function startProjectPersistence(
  store: StoreApi<SolarStoreState>,
  options: ProjectPersistenceOptions = {}
): ProjectPersistenceSession {
  const storage = options.storage === undefined ? getBrowserProjectStorage() : options.storage;
  const timers = options.timers ?? DEFAULT_TIMERS;
  const debounceMs = options.debounceMs ?? 800;
  const page = options.page === undefined ? getBrowserPage() : options.page;
  const tabSync = options.tabSync === undefined ? getBrowserTabSync() : options.tabSync;

  let { report, project } = hydrate(store, storage);
  // Defaults must stay in memory until an unreadable save has been checked again.
  let restoreReadBlocked = report.status === 'unavailable';
  // The stored text this session last read or wrote; anything else in the slot came from elsewhere.
  let knownMainText = storage ? safeGet(storage, PROJECT_STORAGE_KEY) : null;
  let lastSaved = projectFingerprint(store.getState());
  // The building the saved project is on; Reset view clears the selection but not the project.
  let projectBuildingId = project?.buildingId ?? store.getState().selectedBuildingId;
  let pending: unknown = null;
  let stopped = false;
  let protectReason: BackupReason | null = null;
  let issue: SaveIssue | null = null;
  // Another tab saved a newer project: this tab stops writing until the project is read again.
  let pausedByOtherTab = false;
  // A layout the demo started that may still land after the demo ended; it is not the user's edit.
  let demoLayoutPending = false;
  // The demo's plan is on screen while the person's own project is still the saved one.
  let demoPlanShown = false;
  const statusListeners = new Set<() => void>();
  let dismissedRestoreNotice: RestoreNoticeKind | null = null;
  const restoreNotice = () => {
    const kind = restoreNoticeKind(report);
    return kind === dismissedRestoreNotice ? null : kind;
  };
  const updateRestoreReport = (next: RestoreReport) => {
    if (restoreNoticeKind(next) !== restoreNoticeKind(report)) dismissedRestoreNotice = null;
    report = next;
  };

  const computeStatus = (): SaveStatus => {
    // Blocked first: while paused, it means this tab's edits could not be kept anywhere.
    if (issue === 'backup_failed' || issue === 'write_failed') return 'blocked';
    if (pausedByOtherTab) return 'paused_other_tab';
    if (store.getState().isDemoPlaying) return 'paused_demo';
    return 'ok';
  };
  const parseContext = () => ({ buildings: store.getState().buildings, panelTypes: PANEL_TYPES });
  const toSavedPlan = (raw: string, keptAt: string): SavedPlan | null => {
    const parsed = parseProjectDocument(raw, parseContext());
    if (!parsed.ok || parsed.project.placedPanels.length === 0) return null;
    const { savedAt } = JSON.parse(raw) as Obj;
    const panels = parsed.project.placedPanels;
    return {
      id: raw,
      savedAt: isText(savedAt) && !Number.isNaN(Date.parse(savedAt)) ? savedAt : keptAt,
      buildingId: parsed.project.buildingId,
      city: parsed.project.location.city,
      panelCount: panels.length,
      systemKW: panels.reduce((sum, p) => sum + p.wattage, 0) / 1000,
    };
  };
  let plansKey = '';
  let plans: readonly SavedPlan[] = NO_PLANS;
  const savedPlans = (): readonly SavedPlan[] => {
    if (!storage || stopped || store.getState().isDemoPlaying) return NO_PLANS;
    const mainText = safeGet(storage, PROJECT_STORAGE_KEY);
    const key = JSON.stringify([demoPlanShown, mainText, safeGet(storage, PROJECT_BACKUP_STORAGE_KEY)]);
    if (key === plansKey) return plans;
    plansKey = key;
    const kept = readProjectBackups(storage).filter((e) => e.raw !== mainText);
    if (demoPlanShown && mainText !== null) kept.unshift({ reason: 'before_demo', keptAt: '', raw: mainText });
    const next = kept.map((e) => toSavedPlan(e.raw, e.keptAt)).filter((p): p is SavedPlan => p !== null);
    plans = next.length > 0 ? next : NO_PLANS;
    return plans;
  };

  let lastStatus = computeStatus();
  let lastRestoreNotice = restoreNotice();
  let lastPlans = savedPlans();
  const notifyStatus = () => {
    const next = computeStatus();
    const nextRestoreNotice = restoreNotice();
    const nextPlans = savedPlans();
    if (next === lastStatus && nextRestoreNotice === lastRestoreNotice && nextPlans === lastPlans) return;
    lastPlans = nextPlans;
    lastStatus = next;
    lastRestoreNotice = nextRestoreNotice;
    for (const fn of [...statusListeners]) fn();
  };

  /** Why the stored text must be kept before it is replaced, or null when replacing it loses nothing. */
  const backupReason = (previousText: string, next: ReturnType<typeof buildProjectDocument>, state: SolarStoreState): BackupReason | null => {
    if (previousText !== knownMainText) return 'changed_in_another_tab';
    const previous = parseProjectDocument(previousText, { buildings: state.buildings, panelTypes: PANEL_TYPES });
    if (!previous.ok || previous.droppedPanelCount > 0) return storage && isKept(storage, previousText) ? null : 'not_fully_restorable';
    if (previous.project.placedPanels.length === 0) return null;
    if (protectReason) return protectReason;
    if (previous.project.buildingId !== next.buildingId) return 'building_changed';
    if (next.placedPanels.length === 0) return 'panels_cleared';
    return null;
  };

  const save = (beforeSwitch = false) => {
    pending = null;
    if (!storage || stopped || restoreReadBlocked) return;
    const state = store.getState();
    // The demo's intermediate states are not the user's project; its end schedules a save.
    if (state.isDemoPlaying) return;
    // Reset view deselects the building but keeps the project on it.
    const buildingId = state.selectedBuildingId ?? projectBuildingId;
    if (buildingId === null) return;
    const fingerprint = projectFingerprint(state);
    if (!beforeSwitch && fingerprint === lastSaved) return;
    const doc = buildProjectDocument(state, new Date(), buildingId);
    const text = JSON.stringify(doc);
    if (pausedByOtherTab) {
      // The other tab's project stays the saved one; this tab's edits are kept as a backup.
      const kept = keepEntry(storage, PROJECT_BACKUP_STORAGE_KEY, PROJECT_BACKUP_LIMIT, PAUSED_TAB_REASON, text);
      issue = kept === 'failed' ? 'backup_failed' : null;
      notifyStatus();
      return;
    }
    let previousText: string | null;
    let backupsBefore: string | null;
    try {
      previousText = storage.getItem(PROJECT_STORAGE_KEY);
      backupsBefore = storage.getItem(PROJECT_BACKUP_STORAGE_KEY);
    } catch {
      issue = 'write_failed';
      notifyStatus();
      return;
    }
    if (beforeSwitch && previousText !== knownMainText) {
      onOtherTabWrite(PROJECT_STORAGE_KEY, previousText);
      return;
    }
    if (beforeSwitch && previousText !== null && matchesSavedProject(previousText, doc)) {
      if (!canSaveBeforeSwitch()) return;
      if (!trySet(storage, PROJECT_STORAGE_KEY, previousText)) {
        issue = 'write_failed';
        notifyStatus();
        return;
      }
      lastSaved = fingerprint;
      issue = null;
      notifyStatus();
      return previousText;
    }
    // Backups given up to make room are put back if this save fails anyway.
    const putBackupsBack = () => {
      if (backupsBefore !== null) trySet(storage, PROJECT_BACKUP_STORAGE_KEY, backupsBefore);
    };
    let trimmed = false;
    if (previousText !== null) {
      const reason = backupReason(previousText, doc, state);
      const kept = reason ? keepEntry(
        storage, PROJECT_BACKUP_STORAGE_KEY, PROJECT_BACKUP_LIMIT, reason, previousText,
        parseRecoveryEntries(backupsBefore)
      ) : 'kept';
      if (kept === 'failed') {
        issue = 'backup_failed';
        console.warn('RoofRay did not save: the previous project could not be kept first. It stays saved; your latest changes are not saved yet.');
        notifyStatus();
        return;
      }
      trimmed = kept === 'trimmed';
    }
    // Storage full: older backups give way to the project itself, never the copy just kept.
    for (;;) {
      if (beforeSwitch && !canSaveBeforeSwitch()) return;
      if (trySet(storage, PROJECT_STORAGE_KEY, text)) break;
      if (!dropOneBackup(storage, previousText)) {
        if (trimmed) putBackupsBack();
        issue = 'write_failed';
        console.warn('RoofRay could not save the project (storage full or blocked). The previous save is unchanged.');
        notifyStatus();
        return;
      }
      trimmed = true;
    }
    if (trimmed) console.warn('RoofRay dropped older project backups to make room for this save.');
    lastSaved = fingerprint;
    knownMainText = text;
    projectBuildingId = buildingId;
    protectReason = null;
    demoPlanShown = false;
    issue = trimmed ? 'backups_trimmed' : null;
    notifyStatus();
    return text;
  };

  const schedule = () => {
    if (pending !== null) timers.clear(pending);
    pending = timers.set(save, debounceMs);
  };

  const unsubscribe = store.subscribe((state, previous) => {
    if (stopped || !storage) return;
    // Selecting a building gives the store that building's panels, so the project moves with it.
    if (state.selectedBuildingId !== null && state.selectedBuildingId !== previous.selectedBuildingId) {
      projectBuildingId = state.selectedBuildingId;
    }
    if (state.isDemoPlaying) {
      if (!previous.isDemoPlaying) {
        // The demo is about to replace the project: drop its set-up save, keep the saved project.
        if (pending !== null) timers.clear(pending);
        pending = null;
        protectReason = 'before_demo';
        notifyStatus();
      }
      return;
    }
    const demoEnded = previous.isDemoPlaying && !state.isDemoPlaying;
    if (demoEnded) {
      demoPlanShown = projectFingerprint(state) !== lastSaved;
      notifyStatus();
      if (!demoPlanShown) {
        // A demo that left the project as it was needs no backup later.
        protectReason = null;
        return;
      }
      // The demo's plan stays on screen but is never written over the saved project. The next
      // edit is saved, with the pre-demo project kept as a 'before_demo' backup.
      lastSaved = projectFingerprint(state);
      demoLayoutPending = state.layoutStatus === 'generating';
      return;
    }
    if (demoLayoutPending && previous.layoutStatus === 'generating' && state.layoutStatus !== 'generating') {
      // The demo's own layout finished after the demo ended: not the user's edit.
      demoLayoutPending = false;
      if (pending === null) {
        lastSaved = projectFingerprint(state);
        return;
      }
    }
    if (!mayHaveChanged(state, previous)) return;
    if (projectFingerprint(state) === lastSaved) return;
    schedule();
  });

  const flush = () => {
    if (pending === null) return;
    timers.clear(pending);
    save();
  };

  const onPageHide = () => flush();
  const onVisibilityChange = () => {
    if (page?.isHidden()) flush();
  };
  if (page && storage) {
    page.addEventListener('pagehide', onPageHide);
    page.addEventListener('visibilitychange', onVisibilityChange);
  }

  const onOtherTabWrite = (key: string | null, newValue: string | null) => {
    if (stopped || !storage || pausedByOtherTab) return;
    // key null: the other tab cleared storage.
    if (key !== null && key !== PROJECT_STORAGE_KEY) return;
    const current = key === null ? safeGet(storage, PROJECT_STORAGE_KEY) : newValue;
    if (current === knownMainText) return;
    pausedByOtherTab = true;
    console.warn('RoofRay paused saving in this tab: the project was changed in another tab.');
    notifyStatus();
  };
  const unsubscribeTabSync = tabSync && storage ? tabSync.subscribe(onOtherTabWrite) : null;

  const canSaveBeforeSwitch = () => {
    if (!storage || stopped || restoreReadBlocked || pausedByOtherTab || store.getState().isDemoPlaying) return false;
    let current: string | null;
    try {
      current = storage.getItem(PROJECT_STORAGE_KEY);
    } catch {
      issue = 'write_failed';
      notifyStatus();
      return false;
    }
    // A storage event may still be queued when the user confirms.
    if (current !== knownMainText) {
      onOtherTabWrite(PROJECT_STORAGE_KEY, current);
      return false;
    }
    return true;
  };

  const saveBeforeBuildingSwitch = () => {
    if (!storage || !canSaveBeforeSwitch()) return false;
    if (pending !== null) timers.clear(pending);
    const text = save(true);
    if (text === undefined || !canSaveBeforeSwitch()) return false;
    let entries: RecoveryEntry[];
    try {
      entries = parseRecoveryEntries(storage.getItem(PROJECT_BACKUP_STORAGE_KEY));
    } catch {
      issue = 'backup_failed';
      notifyStatus();
      return false;
    }
    if (!canSaveBeforeSwitch()) return false;
    const existing = entries.findIndex((entry) => entry.raw === text);
    let kept: boolean;
    if (existing > 0) {
      // Restore uses list order. Move an existing copy to the front without using another slot.
      const [entry] = entries.splice(existing, 1);
      entries.unshift(entry);
      kept = trySet(storage, PROJECT_BACKUP_STORAGE_KEY, JSON.stringify(entries));
    } else {
      kept = keepEntry(storage, PROJECT_BACKUP_STORAGE_KEY, PROJECT_BACKUP_LIMIT, 'building_changed', text, entries) !== 'failed';
    }
    if (!kept || readProjectBackups(storage)[0]?.raw !== text) {
      issue = 'backup_failed';
      notifyStatus();
      return false;
    }
    notifyStatus();
    return canSaveBeforeSwitch();
  };

  let resumed = false;
  const resumeAnalysis = async () => {
    if (resumed || !project || project.placedPanels.length === 0) return;
    resumed = true;
    const state = store.getState();
    if (state.selectedBuildingId !== project.buildingId || state.placedPanels.length === 0) return;
    // Estimates from an older yield model version are recomputed too.
    if (state.placedPanels.every((p) => p.annualKWh !== undefined && p.yieldModelVersion === YIELD_MODEL_VERSION)) return;
    const wasGenerated = state.layoutStatus === 'generated';
    let edited = false;
    const watch = store.subscribe((next, prev) => {
      if (layoutInputsChanged(next, prev)) edited = true;
    });
    try {
      await state.runAnalysisForSelectedBuilding();
      // An analysis that was already running (a heatmap request) is the one that finishes the job.
      await analysisSettled(store);
    } finally {
      watch();
    }
    // Re-running the layout's own analysis must not mark it outdated; a user edit meanwhile must.
    if (wasGenerated && !edited && store.getState().layoutStatus === 'outdated') {
      store.setState({ layoutStatus: 'generated' });
    }
  };

  const restoreNow = () => {
    if (!storage || stopped) return false;
    const result = hydrate(store, storage);
    // Keep the open project and its unsaved edits when nothing usable can be loaded.
    if (!result.project) {
      if (result.report.status !== 'empty') {
        updateRestoreReport(result.report);
        notifyStatus();
      }
      return false;
    }
    updateRestoreReport(result.report);
    restoreReadBlocked = false;
    project = result.project;
    resumed = false;
    // Applying the restore changed the store; that is not a new edit to save.
    if (pending !== null) timers.clear(pending);
    pending = null;
    knownMainText = safeGet(storage, PROJECT_STORAGE_KEY);
    lastSaved = projectFingerprint(store.getState());
    projectBuildingId = result.project.buildingId;
    protectReason = null;
    demoLayoutPending = false;
    demoPlanShown = false;
    // The saved project has been read again, so this tab no longer writes over anything unseen.
    pausedByOtherTab = false;
    notifyStatus();
    return true;
  };

  /**
   * Adds a copy before `target` replaces the project. When the person moves between plans
   * ('building_changed') the target gives up its own place, because it becomes the saved project,
   * and the plan just left becomes the newest. A recovery ('before_restore') only does that in a
   * full list. An empty roof is not worth a plan's place.
   */
  const keepBeforeRestore = (raw: string, target: string, reason: BackupReason): boolean => {
    if (!storage) return false;
    let entries: RecoveryEntry[];
    try {
      entries = parseRecoveryEntries(storage.getItem(PROJECT_BACKUP_STORAGE_KEY));
    } catch {
      return false;
    }
    const moving = reason === 'building_changed';
    if (moving || entries.length >= PROJECT_BACKUP_LIMIT) {
      const parsed = parseProjectDocument(raw, parseContext());
      if (parsed.ok && parsed.droppedPanelCount === 0 && parsed.project.placedPanels.length === 0) {
        return !moving || !entries.some((e) => e.raw === target) ||
          trySet(storage, PROJECT_BACKUP_STORAGE_KEY, JSON.stringify(entries.filter((e) => e.raw !== target)));
      }
      entries = entries.filter((e) => e.raw !== target && !(moving && e.raw === raw));
    }
    return keepEntry(storage, PROJECT_BACKUP_STORAGE_KEY, PROJECT_BACKUP_LIMIT, reason, raw, entries) !== 'failed';
  };

  /** Makes `target` the saved project and applies it, keeping what it replaces. */
  const replaceWith = (target: string, mainText: string | null, reason: BackupReason): RestoreBackupResult => {
    if (!storage) return 'failed';
    const state = store.getState();
    const backupsBefore = safeGet(storage, PROJECT_BACKUP_STORAGE_KEY);
    const undo = (): RestoreBackupResult => {
      if (backupsBefore !== null) trySet(storage, PROJECT_BACKUP_STORAGE_KEY, backupsBefore);
      return 'failed';
    };
    // Keep what would be replaced first: the saved project, then any unsaved edits on screen.
    if (mainText !== null && !keepBeforeRestore(mainText, target, reason)) return undo();
    const buildingId = state.selectedBuildingId ?? projectBuildingId;
    if (buildingId !== null && projectFingerprint(state) !== lastSaved) {
      if (!keepBeforeRestore(JSON.stringify(buildProjectDocument(state, new Date(), buildingId)), target, reason)) return undo();
    }
    if (!trySet(storage, PROJECT_STORAGE_KEY, target)) return undo();
    if (!restoreNow()) return 'failed';
    issue = null;
    notifyStatus();
    return 'restored';
  };

  const openSavedPlan = (id: string, keepDemoPlan = false): RestoreBackupResult => {
    const { isDemoPlaying, layoutStatus } = store.getState();
    // A layout still being generated would land on the opened plan.
    if (!storage || isDemoPlaying || layoutStatus === 'generating') return 'failed';
    if (!savedPlans().some((plan) => plan.id === id)) return 'nothing';
    if (!canSaveBeforeSwitch()) return 'failed';
    // Saves a waiting edit as the project it belongs to, so it is kept like any other.
    flush();
    if (keepDemoPlan && demoPlanShown && save(true) === undefined) return 'failed';
    if (!canSaveBeforeSwitch()) return 'failed';
    const mainText = safeGet(storage, PROJECT_STORAGE_KEY);
    // After the demo the person's own plan is still the saved project: it only needs reading again.
    if (mainText === id) return restoreNow() ? 'restored' : 'failed';
    return replaceWith(id, mainText, 'building_changed');
  };

  const restoreLatestBackup = (): RestoreBackupResult => {
    // While paused, the saved project is another tab's: a restore would write over it unseen.
    if (!storage || stopped || restoreReadBlocked || pausedByOtherTab) return 'failed';
    let mainText: string | null;
    try {
      mainText = storage.getItem(PROJECT_STORAGE_KEY);
    } catch {
      return 'failed';
    }
    const target = readProjectBackups(storage).find((e) => e.raw !== mainText && parseProjectDocument(e.raw, parseContext()).ok);
    if (!target) return 'nothing';
    return replaceWith(target.raw, mainText, 'before_restore');
  };

  return {
    get report() {
      return report;
    },
    flush,
    saveNow: () => {
      if (pending !== null) timers.clear(pending);
      save();
    },
    saveBeforeBuildingSwitch,
    restoreNow,
    protectCurrent: (reason) => {
      protectReason = reason;
    },
    endProtectedChange: () => {
      if (projectFingerprint(store.getState()) === lastSaved) protectReason = null;
    },
    saveIssue: () => issue,
    saveStatus: computeStatus,
    restoreNotice,
    dismissRestoreNotice: () => {
      dismissedRestoreNotice = restoreNoticeKind(report);
      notifyStatus();
    },
    subscribeSaveStatus: (fn) => {
      statusListeners.add(fn);
      return () => {
        statusListeners.delete(fn);
      };
    },
    restoreLatestBackup,
    savedPlans,
    openSavedPlan,
    projectBuildingId: () => projectBuildingId,
    resumeAnalysis,
    stop: () => {
      flush();
      stopped = true;
      unsubscribe();
      unsubscribeTabSync?.();
      statusListeners.clear();
      if (page && storage) {
        page.removeEventListener('pagehide', onPageHide);
        page.removeEventListener('visibilitychange', onVisibilityChange);
      }
    },
  };
}

/**
 * Whether the app should select the `?building=` of a share link. Selecting a building resets its
 * panels and demand, so the building a restored project is on is not selected again.
 */
export function shouldApplyUrlBuilding(
  urlBuildingId: string,
  currentBuildingId: string | null,
  report: Pick<RestoreReport, 'status'> | null | undefined
): boolean {
  const restored = report?.status === 'restored' || report?.status === 'restored_with_warnings';
  return !(restored && urlBuildingId === currentBuildingId);
}

/**
 * Whether the app should apply the `?city=` of a link. The city is project data (location and
 * currency), so a link never changes a restored project; it opens that city only when there is none.
 */
export function shouldApplyUrlCity(report: Pick<RestoreReport, 'status'> | null | undefined): boolean {
  return !(report?.status === 'restored' || report?.status === 'restored_with_warnings');
}

type RestoreNoticeKind = 'rejected' | 'unsupported' | 'partial' | 'olderSave' | 'olderPartial' | 'storageUnavailable';

function restoreNoticeKind(report: RestoreReport): RestoreNoticeKind | null {
  if (report.status === 'unavailable') return 'storageUnavailable';
  if (report.status === 'rejected') return report.rejectReason === 'unsupported_version' ? 'unsupported' : 'rejected';
  if (report.status === 'restored_with_warnings' && report.rejectReason !== null) {
    return report.droppedPanelCount > 0 ? 'olderPartial' : 'olderSave';
  }
  if (report.droppedPanelCount > 0) return 'partial';
  return null;
}

export interface SaveNoticeView {
  kind: 'blocked' | 'other_tab' | RestoreNoticeKind;
  /** Offer "Load latest" (restoreNow): reads the other tab's project and resumes saving. */
  canLoadLatest: boolean;
}

/** Shows one notice, with blocked writes taking priority over the restore outcome. */
export function saveNoticeView(status: SaveStatus, restore: RestoreNoticeKind | null = null): SaveNoticeView | null {
  if (status === 'blocked') return { kind: 'blocked', canLoadLatest: false };
  if (restore) return { kind: restore, canLoadLatest: status === 'paused_other_tab' };
  if (status === 'paused_other_tab') return { kind: 'other_tab', canLoadLatest: true };
  return null;
}

let appSession: ProjectPersistenceSession | null = null;

/** Starts the app's persistence session once; later calls return the same session. */
export function initProjectPersistence(store: StoreApi<SolarStoreState>, options?: ProjectPersistenceOptions): ProjectPersistenceSession {
  if (!appSession) appSession = startProjectPersistence(store, options);
  return appSession;
}

export function getProjectPersistence(): ProjectPersistenceSession | null {
  return appSession;
}

/** Stops the app's session (saving anything pending) so a new one can start. */
export function stopProjectPersistence(): void {
  appSession?.stop();
  appSession = null;
}
