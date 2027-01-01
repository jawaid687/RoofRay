import { create } from 'zustand';
import {
  Building,
  SolarAnalysisResult,
  OptimizationMode,
  PlacedPanel,
  EnergyResult,
  FinancialResult,
  EnvironmentalResult,
  SolarRecommendation,
  AnalysisStatus,
  LayoutStatus,
  PanelType,
  LocationState,
  DateTimeState,
  HeatmapMode,
  LiveShadingResult,
  PanelOrientation,
  PlacementMode,
  CurrencyCode,
} from '../types';
import { COLONY_BUILDINGS, findBuilding } from '../data/colony';
import { installedTiltAt } from '../simulation/roofShape';
import { PANEL_TYPES } from '../data/panelTypes';
import { CITY_PRESETS, DEFAULT_CITY, SIMULATION_ASSUMPTIONS } from '../config/assumptions';
import { useTabStore } from './useTabStore';
import { generateRoofGrid } from '../simulation/roofGrid';
import { calculateLiveShading } from '../simulation/shadowRaycaster';
import { runOptimization } from '../optimization/optimizationEngine';
import { getEquatorFacingAzimuthDeg } from '../simulation/panelOrientation';
import { calculateEnergyProfile } from '../calculations/energy';
import { calculateFinancials } from '../calculations/financial';
import { calculateLoan } from '../calculations/loan';
import { calculateBackup } from '../calculations/backup';
import { decodePlan, encodePlan, SHARE_HASH_KEY } from './shareLink';
import type { BackupSettings, LoanTerms, SizeOption } from '../types';
import { calculateEmissions, CUSTOM_EMISSION_SOURCE } from '../calculations/emissions';
import { generateSolarRecommendation } from '../calculations/recommendation';
import { calculateNOAASunPosition, SunState } from '../simulation/sunPosition';
import {
  runAnnualAnalysisSync,
  AnnualAnalysisOutput,
  convertAnnualOutputToSolarAnalysisResult,
  getAnnualAnalysisCacheKey,
} from '../simulation/annualAnalysis';
import {
  validatePanelPlacement,
  snapToGrid,
  getPanelBounds,
  suggestNextPanel,
  fillAreaWithPanels,
  getBestRemainingSpots,
  evaluatePanelSolarPotential,
  CandidateSlot,
  PanelBounds,
  ValidationResult,
} from '../optimization/manualPlacement';
import {
  createPanelYieldContext,
  estimatePanelYield,
  PanelYieldContext,
} from '../calculations/yieldModel';
import {
  fetchNasaSolarResource,
  getSolarResourceKey,
  SolarResourceData,
} from '../services/solarResourceService';
import { usePanelYieldView } from '../three/panelYieldView';
import { getApexCameraPosition } from '../three/cameraFraming';
import {
  buildProjectDocument,
  getProjectPersistence,
  parseProjectDocument,
  PricesSetAside,
  RestoredProject,
} from './projectPersistence';
import { analysisSettled } from './analysisSettled';

let roofFocusSequence = 0;
/** True while the roof heatmap is hidden only because generating a layout hid it. */
let heatmapHiddenForYield = false;

// Cache generated roof grids to avoid re-allocating grid structures on every frame
const roofGridCache = new Map<string, ReturnType<typeof generateRoofGrid>>();

function getRoofGridForBuilding(building: Building) {
  let grid = roofGridCache.get(building.id);
  if (!grid) {
    grid = generateRoofGrid(building);
    roofGridCache.set(building.id, grid);
  }
  return grid;
}

/**
 * Canonical yield context for the selected building: its annual irradiance analysis plus the
 * NASA POWER resource for the analysis location (if loaded). Null if no matching analysis.
 */
function getYieldContextFromState(state: {
  annualAnalysisResult: AnnualAnalysisOutput | null;
  selectedBuildingId: string | null;
  solarResources: Record<string, SolarResourceData>;
}): PanelYieldContext | null {
  const analysis = state.annualAnalysisResult;
  if (!analysis || analysis.buildingId !== state.selectedBuildingId) return null;
  const resource = state.solarResources[getSolarResourceKey(analysis.latitude, analysis.longitude)];
  return createPanelYieldContext(analysis, resource);
}

/**
 * Re-evaluates all panels or just the supplied IDs so that a panel's kWh depends only on
 * its position, size, tilt, rating and the current irradiance context, never on how it was placed.
 * Without a context any previous estimate is dropped (it may come from another model or location).
 */
function applyCanonicalYields(
  panels: readonly PlacedPanel[], ctx: PanelYieldContext | null, changedIds?: ReadonlySet<string>
): PlacedPanel[] {
  const building = ctx ? findBuilding(ctx.annualAnalysis.buildingId) : undefined;
  return panels.map((p) => {
    if (changedIds && !changedIds.has(p.id)) return p;
    const { annualKWh, monthlyKWh, unshadedAnnualKWh, unshadedMonthlyKWh, yieldBasis, yieldModelVersion, ...rest } = p;
    const result = ctx
      ? estimatePanelYield(
          {
            footprint: getPanelBounds(p.localX, p.localZ, p.width, p.length, building),
            ratedPowerW: p.wattage,
            tiltDeg: p.tiltDegrees,
          },
          ctx
        )
      : null;
    if (!result) return rest;
    return {
      ...rest,
      annualKWh: result.annualKWh,
      monthlyKWh: result.monthlyKWh,
      unshadedAnnualKWh: result.unshadedAnnualKWh,
      unshadedMonthlyKWh: result.unshadedMonthlyKWh,
      yieldBasis: result.basis,
      yieldModelVersion: result.yieldModelVersion,
    };
  });
}

// In-flight NASA POWER requests, keyed by rounded location (avoids duplicate network calls)
const solarResourceRequests = new Map<string, Promise<void>>();

function computeLiveShadingForBuilding(
  building: Building,
  allBuildings: readonly Building[],
  sunVector: readonly [number, number, number]
): LiveShadingResult {
  const grid = getRoofGridForBuilding(building);
  return calculateLiveShading(building, allBuildings, grid.cells, sunVector);
}

export interface SolarStoreState {
  // Scene & Buildings (Read-only, immutable)
  buildings: readonly Building[];
  selectedBuildingId: string | null;
  hoveredBuildingId: string | null;

  // Astronomical & Geographic State (FR-2)
  location: LocationState;
  dateTime: DateTimeState;
  sunState: SunState;
  heatmapMode: HeatmapMode;
  liveShading: LiveShadingResult | null;

  // Visual Display Toggles
  showHeatmap: boolean;
  showShadows: boolean;
  showObstacles: boolean;
  showSunPath: boolean;
  showCompass: boolean;

  // Animation Playback State (FR-2.4)
  isPlayingDay: boolean;
  isPlayingYear: boolean;
  playSpeed: number; // 1, 2, 4

  // Analysis & Placement Lifecycles
  analysisStatus: AnalysisStatus;
  analysisSuccessMessage: string | null;
  analysisErrorMessage: string | null;
  analysisStaleMessage: string | null;
  isAnalyzing: boolean;
  analysisResults: Record<string, SolarAnalysisResult>;
  selectedMonth: number; // 0 to 11 (0 = January)
  annualAnalysisResult: AnnualAnalysisOutput | null;
  annualAnalysisOutputs: Record<string, AnnualAnalysisOutput>;
  /** NASA POWER climatology by rounded location key (see getSolarResourceKey). */
  solarResources: Record<string, SolarResourceData>;
  analysisProgress: number; // 0 to 100
  analysisExecutionTimeMs: number | null;

  layoutStatus: LayoutStatus;
  layoutFeedback: string | null;
  /** Set when "Meet My Need" cannot reach the demand on this roof: target vs projected kWh/yr. */
  needTargetShortfall: { targetAnnualKWh: number; projectedAnnualKWh: number } | null;
  layoutErrorMessage: string | null;
  placedPanels: PlacedPanel[];
  maxPossiblePanels: number;

  // Manual Layout & Placement State (FR-7)
  placementMode: PlacementMode;
  selectedPanelIds: string[];
  panelOrientation: PanelOrientation;
  showBestSpots: boolean;
  bestSpotsList: CandidateSlot[];
  ghostPanel: {
    localX: number;
    localZ: number;
    orientation: PanelOrientation;
    isValid: boolean;
    exposureScore: number;
    annualKWh?: number; // canonical yield; undefined without an annual irradiance analysis
    isLitNow: boolean;
    rejectionReason?: string;
    rejectionDetail?: string;
  } | null;
  history: {
    past: PlacedPanel[][];
    future: PlacedPanel[][];
  };

  // User Preferences
  selectedPanelTypeId: string;
  monthlyConsumptionKWh: number;
  optimizationMode: OptimizationMode;

  // Camera Control
  cameraFocusTarget: [number, number, number] | null;
  cameraPositionTarget: [number, number, number] | null;
  cameraResetTrigger: number;
  /** One-shot request to frame a freshly generated layout; the 3D camera consumes it. */
  roofFocusRequest: { buildingId: string; requestId: number } | null;
  clearRoofFocusRequest: () => void;

  // Guided Demo Flow
  isDemoPlaying: boolean;
  demoStep: number;

  // Financial & Currency Configuration (Phase 2 & Priority 2)
  currency: CurrencyCode;
  customElectricityTariff: number | null;
  customCostPerKW: number | null;
  customBaseCost: number | null;
  customGridEmissionFactor: number | null;
  customExportCreditRatio: number | null;
  /** Prices typed in the currency that is not in use; they come back with it. */
  pricesSetAside: PricesSetAside | null;
  setCurrency: (c: CurrencyCode) => void;
  setCustomFinancials: (inputs: {
    tariff?: number | null;
    costPerKW?: number | null;
    baseCost?: number | null;
    emissionFactor?: number | null;
    exportCreditRatio?: number | null;
  }) => void;
  resetFinancialDefaults: () => void;
  /** Example loan terms for the installation; not saved with the project. */
  loanTerms: LoanTerms;
  setLoanTerms: (terms: Partial<LoanTerms>) => void;
  /** Example battery for a power cut; not saved with the project. */
  backupSettings: BackupSettings;
  setBackupSettings: (settings: Partial<BackupSettings>) => void;

  // Stable Derived State (Cached snapshots for React useSyncExternalStore)
  energyProfile: EnergyResult;
  financialResult: FinancialResult;
  environmentalResult: EnvironmentalResult;
  solarRecommendation: SolarRecommendation | null;

  // Actions
  selectBuilding: (id: string | null) => void;
  setHoveredBuilding: (id: string | null) => void;
  setLocation: (loc: Partial<LocationState>) => void;
  setCityPreset: (cityId: string) => void;
  setDate: (year: number, month: number, day: number) => void;
  setTimeOfDay: (time: number) => void;
  setHeatmapMode: (mode: HeatmapMode) => void;
  setSelectedMonth: (month: number) => void;
  setShowHeatmap: (show: boolean) => void;
  setShowShadows: (show: boolean) => void;
  setShowSunPath: (show: boolean) => void;
  setShowCompass: (show: boolean) => void;

  // Animation Playback Actions (FR-2.4)
  setPlayDay: (playing: boolean) => void;
  setPlayYear: (playing: boolean) => void;
  togglePlayDay: () => void;
  togglePlayYear: () => void;
  setPlaySpeed: (speed: number) => void;
  tickPlayDay: (deltaSeconds: number) => void;
  tickPlayYear: (deltaSeconds: number) => void;
  setSelectedPanelType: (panelId: string) => void;
  setMonthlyConsumption: (kwh: number) => void;
  setOptimizationMode: (mode: OptimizationMode) => void;
  runAnalysisForSelectedBuilding: () => Promise<void>;
  cancelAnalysis: () => void;
  /** Fetches NASA POWER climatology for a location (browser only; cached) and re-evaluates yields. */
  loadSolarResource: (latitude: number, longitude: number) => Promise<void>;
  /** Stores a NASA POWER result and re-evaluates panel yields if it matches the active analysis. */
  setSolarResource: (data: SolarResourceData) => void;
  /** Canonical yield context (analysis + weather correction) for the selected building. */
  getPanelYieldContext: () => PanelYieldContext | null;
  generateSolarLayout: () => Promise<void>;

  // Manual Placement Actions (FR-7)
  setPlacementMode: (mode: PlacementMode) => void;
  setSelectedPanelIds: (ids: string[]) => void;
  setPanelOrientation: (orientation: PanelOrientation) => void;
  togglePanelOrientation: () => void;
  rotatePanel: () => void;
  setShowBestSpots: (show: boolean) => void;
  updateGhostPosition: (rawX: number, rawZ: number) => void;
  clearGhostPanel: () => void;
  addPlacedPanel: (panel: PlacedPanel) => boolean;
  deleteSelectedPanels: () => void;
  clearAllPanels: () => void;
  setPlacedPanelsWithHistory: (panels: PlacedPanel[], changedIds?: ReadonlySet<string>) => void;
  undo: () => boolean;
  redo: () => boolean;
  suggestNextManualPanel: () => void;
  fillAreaManual: (bounds: PanelBounds) => void;
  convertAutoLayoutToManual: () => void;
  previewPanelMove: (id: string, localX: number, localZ: number) => {
    localX: number;
    localZ: number;
    isOrigin: boolean;
    validation: ValidationResult;
  } | null;
  movePanel: (id: string, newLocalX: number, newLocalZ: number) => boolean;

  resetToDefaultView: () => void;
  /** Selects the building the panels on screen belong to, after Reset view cleared the selection. Keeps the layout. */
  reselectBuilding: (id: string) => void;
  startDemoTour: () => void;
  stopDemoTour: () => void;

  // Project Persistence & Sharing (DDIA Durability)
  /** The current project as a versioned JSON document (see projectPersistence.ts). */
  exportProjectState: () => string;
  /** Validates a project document and applies it; returns false and changes nothing when it is refused. */
  importProjectState: (jsonStr: string) => boolean;
  /** A link to this plan, panels included, at `appUrl` (the plan goes in the #fragment). */
  buildShareLink: (appUrl: string) => Promise<string>;
  /** Opens a plan from a share link; keeps the current saved project as a backup first. False if unusable. */
  openSharedPlan: (code: string) => Promise<boolean>;
  /** Small, Medium and Full-roof systems for the analysed roof, priced like a real layout. Null before analysis. */
  buildSizeOptions: () => SizeOption[] | null;
  saveActiveProjectToStorage: () => void;
  restoreActiveProjectFromStorage: () => boolean;
  /** Applies an already validated project in one pass; panel estimates are recalculated, never read. */
  applyRestoredProject: (project: RestoredProject) => void;

  // Internal Accessor Helpers
  getSelectedBuilding: () => Building | undefined;
  getCurrentAnalysis: () => SolarAnalysisResult | undefined;
  getCurrentPanelType: () => PanelType;
  getEnergyProfile: () => EnergyResult;
  getFinancialResult: () => FinancialResult;
  getEnvironmentalResult: () => EnvironmentalResult;
  getSolarRecommendation: () => SolarRecommendation | null;
}

let globalFinancialConfig: {
  currency: CurrencyCode;
  customTariff: number | null;
  customCostPerKW: number | null;
  customBaseCost: number | null;
  customEmissionFactor: number | null;
  customExportCreditRatio: number | null;
  location: { latitude: number; longitude: number; timezone: string };
  loanTerms: LoanTerms;
  backupSettings: BackupSettings;
} = {
  currency: 'BDT',
  customTariff: null,
  customCostPerKW: null,
  customBaseCost: null,
  customEmissionFactor: null,
  customExportCreditRatio: null,
  loanTerms: {
    ratePercent: SIMULATION_ASSUMPTIONS.loanInterestRatePercent,
    years: SIMULATION_ASSUMPTIONS.loanTermYears,
    downPaymentPercent: SIMULATION_ASSUMPTIONS.loanDownPaymentPercent,
  },
  backupSettings: {
    batteryKWh: SIMULATION_ASSUMPTIONS.backupBatteryKWh,
    essentialLoadW: SIMULATION_ASSUMPTIONS.backupEssentialLoadW,
  },
  location: {
    latitude: DEFAULT_CITY.latitude,
    longitude: DEFAULT_CITY.longitude,
    timezone: DEFAULT_CITY.timezone,
  },
};

function computeDerivedSnapshots(
  buildings: readonly Building[],
  selectedBuildingId: string | null,
  analysisResults: Record<string, SolarAnalysisResult>,
  placedPanels: PlacedPanel[],
  selectedPanelTypeId: string,
  monthlyConsumptionKWh: number,
  optimizationMode: OptimizationMode,
  maxPossiblePanels: number,
  overrideCurrency?: CurrencyCode,
  overrideTariff?: number | null,
  overrideCostPerKW?: number | null,
  overrideBaseCost?: number | null,
  overrideEmissionFactor?: number | null,
  overrideExportCreditRatio?: number | null,
  overrideLocation?: { latitude: number; longitude: number; timezone: string }
) {
  const currency = overrideCurrency ?? globalFinancialConfig.currency;
  const customTariff = overrideTariff !== undefined ? overrideTariff : globalFinancialConfig.customTariff;
  const customCostPerKW = overrideCostPerKW !== undefined ? overrideCostPerKW : globalFinancialConfig.customCostPerKW;
  const customBaseCost = overrideBaseCost !== undefined ? overrideBaseCost : globalFinancialConfig.customBaseCost;
  const customEmissionFactor = overrideEmissionFactor !== undefined ? overrideEmissionFactor : globalFinancialConfig.customEmissionFactor;
  const customExportCreditRatio = overrideExportCreditRatio !== undefined ? overrideExportCreditRatio : globalFinancialConfig.customExportCreditRatio;
  const location = overrideLocation ?? globalFinancialConfig.location;

  const panelType = PANEL_TYPES.find((p) => p.id === selectedPanelTypeId) || PANEL_TYPES[0];
  const bldg = buildings.find((b) => b.id === selectedBuildingId);
  const analysis = selectedBuildingId ? analysisResults[selectedBuildingId] : undefined;

  const energyProfile = calculateEnergyProfile(monthlyConsumptionKWh, placedPanels, panelType);
  const financialResult = calculateFinancials(
    energyProfile.installedCapacityKW,
    energyProfile.panelCount,
    panelType,
    energyProfile.annualGenerationKWh,
    energyProfile.annualConsumptionKWh,
    {
      currency,
      customElectricityTariff: customTariff ?? undefined,
      customCostPerKW: customCostPerKW ?? undefined,
      customBaseCost: customBaseCost ?? undefined,
      customExportCreditRatio: customExportCreditRatio ?? undefined,
      monthlyGenerationKWh: energyProfile.monthlyGenerationKWh,
    }
  );

  // Example battery backup from the same yearly energy
  energyProfile.backup = energyProfile.panelCount > 0
    ? calculateBackup(energyProfile.annualGenerationKWh, globalFinancialConfig.backupSettings)
    : null;

  // Example loan against the same cost and first-year savings every screen reads
  financialResult.loan = energyProfile.panelCount > 0
    ? calculateLoan(financialResult.totalSystemCost, financialResult.annualSavings, globalFinancialConfig.loanTerms)
    : null;

  // Emission factor selection is dependent on GRID LOCATION, not display currency (Rule Priority 2.5)
  const isBangladeshGrid = location.timezone === 'Asia/Dhaka' ||
    (location.latitude >= 20.5 && location.latitude <= 26.7 && location.longitude >= 88.0 && location.longitude <= 92.7);

  const defaultEmissionFactor = isBangladeshGrid
    ? SIMULATION_ASSUMPTIONS.bangladeshGridEmissionFactorKgPerKWh
    : SIMULATION_ASSUMPTIONS.gridEmissionFactorKgPerKWh;
  // An emptied field stores 0, which means "use the local factor"
  const activeEmissionFactor = customEmissionFactor !== null && customEmissionFactor > 0 ? customEmissionFactor : defaultEmissionFactor;
  const isOwnFactor = customEmissionFactor !== null && customEmissionFactor > 0 && customEmissionFactor !== defaultEmissionFactor;
  const emissionSource = isOwnFactor
    ? CUSTOM_EMISSION_SOURCE
    : isBangladeshGrid
    ? 'DoE & SREDA Bangladesh National Grid Factor (2023, 2021–2023 reporting period): 0.620 kg CO2/kWh'
    : 'IEA Global Grid Average (2022): 0.420 kg CO2/kWh';

  const environmentalResult = calculateEmissions(
    energyProfile.annualGenerationKWh,
    activeEmissionFactor,
    emissionSource
  );

  let currentLang: 'en' | 'bn' = 'en';
  try {
    if (typeof window !== 'undefined' && window.localStorage?.getItem('roofray_language') === 'bn') currentLang = 'bn';
  } catch {
    // Storage blocked: reading it throws, which must not fail layout generation.
  }

  const solarRecommendation =
    bldg && analysis && placedPanels.length > 0
      ? generateSolarRecommendation(
          bldg,
          analysis,
          energyProfile,
          financialResult,
          environmentalResult,
          panelType,
          optimizationMode,
          maxPossiblePanels,
          placedPanels,
          currentLang
        )
      : null;

  return {
    energyProfile,
    financialResult,
    environmentalResult,
    solarRecommendation,
  };
}

let analysisWorker: Worker | null = null;
let currentWorkerAnalysisId: string | null = null;
// Monotonic counter so two analyses started in the same millisecond never share an id
let analysisSequence = 0;

/**
 * Test seam: injects a Worker-compatible object (or null to fall back to synchronous analysis).
 * Lets Node tests drive worker message ordering deterministically. Not used by the application.
 */
export function __setAnalysisWorkerForTests(worker: Worker | null): void {
  analysisWorker = worker;
  currentWorkerAnalysisId = null;
}

function getAnalysisWorker(): Worker | null {
  if (analysisWorker) return analysisWorker;
  if (typeof Worker === 'undefined') return null;
  if (!analysisWorker) {
    try {
      analysisWorker = new Worker(
        new URL('../simulation/analysis.worker.ts', import.meta.url),
        { type: 'module' }
      );
    } catch (e) {
      console.warn('Web Worker creation failed, falling back to sync execution:', e);
      analysisWorker = null;
    }
  }
  return analysisWorker;
}

// Ephemeral sub-day accumulator for smooth annual 365-day animation across frames
let annualDayAccumulator: number | null = null;
// True while a saved project is being applied (see applyRestoredProject).
let applyingSavedProject = false;

/** Where the camera looks when a building is selected. */
function getBuildingView(bldg: Building, buildings: readonly Building[]) {
  const target: [number, number, number] = [bldg.position[0], bldg.height, bldg.position[2]];
  const position: [number, number, number] = [
    bldg.position[0] - Math.max(18, bldg.width * 1.3),
    bldg.height + Math.max(16, bldg.height * 0.9),
    bldg.position[2] + Math.max(20, bldg.length * 1.3),
  ];
  return {
    cameraFocusTarget: target,
    cameraPositionTarget: getApexCameraPosition(bldg, buildings, { position, target }),
  };
}
// The demo tour's scheduled steps and sun-path animation, so stopping the demo cancels them all.
let demoTimeouts: ReturnType<typeof setTimeout>[] = [];
let demoInterval: ReturnType<typeof setInterval> | null = null;
// Changes with every start and stop, so a step still waiting for its work knows its demo is over.
let demoRun = 0;
function clearDemoSchedule() {
  demoRun++;
  demoTimeouts.forEach((id) => clearTimeout(id));
  demoTimeouts = [];
  if (demoInterval !== null) clearInterval(demoInterval);
  demoInterval = null;
}

export const useSolarStore = create<SolarStoreState>((set, get) => {
  const initialBuildings = COLONY_BUILDINGS;
  let initialTarget = initialBuildings[0]; // Apex Lofts default fallback

  if (typeof window !== 'undefined') {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const urlBldgId = urlParams.get('building');
      const savedBldgId = urlBldgId || window.localStorage?.getItem('roofray_selected_building_id');
      if (savedBldgId) {
        const found = initialBuildings.find((b) => b.id === savedBldgId);
        if (found) {
          initialTarget = found;
        }
      }
    } catch {
      // ignore storage access errors
    }
  }

  // Default geographical location
  const initialLocation: LocationState = {
    city: DEFAULT_CITY.name,
    country: DEFAULT_CITY.country,
    latitude: DEFAULT_CITY.latitude,
    longitude: DEFAULT_CITY.longitude,
    timezone: DEFAULT_CITY.timezone,
    northOffsetDeg: SIMULATION_ASSUMPTIONS.sceneNorthOffsetDeg,
  };

  // Default date and time: Summer Solstice at 13:00 local time
  const initialDateTime: DateTimeState = {
    year: 2026,
    month: 6,
    day: 21,
    timeDecimal: 13.0,
  };

  const initialSunState = calculateNOAASunPosition({
    latitude: initialLocation.latitude,
    longitude: initialLocation.longitude,
    date: { year: initialDateTime.year, month: initialDateTime.month, day: initialDateTime.day },
    time: initialDateTime.timeDecimal,
    timezone: initialLocation.timezone,
    northOffsetDeg: initialLocation.northOffsetDeg,
  });

  const initialLiveShading = computeLiveShadingForBuilding(
    initialTarget,
    initialBuildings,
    initialSunState.vectorToSun
  );

  const initialDerived = computeDerivedSnapshots(
    initialBuildings,
    initialTarget.id,
    {},
    [],
    PANEL_TYPES[0].id,
    initialTarget.defaultMonthlyKWh,
    'balanced',
    0
  );
  const initialCameraTarget: [number, number, number] = [0, 8, 5];
  const initialCameraPosition = getApexCameraPosition(initialTarget, initialBuildings, {
    position: [-54, 48, 62],
    target: initialCameraTarget,
  });

  // One panel size is offered. A saved layout of another size keeps it; anything new uses this one.
  const adoptOfferedPanelType = () => {
    if (get().selectedPanelTypeId !== PANEL_TYPES[0].id) get().setSelectedPanelType(PANEL_TYPES[0].id);
  };
  const adoptOfferedPanelTypeOnEmptyRoof = () => {
    if (get().placedPanels.length === 0) adoptOfferedPanelType();
  };

  return {
    buildings: initialBuildings,
    selectedBuildingId: initialTarget.id,
    hoveredBuildingId: null,

    // Astronomical & Geographic State
    location: initialLocation,
    dateTime: initialDateTime,
    sunState: initialSunState,
    heatmapMode: 'annual', // Live shading is shown only when asked for
    liveShading: initialLiveShading,

    showHeatmap: true,
    showShadows: true,
    showObstacles: true,
    // Off until asked for, and offered in Advanced only (sunPathVisible in uiMode.ts)
    showSunPath: false,
    showCompass: true,

    isPlayingDay: false,
    isPlayingYear: false,
    playSpeed: 1,

    // Initial lifecycle state
    analysisStatus: 'not_analyzed',
    analysisSuccessMessage: null,
    analysisErrorMessage: null,
    analysisStaleMessage: null,
    isAnalyzing: false,
    analysisResults: {},
    selectedMonth: 5, // June default (summer peak)
    annualAnalysisResult: null,
    annualAnalysisOutputs: {},
    solarResources: {},
    analysisProgress: 0,
    analysisExecutionTimeMs: null,

    layoutStatus: 'not_generated',
    layoutFeedback: null,
    needTargetShortfall: null,
    layoutErrorMessage: null,
    placedPanels: [],
    maxPossiblePanels: 0,

    // Manual Layout & Placement State (FR-7)
    placementMode: 'select',
    selectedPanelIds: [],
    panelOrientation: 'portrait',
    showBestSpots: false,
    bestSpotsList: [],
    ghostPanel: null,
    history: { past: [], future: [] },

    selectedPanelTypeId: PANEL_TYPES[0].id,
    monthlyConsumptionKWh: initialTarget.defaultMonthlyKWh,
    optimizationMode: 'balanced',

    cameraFocusTarget: initialCameraTarget,
    cameraPositionTarget: initialCameraPosition,
    cameraResetTrigger: 0,
    roofFocusRequest: null,
    clearRoofFocusRequest: () => set({ roofFocusRequest: null }),

    isDemoPlaying: false,
    demoStep: 0,

    // Financial & Currency state
    currency: 'BDT',
    customElectricityTariff: null,
    customCostPerKW: null,
    customBaseCost: null,
    customGridEmissionFactor: null,
    customExportCreditRatio: null,
    pricesSetAside: null,
    loanTerms: { ...globalFinancialConfig.loanTerms },
    backupSettings: { ...globalFinancialConfig.backupSettings },

    // Cached snapshots for React
    ...initialDerived,

    selectBuilding: (id: string | null) => {
      const state = get();
      if (currentWorkerAnalysisId) {
        get().cancelAnalysis();
      }

      if (typeof window !== 'undefined') {
        try {
          if (id) {
            window.localStorage?.setItem('roofray_selected_building_id', id);
          } else {
            window.localStorage?.removeItem('roofray_selected_building_id');
          }
        } catch {
          // ignore storage errors
        }
      }

      if (id === null) {
        set({
          selectedBuildingId: null,
          cameraFocusTarget: [0, 8, 5],
          cameraPositionTarget: [-54, 48, 62],
          liveShading: null,
          annualAnalysisResult: null,
        });
        return;
      }

      const bldg = state.buildings.find((b) => b.id === id);
      if (!bldg) return;

      // Leaving a generated layout: drop its panel colours and bring back the heatmap we hid.
      usePanelYieldView.getState().setEnabled(false);
      const restoreHeatmap = heatmapHiddenForYield;
      heatmapHiddenForYield = false;

      const tiltDeg = SIMULATION_ASSUMPTIONS.installedPanelTiltDeg;
      const azimuthDeg = getEquatorFacingAzimuthDeg(state.location.latitude);
      const cacheKey = getAnnualAnalysisCacheKey(
        bldg.id,
        state.location.latitude,
        state.location.longitude,
        tiltDeg,
        azimuthDeg,
        state.dateTime.year,
        state.location.timezone
      );
      const existingAnnual = state.annualAnalysisOutputs[cacheKey] || null;
      const existingAnalysis = state.analysisResults[bldg.id];
      const hasAnalysis = !!existingAnalysis || !!existingAnnual;

      const liveShading = computeLiveShadingForBuilding(bldg, state.buildings, state.sunState.vectorToSun);

      const derived = computeDerivedSnapshots(
        state.buildings,
        bldg.id,
        state.analysisResults,
        [],
        state.selectedPanelTypeId,
        bldg.defaultMonthlyKWh,
        state.optimizationMode,
        0
      );

      set({
        selectedBuildingId: bldg.id,
        monthlyConsumptionKWh: bldg.defaultMonthlyKWh,
        roofFocusRequest: null,
        ...(restoreHeatmap ? { showHeatmap: true } : {}),
        ...getBuildingView(bldg, state.buildings),
        liveShading,
        annualAnalysisResult: existingAnnual,
        analysisExecutionTimeMs: existingAnnual?.executionTimeMs ?? null,
        analysisStatus: hasAnalysis ? 'analyzed' : 'not_analyzed',
        analysisSuccessMessage: existingAnnual
          ? `Analysis active (${existingAnnual.executionTimeMs} ms) — ${Math.round((existingAnnual.recommendedArea / existingAnnual.totalRoofArea) * 100)}% viable.`
          : existingAnalysis
          ? `Analysis active — ${Math.round((existingAnalysis.recommendedInstallationArea / existingAnalysis.totalRoofArea) * 100)}% of the rooftop is viable.`
          : null,
        analysisErrorMessage: null,
        analysisStaleMessage: null,
        layoutStatus: 'not_generated',
        placedPanels: [],
        maxPossiblePanels: 0,
        layoutFeedback: null,
        needTargetShortfall: null,
        layoutErrorMessage: null,
        ...derived,
      });
    },

    setHoveredBuilding: (id: string | null) => set({ hoveredBuildingId: id }),

    setLocation: (locUpdate: Partial<LocationState>) => {
      const state = get();
      const updatedLocation: LocationState = {
        ...state.location,
        ...locUpdate,
      };

      const updatedSunState = calculateNOAASunPosition({
        latitude: updatedLocation.latitude,
        longitude: updatedLocation.longitude,
        date: { year: state.dateTime.year, month: state.dateTime.month, day: state.dateTime.day },
        time: state.dateTime.timeDecimal,
        timezone: updatedLocation.timezone,
        northOffsetDeg: updatedLocation.northOffsetDeg,
      });

      const currentBldg = state.getSelectedBuilding();
      const updatedLiveShading = currentBldg
        ? computeLiveShadingForBuilding(currentBldg, state.buildings, updatedSunState.vectorToSun)
        : null;

      // Location consistency (D1): when the effective analysis location changes, every placed
      // panel is re-evaluated with the canonical yield model for the NEW location. Estimates from
      // the previous location are never kept: without an analysis for the new location the
      // panels carry no estimate (excluded from totals) until the recalculation completes.
      let activeAnnual = state.annualAnalysisResult;
      let analysisResults = state.analysisResults;
      let placedPanels = state.placedPanels;
      let bestSpotsList = state.bestSpotsList;
      let analysisPatch: Partial<SolarStoreState> = {};
      let startRecalculation = false;
      let effectiveLocationChanged = false;
      if (currentBldg) {
        const tiltDeg = SIMULATION_ASSUMPTIONS.installedPanelTiltDeg;
        const cacheKeyFor = (loc: LocationState) =>
          getAnnualAnalysisCacheKey(
            currentBldg.id,
            loc.latitude,
            loc.longitude,
            tiltDeg,
            getEquatorFacingAzimuthDeg(loc.latitude),
            state.dateTime.year,
            loc.timezone
          );
        const cacheKey = cacheKeyFor(updatedLocation);
        effectiveLocationChanged = cacheKey !== cacheKeyFor(state.location);

        if (effectiveLocationChanged) {
          // Any in-flight analysis belongs to the previous location: supersede it.
          const worker = getAnalysisWorker();
          if (worker && currentWorkerAnalysisId) {
            worker.postMessage({ type: 'CANCEL', id: currentWorkerAnalysisId });
          }
          currentWorkerAnalysisId = null;

          activeAnnual = state.annualAnalysisOutputs[cacheKey] || null;
          if (activeAnnual) {
            const grid = getRoofGridForBuilding(currentBldg);
            analysisResults = {
              ...state.analysisResults,
              [currentBldg.id]: convertAnnualOutputToSolarAnalysisResult(activeAnnual, currentBldg, grid.cols, grid.rows),
            };
            analysisPatch = {
              analysisStatus: 'analyzed',
              isAnalyzing: false,
              analysisProgress: 100,
              analysisExecutionTimeMs: activeAnnual.executionTimeMs,
              analysisErrorMessage: null,
              analysisStaleMessage: null,
            };
          } else if (state.analysisStatus !== 'not_analyzed' || state.placedPanels.length > 0) {
            analysisPatch = {
              analysisStatus: 'stale',
              isAnalyzing: false,
              analysisProgress: 0,
              analysisStaleMessage: null,
            };
            // Recalculate automatically only when there are panels whose estimates must follow
            startRecalculation = state.placedPanels.length > 0;
          }

          const yieldContext = getYieldContextFromState({
            ...state,
            annualAnalysisResult: activeAnnual,
            selectedBuildingId: currentBldg.id,
          });
          placedPanels = applyCanonicalYields(state.placedPanels, yieldContext);
          if (state.showBestSpots) {
            bestSpotsList = getBestRemainingSpots(
              currentBldg,
              placedPanels,
              state.getCurrentPanelType(),
              state.panelOrientation,
              getRoofGridForBuilding(currentBldg).cells,
              yieldContext,
              updatedLiveShading?.cellShading,
              10
            );
          }
        }
      }

      // Update global location for location-dependent grid emission calculations
      globalFinancialConfig.location = {
        latitude: updatedLocation.latitude,
        longitude: updatedLocation.longitude,
        timezone: updatedLocation.timezone,
      };

      // Switch currency BEFORE computing derived results so the final snapshot is in the
      // currency that is actually active (previously the snapshot used the old currency).
      if (locUpdate.country === 'Bangladesh' && state.currency !== 'BDT') {
        get().setCurrency('BDT');
      } else if (locUpdate.country && locUpdate.country !== 'Bangladesh' && state.currency === 'BDT') {
        get().setCurrency('USD');
      }
      const activeCurrency = get().currency;

      const derived = computeDerivedSnapshots(
        state.buildings,
        state.selectedBuildingId,
        analysisResults,
        placedPanels,
        state.selectedPanelTypeId,
        state.monthlyConsumptionKWh,
        state.optimizationMode,
        state.maxPossiblePanels,
        activeCurrency,
        get().customElectricityTariff,
        get().customCostPerKW,
        get().customBaseCost,
        state.customGridEmissionFactor,
        state.customExportCreditRatio,
        globalFinancialConfig.location
      );

      set({
        location: updatedLocation,
        sunState: updatedSunState,
        liveShading: updatedLiveShading,
        annualAnalysisResult: activeAnnual,
        analysisResults,
        placedPanels,
        bestSpotsList,
        ...(effectiveLocationChanged && state.layoutStatus === 'generated' ? { layoutStatus: 'outdated' as const } : {}),
        ...analysisPatch,
        ...derived,
      });

      // A restored project loads its weather data once the workspace opens, not on the landing page.
      if (effectiveLocationChanged && !applyingSavedProject) {
        void get().loadSolarResource(updatedLocation.latitude, updatedLocation.longitude);
      }
      if (startRecalculation) {
        void get().runAnalysisForSelectedBuilding();
      }
    },

    setCityPreset: (cityId: string) => {
      const preset = CITY_PRESETS.find((c) => c.id === cityId);
      if (!preset) return;

      get().setLocation({
        city: preset.name,
        country: preset.country,
        latitude: preset.latitude,
        longitude: preset.longitude,
        timezone: preset.timezone,
      });

      if (preset.country === 'Bangladesh') {
        if (get().currency !== 'BDT') {
          get().setCurrency('BDT');
        }
      } else {
        if (get().currency === 'BDT') {
          get().setCurrency('USD');
        }
      }
    },

    setCurrency: (c: CurrencyCode) => {
      const state = get();
      let prices = { tariffPerKWh: state.customElectricityTariff, costPerKW: state.customCostPerKW, baseCost: state.customBaseCost };
      let pricesSetAside = state.pricesSetAside;
      if (c !== state.currency) {
        // A typed price means nothing in another currency: it waits for its own one to return.
        const typed = Object.values(prices).some((price) => price !== null);
        const returning = state.pricesSetAside?.currency === c ? state.pricesSetAside : null;
        pricesSetAside = typed ? { currency: state.currency, ...prices } : null;
        prices = {
          tariffPerKWh: returning?.tariffPerKWh ?? null,
          costPerKW: returning?.costPerKW ?? null,
          baseCost: returning?.baseCost ?? null,
        };
      }
      globalFinancialConfig.currency = c;
      globalFinancialConfig.customTariff = prices.tariffPerKWh;
      globalFinancialConfig.customCostPerKW = prices.costPerKW;
      globalFinancialConfig.customBaseCost = prices.baseCost;
      const derived = computeDerivedSnapshots(
        state.buildings,
        state.selectedBuildingId,
        state.analysisResults,
        state.placedPanels,
        state.selectedPanelTypeId,
        state.monthlyConsumptionKWh,
        state.optimizationMode,
        state.maxPossiblePanels,
        c,
        prices.tariffPerKWh,
        prices.costPerKW,
        prices.baseCost,
        state.customGridEmissionFactor,
        state.customExportCreditRatio
      );
      set({
        currency: c,
        customElectricityTariff: prices.tariffPerKWh,
        customCostPerKW: prices.costPerKW,
        customBaseCost: prices.baseCost,
        pricesSetAside,
        ...derived,
      });
    },

    setCustomFinancials: (inputs) => {
      const state = get();
      const updatedTariff = inputs.tariff !== undefined ? inputs.tariff : state.customElectricityTariff;
      const updatedCostPerKW = inputs.costPerKW !== undefined ? inputs.costPerKW : state.customCostPerKW;
      const updatedBaseCost = inputs.baseCost !== undefined ? inputs.baseCost : state.customBaseCost;
      const updatedEmissionFactor = inputs.emissionFactor !== undefined ? inputs.emissionFactor : state.customGridEmissionFactor;
      const updatedExportCreditRatio = inputs.exportCreditRatio !== undefined ? inputs.exportCreditRatio : state.customExportCreditRatio;

      globalFinancialConfig.customTariff = updatedTariff;
      globalFinancialConfig.customCostPerKW = updatedCostPerKW;
      globalFinancialConfig.customBaseCost = updatedBaseCost;
      globalFinancialConfig.customEmissionFactor = updatedEmissionFactor;
      globalFinancialConfig.customExportCreditRatio = updatedExportCreditRatio;

      const derived = computeDerivedSnapshots(
        state.buildings,
        state.selectedBuildingId,
        state.analysisResults,
        state.placedPanels,
        state.selectedPanelTypeId,
        state.monthlyConsumptionKWh,
        state.optimizationMode,
        state.maxPossiblePanels,
        state.currency,
        updatedTariff,
        updatedCostPerKW,
        updatedBaseCost,
        updatedEmissionFactor,
        updatedExportCreditRatio
      );
      set({
        customElectricityTariff: updatedTariff,
        customCostPerKW: updatedCostPerKW,
        customBaseCost: updatedBaseCost,
        customGridEmissionFactor: updatedEmissionFactor,
        customExportCreditRatio: updatedExportCreditRatio,
        ...derived,
      });
    },

    resetFinancialDefaults: () => {
      globalFinancialConfig.customTariff = null;
      globalFinancialConfig.customCostPerKW = null;
      globalFinancialConfig.customBaseCost = null;
      globalFinancialConfig.customEmissionFactor = null;
      globalFinancialConfig.customExportCreditRatio = null;

      const state = get();
      const derived = computeDerivedSnapshots(
        state.buildings,
        state.selectedBuildingId,
        state.analysisResults,
        state.placedPanels,
        state.selectedPanelTypeId,
        state.monthlyConsumptionKWh,
        state.optimizationMode,
        state.maxPossiblePanels,
        state.currency,
        null,
        null,
        null,
        null,
        null
      );
      set({
        customElectricityTariff: null,
        customCostPerKW: null,
        customBaseCost: null,
        customGridEmissionFactor: null,
        customExportCreditRatio: null,
        pricesSetAside: null,
        ...derived,
      });
    },

    setLoanTerms: (terms) => {
      const clean = (v: number | undefined, max: number) => (v === undefined || !Number.isFinite(v) ? undefined : Math.min(max, Math.max(0, v)));
      const next: LoanTerms = {
        ratePercent: clean(terms.ratePercent, 40) ?? globalFinancialConfig.loanTerms.ratePercent,
        years: clean(terms.years, 30) ?? globalFinancialConfig.loanTerms.years,
        downPaymentPercent: clean(terms.downPaymentPercent, 100) ?? globalFinancialConfig.loanTerms.downPaymentPercent,
      };
      globalFinancialConfig.loanTerms = next;
      const state = get();
      set({
        loanTerms: { ...next },
        ...computeDerivedSnapshots(
          state.buildings,
          state.selectedBuildingId,
          state.analysisResults,
          state.placedPanels,
          state.selectedPanelTypeId,
          state.monthlyConsumptionKWh,
          state.optimizationMode,
          state.maxPossiblePanels,
          state.currency
        ),
      });
    },

    setBackupSettings: (settings) => {
      const clean = (v: number | undefined, max: number) => (v === undefined || !Number.isFinite(v) ? undefined : Math.min(max, Math.max(0, v)));
      const next: BackupSettings = {
        batteryKWh: clean(settings.batteryKWh, 100) ?? globalFinancialConfig.backupSettings.batteryKWh,
        essentialLoadW: clean(settings.essentialLoadW, 20000) ?? globalFinancialConfig.backupSettings.essentialLoadW,
      };
      globalFinancialConfig.backupSettings = next;
      const state = get();
      set({
        backupSettings: { ...next },
        ...computeDerivedSnapshots(
          state.buildings,
          state.selectedBuildingId,
          state.analysisResults,
          state.placedPanels,
          state.selectedPanelTypeId,
          state.monthlyConsumptionKWh,
          state.optimizationMode,
          state.maxPossiblePanels,
          state.currency
        ),
      });
    },

    setDate: (year: number, month: number, day: number) => {
      const state = get();
      if (!state.isPlayingYear) {
        annualDayAccumulator = null;
      }
      const updatedDateTime: DateTimeState = {
        ...state.dateTime,
        year,
        month,
        day,
      };

      const updatedSunState = calculateNOAASunPosition({
        latitude: state.location.latitude,
        longitude: state.location.longitude,
        date: { year, month, day },
        time: updatedDateTime.timeDecimal,
        timezone: state.location.timezone,
        northOffsetDeg: state.location.northOffsetDeg,
      });

      const currentBldg = state.getSelectedBuilding();
      const updatedLiveShading = currentBldg
        ? computeLiveShadingForBuilding(currentBldg, state.buildings, updatedSunState.vectorToSun)
        : null;

      set({
        dateTime: updatedDateTime,
        sunState: updatedSunState,
        liveShading: updatedLiveShading,
      });
    },

    setTimeOfDay: (time: number) => {
      const state = get();
      const clampedTime = Math.max(0, Math.min(24, time));
      const updatedDateTime: DateTimeState = {
        ...state.dateTime,
        timeDecimal: clampedTime,
      };

      const updatedSunState = calculateNOAASunPosition({
        latitude: state.location.latitude,
        longitude: state.location.longitude,
        date: { year: state.dateTime.year, month: state.dateTime.month, day: state.dateTime.day },
        time: clampedTime,
        timezone: state.location.timezone,
        northOffsetDeg: state.location.northOffsetDeg,
      });

      const currentBldg = state.getSelectedBuilding();
      const updatedLiveShading = currentBldg
        ? computeLiveShadingForBuilding(currentBldg, state.buildings, updatedSunState.vectorToSun)
        : null;

      set({
        dateTime: updatedDateTime,
        sunState: updatedSunState,
        liveShading: updatedLiveShading,
      });
    },

    setHeatmapMode: (mode: HeatmapMode) => {
      // Asking for a heatmap view while panel colours cover the roof brings the heatmap back.
      set({ heatmapMode: mode, ...(usePanelYieldView.getState().enabled ? { showHeatmap: true } : {}) });
      const state = get();
      if ((mode === 'annual' || mode === 'monthly') && !state.annualAnalysisResult && state.analysisStatus !== 'analyzing') {
        get().runAnalysisForSelectedBuilding();
      }
    },

    setSelectedMonth: (month: number) => {
      set({ selectedMonth: Math.max(0, Math.min(11, month)) });
    },

    setShowHeatmap: (show: boolean) => set({ showHeatmap: show }),

    setShowShadows: (show: boolean) => set({ showShadows: show }),

    setShowSunPath: (show: boolean) => set({ showSunPath: show }),

    setShowCompass: (show: boolean) => set({ showCompass: show }),

    setPlayDay: (playing: boolean) => {
      set({ isPlayingDay: playing, ...(playing ? { isPlayingYear: false } : {}) });
    },

    setPlayYear: (playing: boolean) => {
      if (!playing) annualDayAccumulator = null;
      set({ isPlayingYear: playing, ...(playing ? { isPlayingDay: false } : {}) });
    },

    togglePlayDay: () => {
      const state = get();
      const next = !state.isPlayingDay;
      if (next) annualDayAccumulator = null;
      set({ isPlayingDay: next, ...(next ? { isPlayingYear: false } : {}) });
    },

    togglePlayYear: () => {
      const state = get();
      const next = !state.isPlayingYear;
      if (!next) annualDayAccumulator = null;
      set({ isPlayingYear: next, ...(next ? { isPlayingDay: false } : {}) });
    },

    setPlaySpeed: (speed: number) => {
      set({ playSpeed: Math.max(0.25, Math.min(10, speed)) });
    },

    tickPlayDay: (deltaSeconds: number) => {
      const state = get();
      if (!state.isPlayingDay) return;
      // Advance diurnal time: 1.5 wall-clock hours per second at 1x speed (24h loop in 16s)
      const hoursToAdd = deltaSeconds * 1.5 * state.playSpeed;
      const newTime = (state.dateTime.timeDecimal + hoursToAdd) % 24;
      state.setTimeOfDay(newTime);
    },

    tickPlayYear: (deltaSeconds: number) => {
      const state = get();
      if (!state.isPlayingYear) {
        annualDayAccumulator = null;
        return;
      }

      // Initialize sub-day accumulator on first frame from active calendar date
      if (annualDayAccumulator === null) {
        const startOfYearMs = new Date(state.dateTime.year, 0, 1).getTime();
        const currentMs = new Date(state.dateTime.year, state.dateTime.month - 1, state.dateTime.day).getTime();
        annualDayAccumulator = Math.round((currentMs - startOfYearMs) / 86400000);
      }

      // Advance annual date: ~24.3 days per second at 1x speed (365 days in ~15s)
      const daysToAdd = deltaSeconds * 24.3 * state.playSpeed;
      annualDayAccumulator = (annualDayAccumulator + daysToAdd) % 365;
      if (annualDayAccumulator < 0) annualDayAccumulator += 365;

      const startOfYearMs = new Date(state.dateTime.year, 0, 1).getTime();
      const nextDate = new Date(startOfYearMs + annualDayAccumulator * 86400000);
      const nextMonth = nextDate.getMonth() + 1;
      const nextDay = nextDate.getDate();

      // Only trigger state.setDate if calendar month or day advances
      if (nextMonth !== state.dateTime.month || nextDay !== state.dateTime.day) {
        state.setDate(state.dateTime.year, nextMonth, nextDay);
      }
    },

    setSelectedPanelType: (panelId: string) => {
      const state = get();
      const derived = computeDerivedSnapshots(
        state.buildings,
        state.selectedBuildingId,
        state.analysisResults,
        state.placedPanels,
        panelId,
        state.monthlyConsumptionKWh,
        state.optimizationMode,
        state.maxPossiblePanels
      );
      set({
        selectedPanelTypeId: panelId,
        layoutStatus: state.layoutStatus === 'generated' ? 'outdated' : state.layoutStatus,
        layoutFeedback: null,
        needTargetShortfall: null,
        ...derived,
      });
    },

    setMonthlyConsumption: (kwh: number) => {
      const state = get();
      const targetKWh = Math.max(100, Math.min(25000, kwh));
      const derived = computeDerivedSnapshots(
        state.buildings,
        state.selectedBuildingId,
        state.analysisResults,
        state.placedPanels,
        state.selectedPanelTypeId,
        targetKWh,
        state.optimizationMode,
        state.maxPossiblePanels
      );
      set({
        monthlyConsumptionKWh: targetKWh,
        layoutStatus: state.layoutStatus === 'generated' ? 'outdated' : state.layoutStatus,
        layoutFeedback: null,
        needTargetShortfall: null,
        ...derived,
      });
    },

    setOptimizationMode: (mode: OptimizationMode) => {
      const state = get();
      const derived = computeDerivedSnapshots(
        state.buildings,
        state.selectedBuildingId,
        state.analysisResults,
        state.placedPanels,
        state.selectedPanelTypeId,
        state.monthlyConsumptionKWh,
        mode,
        state.maxPossiblePanels
      );
      set({
        optimizationMode: mode,
        layoutStatus: state.layoutStatus === 'generated' ? 'outdated' : state.layoutStatus,
        layoutFeedback: null,
        needTargetShortfall: null,
        ...derived,
      });
    },

    runAnalysisForSelectedBuilding: async () => {
      const state = get();
      const bldg = state.getSelectedBuilding();
      if (!bldg) return;

      if (get().analysisStatus === 'analyzing') return;

      const grid = getRoofGridForBuilding(bldg);
      const { latitude, longitude, timezone } = state.location;
      const year = state.dateTime.year;
      // Run the irradiance analysis at the tilt the panels are actually placed at, so the
      // per-cell POA used by the yield model describes the installed panels (equator-facing).
      const tiltDeg = SIMULATION_ASSUMPTIONS.installedPanelTiltDeg;
      const azimuthDeg = getEquatorFacingAzimuthDeg(latitude);
      void get().loadSolarResource(latitude, longitude);

      // Check cache first
      const cacheKey = getAnnualAnalysisCacheKey(bldg.id, latitude, longitude, tiltDeg, azimuthDeg, year, timezone);
      const existing = state.annualAnalysisOutputs[cacheKey];
      if (existing) {
        const legacyAnalysis = convertAnnualOutputToSolarAnalysisResult(existing, bldg, grid.cols, grid.rows);
        const updatedAnalysisResults = { ...get().analysisResults, [bldg.id]: legacyAnalysis };
        const reevaluatedPanels = applyCanonicalYields(
          get().placedPanels,
          getYieldContextFromState({ ...get(), annualAnalysisResult: existing, selectedBuildingId: bldg.id })
        );
        const derived = computeDerivedSnapshots(
          get().buildings,
          bldg.id,
          updatedAnalysisResults,
          reevaluatedPanels,
          get().selectedPanelTypeId,
          get().monthlyConsumptionKWh,
          get().optimizationMode,
          get().maxPossiblePanels
        );
        set({
          annualAnalysisResult: existing,
          placedPanels: reevaluatedPanels,
          analysisProgress: 100,
          isAnalyzing: false,
          analysisStatus: 'analyzed',
          analysisExecutionTimeMs: existing.executionTimeMs,
          analysisResults: updatedAnalysisResults,
          analysisSuccessMessage: `Cached annual analysis loaded (${existing.executionTimeMs} ms) — ${Math.round((existing.recommendedArea / existing.totalRoofArea) * 100)}% viable.`,
          showHeatmap: true,
          ...derived,
        });
        return;
      }

      set({
        isAnalyzing: true,
        analysisStatus: 'analyzing',
        analysisProgress: 0,
        analysisErrorMessage: null,
        analysisSuccessMessage: null,
        analysisStaleMessage: null,
      });

      const analysisId = `analysis_${bldg.id}_${Date.now()}_${++analysisSequence}`;
      currentWorkerAnalysisId = analysisId;

      const worker = getAnalysisWorker();

      if (worker) {
        return new Promise<void>((resolve) => {
          const handleMessage = (e: MessageEvent) => {
            const data = e.data;
            if (!data || data.id !== analysisId) return;

            if (data.type === 'PROGRESS') {
              if (currentWorkerAnalysisId === analysisId) set({ analysisProgress: data.progress });
            } else if (data.type === 'COMPLETE') {
              worker.removeEventListener('message', handleMessage);
              const output: AnnualAnalysisOutput = data.output;
              const currentBldg = get().getSelectedBuilding();
              const nowLoc = get().location;
              const isCurrentRequest =
                currentWorkerAnalysisId === analysisId &&
                !!currentBldg &&
                currentBldg.id === bldg.id &&
                getAnnualAnalysisCacheKey(
                  currentBldg.id,
                  nowLoc.latitude,
                  nowLoc.longitude,
                  SIMULATION_ASSUMPTIONS.installedPanelTiltDeg,
                  getEquatorFacingAzimuthDeg(nowLoc.latitude),
                  get().dateTime.year,
                  nowLoc.timezone
                ) === cacheKey;
              if (!isCurrentRequest) {
                // Superseded (location/building changed or a newer analysis started): keep the
                // result only as a cache entry for its own location; never apply it as current.
                set({ annualAnalysisOutputs: { ...get().annualAnalysisOutputs, [cacheKey]: output } });
                resolve();
                return;
              }
              currentWorkerAnalysisId = null;

              const legacyAnalysis = convertAnnualOutputToSolarAnalysisResult(output, currentBldg, grid.cols, grid.rows);
              const updatedOutputs = { ...get().annualAnalysisOutputs, [cacheKey]: output };
              const updatedAnalysisResults = { ...get().analysisResults, [currentBldg.id]: legacyAnalysis };
              const reevaluatedPanels = applyCanonicalYields(
                get().placedPanels,
                getYieldContextFromState({ ...get(), annualAnalysisResult: output, selectedBuildingId: currentBldg.id })
              );

              const derived = computeDerivedSnapshots(
                get().buildings,
                currentBldg.id,
                updatedAnalysisResults,
                reevaluatedPanels,
                get().selectedPanelTypeId,
                get().monthlyConsumptionKWh,
                get().optimizationMode,
                get().maxPossiblePanels
              );

              set({
                isAnalyzing: false,
                analysisStatus: 'analyzed',
                analysisProgress: 100,
                annualAnalysisResult: output,
                annualAnalysisOutputs: updatedOutputs,
                placedPanels: reevaluatedPanels,
                analysisResults: updatedAnalysisResults,
                analysisExecutionTimeMs: output.executionTimeMs,
                showHeatmap: true,
                analysisSuccessMessage: `Analysis completed in ${output.executionTimeMs} ms — ${Math.round((output.recommendedArea / output.totalRoofArea) * 100)}% viable (${output.averageAnnualKWhPerM2} kWh/m²/yr clear-sky).`,
                analysisErrorMessage: null,
                layoutStatus: get().layoutStatus === 'generated' ? 'outdated' : get().layoutStatus,
                ...derived,
              });
              resolve();
            } else if (data.type === 'CANCELLED') {
              worker.removeEventListener('message', handleMessage);
              // A superseded request must not reset the status of the request that replaced it
              if (currentWorkerAnalysisId === analysisId) {
                currentWorkerAnalysisId = null;
                set({ isAnalyzing: false, analysisStatus: 'not_analyzed', analysisProgress: 0 });
              }
              resolve();
            } else if (data.type === 'ERROR') {
              worker.removeEventListener('message', handleMessage);
              if (currentWorkerAnalysisId !== analysisId) {
                resolve();
                return;
              }
              currentWorkerAnalysisId = null;
              set({
                isAnalyzing: false,
                analysisStatus: 'not_analyzed',
                analysisProgress: 0,
                analysisErrorMessage: data.error || 'Annual solar analysis failed',
              });
              resolve();
            }
          };

          worker.addEventListener('message', handleMessage);
          worker.postMessage({
            type: 'START',
            id: analysisId,
            params: {
              targetBuilding: bldg,
              allBuildings: get().buildings,
              cells: grid.cells,
              latitude,
              longitude,
              timezone,
              panelTiltDeg: tiltDeg,
              panelAzimuthDeg: azimuthDeg,
              year,
            },
          });
        });
      } else {
        // Synchronous fallback (e.g. Node / testing environments)
        try {
          const output = runAnnualAnalysisSync({
            targetBuilding: bldg,
            allBuildings: get().buildings,
            cells: grid.cells,
            latitude,
            longitude,
            timezone,
            panelTiltDeg: tiltDeg,
            panelAzimuthDeg: azimuthDeg,
            year,
            onProgress: (progress) => set({ analysisProgress: progress }),
          });

          const legacyAnalysis = convertAnnualOutputToSolarAnalysisResult(output, bldg, grid.cols, grid.rows);
          const updatedOutputs = { ...get().annualAnalysisOutputs, [cacheKey]: output };
          const updatedAnalysisResults = { ...get().analysisResults, [bldg.id]: legacyAnalysis };
          const reevaluatedPanels = applyCanonicalYields(
            get().placedPanels,
            getYieldContextFromState({ ...get(), annualAnalysisResult: output, selectedBuildingId: bldg.id })
          );

          const derived = computeDerivedSnapshots(
            get().buildings,
            bldg.id,
            updatedAnalysisResults,
            reevaluatedPanels,
            get().selectedPanelTypeId,
            get().monthlyConsumptionKWh,
            get().optimizationMode,
            get().maxPossiblePanels
          );

          set({
            isAnalyzing: false,
            analysisStatus: 'analyzed',
            analysisProgress: 100,
            annualAnalysisResult: output,
            annualAnalysisOutputs: updatedOutputs,
            placedPanels: reevaluatedPanels,
            analysisResults: updatedAnalysisResults,
            analysisExecutionTimeMs: output.executionTimeMs,
            showHeatmap: true,
            analysisSuccessMessage: `Analysis completed in ${output.executionTimeMs} ms — ${Math.round((output.recommendedArea / output.totalRoofArea) * 100)}% viable (${output.averageAnnualKWhPerM2} kWh/m²/yr clear-sky).`,
            analysisErrorMessage: null,
            layoutStatus: get().layoutStatus === 'generated' ? 'outdated' : get().layoutStatus,
            ...derived,
          });
        } catch (err: unknown) {
          set({
            isAnalyzing: false,
            analysisStatus: 'not_analyzed',
            analysisProgress: 0,
            analysisErrorMessage: err instanceof Error ? err.message : 'Solar analysis failed.',
          });
        }
      }
    },

    cancelAnalysis: () => {
      const worker = getAnalysisWorker();
      if (worker && currentWorkerAnalysisId) {
        worker.postMessage({ type: 'CANCEL', id: currentWorkerAnalysisId });
      }
      currentWorkerAnalysisId = null;
      set({
        isAnalyzing: false,
        analysisStatus: 'not_analyzed',
        analysisProgress: 0,
      });
    },

    loadSolarResource: async (latitude: number, longitude: number) => {
      // Network access happens only in the browser runtime; Node tests inject data with setSolarResource.
      if (typeof window === 'undefined') return;
      const key = getSolarResourceKey(latitude, longitude);
      const existing = get().solarResources[key];
      if (existing && existing.available) return;
      const inFlight = solarResourceRequests.get(key);
      if (inFlight) return inFlight;
      const request = fetchNasaSolarResource(latitude, longitude)
        .then((data) => get().setSolarResource(data))
        .catch(() => undefined)
        .finally(() => {
          solarResourceRequests.delete(key);
        });
      solarResourceRequests.set(key, request);
      return request;
    },

    setSolarResource: (data: SolarResourceData) => {
      const key = getSolarResourceKey(data.latitude, data.longitude);
      const solarResources = { ...get().solarResources, [key]: data };
      const state = get();
      const ctx = getYieldContextFromState({ ...state, solarResources });
      const placedPanels = applyCanonicalYields(state.placedPanels, ctx);
      const derived = computeDerivedSnapshots(
        state.buildings,
        state.selectedBuildingId,
        state.analysisResults,
        placedPanels,
        state.selectedPanelTypeId,
        state.monthlyConsumptionKWh,
        state.optimizationMode,
        state.maxPossiblePanels
      );
      set({ solarResources, placedPanels, ...derived });
    },

    getPanelYieldContext: () => getYieldContextFromState(get()),

    generateSolarLayout: async () => {
      const state = get();
      const bldg = state.getSelectedBuilding();
      const analysis = state.getCurrentAnalysis();

      if (!bldg) return;

      if (!analysis || state.analysisStatus !== 'analyzed') {
        set({
          layoutErrorMessage: 'Analyze the rooftop before generating a solar layout.',
        });
        return;
      }

      if (get().layoutStatus === 'generating') return;

      set({
        layoutStatus: 'generating',
        layoutErrorMessage: null,
        layoutFeedback: null,
        needTargetShortfall: null,
      });

      try {
        await new Promise((resolve) => setTimeout(resolve, 400));

        const currentBldg = get().getSelectedBuilding();
        const currentAnalysis = get().getCurrentAnalysis();
        const currentPanel = get().getCurrentPanelType();
        const currentState = get();

        if (!currentBldg || !currentAnalysis) return;

        const yieldContext = getYieldContextFromState(currentState);
        if (!yieldContext) {
          throw new Error('Annual solar analysis for this building is required to estimate panel yield.');
        }

        const opt = runOptimization(
          currentBldg,
          currentAnalysis,
          currentPanel,
          currentState.monthlyConsumptionKWh,
          currentState.optimizationMode,
          yieldContext
        );

        const panelCount = opt.placedPanels.length;
        const installedKW = Math.round((panelCount * currentPanel.wattage) / 10) / 100;

        const derived = computeDerivedSnapshots(
          currentState.buildings,
          currentState.selectedBuildingId,
          currentState.analysisResults,
          opt.placedPanels,
          currentState.selectedPanelTypeId,
          currentState.monthlyConsumptionKWh,
          currentState.optimizationMode,
          opt.maxPossiblePanels
        );

        // Show the panels' own yield colours (the roof heatmap shares that palette, so it is
        // hidden) and ask the camera to frame the roof. Nothing to show means neither happens.
        const hasYield = opt.placedPanels.some((p) => (p.annualKWh ?? 0) > 0);
        if (hasYield && get().showHeatmap) heatmapHiddenForYield = true;
        usePanelYieldView.getState().setEnabled(hasYield);
        const restoreHeatmap = !hasYield && heatmapHiddenForYield;
        if (restoreHeatmap) heatmapHiddenForYield = false;

        set({
          ...(hasYield ? { showHeatmap: false } : restoreHeatmap ? { showHeatmap: true } : {}),
          roofFocusRequest: panelCount > 0 ? { buildingId: currentBldg.id, requestId: ++roofFocusSequence } : null,
          placedPanels: opt.placedPanels,
          maxPossiblePanels: opt.maxPossiblePanels,
          layoutStatus: 'generated',
          layoutFeedback: `Layout generated — ${panelCount} panels, ${installedKW} kW system.`,
          needTargetShortfall:
            opt.targetStatus === 'exceeds_roof_capacity' && opt.targetAnnualKWh !== undefined
              ? { targetAnnualKWh: opt.targetAnnualKWh, projectedAnnualKWh: opt.projectedAnnualKWh }
              : null,
          layoutErrorMessage: null,
          ...derived,
        });
      } catch (err: unknown) {
        console.error('Solar layout generation failed:', err);
        set({
          layoutStatus: 'not_generated',
          layoutErrorMessage: err instanceof Error ? err.message : 'Layout generation failed.',
        });
      }
    },

    // Manual Placement Actions (FR-7)
    setPlacementMode: (mode: PlacementMode) => {
      set((state) => ({
        placementMode: mode,
        ghostPanel: mode === 'place' ? state.ghostPanel : null,
        selectedPanelIds: mode === 'select' ? state.selectedPanelIds : [],
      }));
    },

    setSelectedPanelIds: (ids: string[]) => {
      set({ selectedPanelIds: ids });
    },

    setPanelOrientation: (orientation: PanelOrientation) => {
      const state = get();
      if (state.panelOrientation === orientation) return;
      set({ panelOrientation: orientation });
      if (state.ghostPanel) {
        state.updateGhostPosition(state.ghostPanel.localX, state.ghostPanel.localZ);
      }
    },

    togglePanelOrientation: () => {
      const current = get().panelOrientation;
      get().setPanelOrientation(current === 'portrait' ? 'landscape' : 'portrait');
    },

    rotatePanel: () => {
      const state = get();
      const building = state.getSelectedBuilding();
      const selected = new Set(state.selectedPanelIds);
      if (!building || !state.placedPanels.some((panel) => selected.has(panel.id))) {
        state.togglePanelOrientation();
        return;
      }

      const panels = state.placedPanels.map((panel): PlacedPanel => selected.has(panel.id)
        ? {
            ...panel,
            orientation: panel.orientation === 'portrait' ? 'landscape' : 'portrait',
            width: panel.length,
            length: panel.width,
          }
        : panel);
      const cells = getRoofGridForBuilding(building).cells;
      const context = getYieldContextFromState(state);
      const liveShadingCells = state.liveShading?.cellShading;
      // Check the final footprints together before recording the selection as one undo step.
      for (const [index, panel] of panels.entries()) {
        if (!selected.has(panel.id)) continue;
        const validation = validatePanelPlacement(panel, building, panels, cells, context, liveShadingCells);
        if (!validation.isValid) return;
        panels[index] = { ...panel, exposureScore: validation.exposureScore };
      }
      state.setPlacedPanelsWithHistory(panels, selected);
    },

    setShowBestSpots: (show: boolean) => {
      if (!show) {
        set({ showBestSpots: false, bestSpotsList: [] });
        return;
      }
      const state = get();
      const bldg = state.getSelectedBuilding();
      const panelType = state.getCurrentPanelType();
      if (!bldg) {
        set({ showBestSpots: true, bestSpotsList: [] });
        return;
      }
      const cells = getRoofGridForBuilding(bldg).cells;
      const liveShadingCells = state.liveShading?.cellShading;
      const spots = getBestRemainingSpots(
        bldg,
        state.placedPanels,
        panelType,
        state.panelOrientation,
        cells,
        getYieldContextFromState(state),
        liveShadingCells,
        10
      );
      set({ showBestSpots: true, bestSpotsList: spots });
    },

    updateGhostPosition: (rawX: number, rawZ: number) => {
      adoptOfferedPanelTypeOnEmptyRoof();
      const state = get();
      const bldg = state.getSelectedBuilding();
      const panelType = state.getCurrentPanelType();
      if (!bldg) {
        set({ ghostPanel: null });
        return;
      }

      const snappedX = snapToGrid(rawX);
      const snappedZ = snapToGrid(rawZ);
      const width = state.panelOrientation === 'portrait' ? panelType.width : panelType.length;
      const length = state.panelOrientation === 'portrait' ? panelType.length : panelType.width;
      const cells = getRoofGridForBuilding(bldg).cells;
      const liveShadingCells = state.liveShading?.cellShading;

      const validation = validatePanelPlacement(
        { localX: snappedX, localZ: snappedZ, width, length, ratedPowerW: panelType.wattage },
        bldg,
        state.placedPanels,
        cells,
        getYieldContextFromState(state),
        liveShadingCells
      );

      const bounds = getPanelBounds(snappedX, snappedZ, width, length, bldg);
      const potential = evaluatePanelSolarPotential(
        bounds,
        cells,
        getYieldContextFromState(state),
        liveShadingCells,
        panelType.wattage,
        installedTiltAt(bldg, snappedX, snappedZ)
      );

      let isLitNow = false;
      if (state.sunState.isDaylight) {
        if (state.liveShading && state.liveShading.isSunUp) {
          let closestDistSq = Infinity;
          let closestIdx = -1;
          for (let i = 0; i < cells.length; i++) {
            const dx = cells[i].localX - snappedX;
            const dz = cells[i].localZ - snappedZ;
            const dsq = dx * dx + dz * dz;
            if (dsq < closestDistSq) {
              closestDistSq = dsq;
              closestIdx = i;
            }
          }
          if (closestIdx >= 0 && state.liveShading.cellShading[closestIdx]) {
            isLitNow = true;
          }
        } else {
          isLitNow = true;
        }
      }

      set({
        ghostPanel: {
          localX: snappedX,
          localZ: snappedZ,
          orientation: state.panelOrientation,
          isValid: validation.isValid,
          exposureScore: potential.exposureScore,
          annualKWh: potential.annualKWh,
          isLitNow,
          rejectionReason: validation.rejectionReason,
          rejectionDetail: validation.rejectionDetail,
        },
      });
    },

    clearGhostPanel: () => set({ ghostPanel: null }),

    addPlacedPanel: (panel: PlacedPanel) => {
      const state = get();
      const bldg = state.getSelectedBuilding();
      const panelType = state.getCurrentPanelType();
      if (!bldg) return false;

      const cells = getRoofGridForBuilding(bldg).cells;
      const liveShadingCells = state.liveShading?.cellShading;

      const validation = validatePanelPlacement(
        { localX: panel.localX, localZ: panel.localZ, width: panel.width, length: panel.length },
        bldg,
        state.placedPanels,
        cells,
        getYieldContextFromState(state),
        liveShadingCells
      );

      if (!validation.isValid) {
        return false;
      }

      let exposureScore = panel.exposureScore;
      if (exposureScore === undefined) {
        const bounds = getPanelBounds(panel.localX, panel.localZ, panel.width, panel.length, bldg);
        exposureScore = evaluatePanelSolarPotential(
          bounds,
          cells,
          getYieldContextFromState(state),
          liveShadingCells
        ).exposureScore;
      }

      // Yield always comes from the canonical model, never from a value supplied by the caller.
      const [panelWithMetrics] = applyCanonicalYields(
        [{ ...panel, tiltDegrees: installedTiltAt(bldg, panel.localX, panel.localZ), exposureScore }],
        getYieldContextFromState(state)
      );

      const newPast = [...state.history.past, state.placedPanels].slice(-50);
      const newPanels = [...state.placedPanels, panelWithMetrics];

      const derived = computeDerivedSnapshots(
        state.buildings,
        state.selectedBuildingId,
        state.analysisResults,
        newPanels,
        state.selectedPanelTypeId,
        state.monthlyConsumptionKWh,
        state.optimizationMode,
        state.maxPossiblePanels
      );

      const bestSpotsList = state.showBestSpots
        ? getBestRemainingSpots(
            bldg,
            newPanels,
            panelType,
            state.panelOrientation,
            cells,
            getYieldContextFromState(state),
            liveShadingCells,
            10
          )
        : state.bestSpotsList;

      set({
        placedPanels: newPanels,
        layoutStatus: 'generated',
        history: { past: newPast, future: [] },
        bestSpotsList,
        ...derived,
      });

      return true;
    },

    deleteSelectedPanels: () => {
      const state = get();
      if (state.selectedPanelIds.length === 0) return;

      const newPast = [...state.history.past, state.placedPanels].slice(-50);
      const newPanels = state.placedPanels.filter((p) => !state.selectedPanelIds.includes(p.id));
      const bldg = state.getSelectedBuilding();
      const panelType = state.getCurrentPanelType();

      const derived = computeDerivedSnapshots(
        state.buildings,
        state.selectedBuildingId,
        state.analysisResults,
        newPanels,
        state.selectedPanelTypeId,
        state.monthlyConsumptionKWh,
        state.optimizationMode,
        state.maxPossiblePanels
      );

      const cells = bldg ? getRoofGridForBuilding(bldg).cells : [];
      const liveShadingCells = state.liveShading?.cellShading;
      const bestSpotsList = state.showBestSpots && bldg
        ? getBestRemainingSpots(
            bldg,
            newPanels,
            panelType,
            state.panelOrientation,
            cells,
            getYieldContextFromState(state),
            liveShadingCells,
            10
          )
        : state.bestSpotsList;

      set({
        placedPanels: newPanels,
        selectedPanelIds: [],
        history: { past: newPast, future: [] },
        bestSpotsList,
        ...derived,
      });
    },

    clearAllPanels: () => {
      const state = get();
      if (state.placedPanels.length === 0) return;

      const newPast = [...state.history.past, state.placedPanels].slice(-50);
      const bldg = state.getSelectedBuilding();
      const panelType = state.getCurrentPanelType();

      const derived = computeDerivedSnapshots(
        state.buildings,
        state.selectedBuildingId,
        state.analysisResults,
        [],
        state.selectedPanelTypeId,
        state.monthlyConsumptionKWh,
        state.optimizationMode,
        state.maxPossiblePanels
      );

      const cells = bldg ? getRoofGridForBuilding(bldg).cells : [];
      const liveShadingCells = state.liveShading?.cellShading;
      const bestSpotsList = state.showBestSpots && bldg
        ? getBestRemainingSpots(
            bldg,
            [],
            panelType,
            state.panelOrientation,
            cells,
            getYieldContextFromState(state),
            liveShadingCells,
            10
          )
        : state.bestSpotsList;

      set({
        placedPanels: [],
        selectedPanelIds: [],
        history: { past: newPast, future: [] },
        bestSpotsList,
        ...derived,
      });
    },

    setPlacedPanelsWithHistory: (incomingPanels, changedIds) => {
      const state = get();
      const panels = applyCanonicalYields(incomingPanels, getYieldContextFromState(state), changedIds);
      const newPast = [...state.history.past, state.placedPanels].slice(-50);
      const bldg = state.getSelectedBuilding();
      const panelType = state.getCurrentPanelType();

      const derived = computeDerivedSnapshots(
        state.buildings,
        state.selectedBuildingId,
        state.analysisResults,
        panels,
        state.selectedPanelTypeId,
        state.monthlyConsumptionKWh,
        state.optimizationMode,
        state.maxPossiblePanels
      );

      const cells = bldg ? getRoofGridForBuilding(bldg).cells : [];
      const liveShadingCells = state.liveShading?.cellShading;
      const bestSpotsList = state.showBestSpots && bldg
        ? getBestRemainingSpots(
            bldg,
            panels,
            panelType,
            state.panelOrientation,
            cells,
            getYieldContextFromState(state),
            liveShadingCells,
            10
          )
        : state.bestSpotsList;

      set({
        placedPanels: panels,
        history: { past: newPast, future: [] },
        bestSpotsList,
        ...derived,
      });
    },

    undo: () => {
      const state = get();
      if (state.history.past.length === 0) return false;

      const previous = applyCanonicalYields(
        state.history.past[state.history.past.length - 1],
        getYieldContextFromState(state)
      );
      const newPast = state.history.past.slice(0, -1);
      const newFuture = [state.placedPanels, ...state.history.future].slice(0, 50);
      const bldg = state.getSelectedBuilding();
      const panelType = state.getCurrentPanelType();

      const derived = computeDerivedSnapshots(
        state.buildings,
        state.selectedBuildingId,
        state.analysisResults,
        previous,
        state.selectedPanelTypeId,
        state.monthlyConsumptionKWh,
        state.optimizationMode,
        state.maxPossiblePanels
      );

      const cells = bldg ? getRoofGridForBuilding(bldg).cells : [];
      const liveShadingCells = state.liveShading?.cellShading;
      const bestSpotsList = state.showBestSpots && bldg
        ? getBestRemainingSpots(
            bldg,
            previous,
            panelType,
            state.panelOrientation,
            cells,
            getYieldContextFromState(state),
            liveShadingCells,
            10
          )
        : state.bestSpotsList;

      set({
        placedPanels: previous,
        selectedPanelIds: [],
        history: { past: newPast, future: newFuture },
        bestSpotsList,
        ...derived,
      });

      return true;
    },

    redo: () => {
      const state = get();
      if (state.history.future.length === 0) return false;

      const next = applyCanonicalYields(state.history.future[0], getYieldContextFromState(state));
      const newFuture = state.history.future.slice(1);
      const newPast = [...state.history.past, state.placedPanels].slice(-50);
      const bldg = state.getSelectedBuilding();
      const panelType = state.getCurrentPanelType();

      const derived = computeDerivedSnapshots(
        state.buildings,
        state.selectedBuildingId,
        state.analysisResults,
        next,
        state.selectedPanelTypeId,
        state.monthlyConsumptionKWh,
        state.optimizationMode,
        state.maxPossiblePanels
      );

      const cells = bldg ? getRoofGridForBuilding(bldg).cells : [];
      const liveShadingCells = state.liveShading?.cellShading;
      const bestSpotsList = state.showBestSpots && bldg
        ? getBestRemainingSpots(
            bldg,
            next,
            panelType,
            state.panelOrientation,
            cells,
            getYieldContextFromState(state),
            liveShadingCells,
            10
          )
        : state.bestSpotsList;

      set({
        placedPanels: next,
        selectedPanelIds: [],
        history: { past: newPast, future: newFuture },
        bestSpotsList,
        ...derived,
      });

      return true;
    },

    suggestNextManualPanel: () => {
      adoptOfferedPanelTypeOnEmptyRoof();
      const state = get();
      const bldg = state.getSelectedBuilding();
      const panelType = state.getCurrentPanelType();
      if (!bldg) return;

      const cells = getRoofGridForBuilding(bldg).cells;
      const liveShadingCells = state.liveShading?.cellShading;

      const suggestion = suggestNextPanel(
        bldg,
        state.placedPanels,
        panelType,
        state.panelOrientation,
        cells,
        getYieldContextFromState(state),
        liveShadingCells
      );

      if (!suggestion) return;

      state.addPlacedPanel(suggestion);
    },

    fillAreaManual: (bounds: PanelBounds) => {
      adoptOfferedPanelTypeOnEmptyRoof();
      const state = get();
      const bldg = state.getSelectedBuilding();
      const panelType = state.getCurrentPanelType();
      if (!bldg) return;

      const cells = getRoofGridForBuilding(bldg).cells;
      const liveShadingCells = state.liveShading?.cellShading;

      const newPanels = fillAreaWithPanels(
        bounds,
        bldg,
        state.placedPanels,
        panelType,
        state.panelOrientation,
        cells,
        getYieldContextFromState(state),
        liveShadingCells
      );

      if (newPanels.length === 0) return;

      const combined = [...state.placedPanels, ...newPanels];
      state.setPlacedPanelsWithHistory(combined);
    },

    convertAutoLayoutToManual: () => {
      set({ placementMode: 'select' });
    },

    previewPanelMove: (id, localX, localZ) => {
      if (!Number.isFinite(localX) || !Number.isFinite(localZ)) return null;
      const state = get();
      const bldg = state.getSelectedBuilding();
      const panel = state.placedPanels.find((p) => p.id === id);
      if (!bldg || !panel) return null;

      const snappedX = snapToGrid(localX);
      const snappedZ = snapToGrid(localZ);
      const isOrigin = snappedX === snapToGrid(panel.localX) && snappedZ === snapToGrid(panel.localZ);
      const destination = {
        localX: isOrigin ? panel.localX : snappedX,
        localZ: isOrigin ? panel.localZ : snappedZ,
      };
      const validation = validatePanelPlacement(
        { ...destination, width: panel.width, length: panel.length, id },
        bldg,
        state.placedPanels,
        getRoofGridForBuilding(bldg).cells,
        getYieldContextFromState(state),
        state.liveShading?.cellShading
      );
      return { ...destination, isOrigin, validation };
    },

    movePanel: (id, newLocalX, newLocalZ) => {
      const state = get();
      const panel = state.placedPanels.find((p) => p.id === id);
      const preview = state.previewPanelMove(id, newLocalX, newLocalZ);
      if (!panel || !preview?.validation.isValid || preview.isOrigin) return false;
      const { localX, localZ, validation } = preview;

      const building = state.getSelectedBuilding()!;
      const updatedPanels = state.placedPanels.map((p) => {
        if (p.id !== id) return p;
        return { ...p, localX, localZ, tiltDegrees: installedTiltAt(building, localX, localZ), exposureScore: validation.exposureScore };
      });
      state.setPlacedPanelsWithHistory(updatedPanels, new Set([id]));
      return true;
    },

    resetToDefaultView: () => {
      clearDemoSchedule(); // ends the demo, so its remaining steps must not run
      set((state) => ({
        selectedBuildingId: null,
        roofFocusRequest: null,
        cameraFocusTarget: [0, 8, 5],
        cameraPositionTarget: [-54, 48, 62],
        cameraResetTrigger: state.cameraResetTrigger + 1,
        isDemoPlaying: false,
        liveShading: null,
      }));
    },

    reselectBuilding: (id: string) => {
      const state = get();
      const bldg = state.buildings.find((b) => b.id === id);
      if (!bldg) return;
      set({
        selectedBuildingId: id,
        ...getBuildingView(bldg, state.buildings),
        liveShading: computeLiveShadingForBuilding(bldg, state.buildings, state.sunState.vectorToSun),
        ...computeDerivedSnapshots(
          state.buildings,
          id,
          state.analysisResults,
          state.placedPanels,
          state.selectedPanelTypeId,
          state.monthlyConsumptionKWh,
          state.optimizationMode,
          state.maxPossiblePanels
        ),
      });
    },

    startDemoTour: () => {
      clearDemoSchedule();
      // Save the user's latest edit before the demo changes the project (it is backed up next).
      getProjectPersistence()?.flush();
      // The demo tells one story wherever the person was: a Dhaka roof, in taka.
      if (get().location.city !== DEFAULT_CITY.name) get().setCityPreset(DEFAULT_CITY.id);
      get().setCurrency('BDT');
      const state = get();
      const targetBldg = state.getSelectedBuilding() || state.buildings[0];
      if (state.selectedBuildingId !== targetBldg.id) {
        get().selectBuilding(targetBldg.id);
      }
      set({
        isDemoPlaying: true,
        demoStep: 1,
      });
      // The times are the earliest each step starts: a step that needs an earlier one's work waits for it.
      const run = demoRun;
      let planned: Promise<boolean> = Promise.resolve(true);
      const later = (fn: () => void, ms: number) => {
        demoTimeouts.push(setTimeout(fn, ms));
      };

      later(() => {
        set({ demoStep: 2 });
        let currentHour = 8;
        demoInterval = setInterval(() => {
          currentHour += 0.5;
          get().setTimeOfDay(currentHour);
          if (currentHour >= 16.5) {
            if (demoInterval !== null) clearInterval(demoInterval);
            demoInterval = null;
            get().setTimeOfDay(13.0);
          }
        }, 120);
      }, 1500);

      later(async () => {
        set({ demoStep: 3 });
        get().setShowHeatmap(true);
        await get().runAnalysisForSelectedBuilding();
      }, 4200);

      later(() => {
        set({
          demoStep: 4,
        });
        get().setMonthlyConsumption(targetBldg.defaultMonthlyKWh);
      }, 6200);

      later(() => {
        set({ demoStep: 5 });
        planned = (async () => {
          await analysisSettled({ getState: get, subscribe: useSolarStore.subscribe });
          // Without the measured weather the plan comes out different; a failed request gives up by itself.
          await get().loadSolarResource(get().location.latitude, get().location.longitude);
          if (run !== demoRun || get().analysisStatus !== 'analyzed') return false;
          adoptOfferedPanelType();
          get().setOptimizationMode('need');
          await get().generateSolarLayout();
          return get().placedPanels.length > 0 && !get().layoutErrorMessage;
        })();
        return planned;
      }, 7800);

      later(async () => {
        const hasPlan = await planned;
        if (run !== demoRun) return;
        if (!hasPlan) {
          // The Planner says what went wrong; the demo must not announce a plan.
          get().stopDemoTour();
          return;
        }
        demoTimeouts = [];
        // End on the answer an owner came for: savings and payback.
        useTabStore.getState().setTab('analytics');
        set({
          demoStep: 6,
          isDemoPlaying: false,
        });
      }, 9800);
    },

    stopDemoTour: () => {
      // Remaining steps would otherwise keep changing the project after the user stopped the demo.
      clearDemoSchedule();
      set({ isDemoPlaying: false, demoStep: 0 });
    },

    // Project Persistence & Sharing (DDIA Durability)
    exportProjectState: () =>
      JSON.stringify(
        buildProjectDocument(get(), new Date(), get().selectedBuildingId ?? getProjectPersistence()?.projectBuildingId() ?? null),
        null,
        2
      ),

    importProjectState: (jsonStr: string) => {
      const parsed = parseProjectDocument(jsonStr, { buildings: get().buildings, panelTypes: PANEL_TYPES });
      if (!parsed.ok) return false;
      get().applyRestoredProject(parsed.project);
      return true;
    },

    buildShareLink: async (appUrl: string) => {
      const compact = JSON.stringify(JSON.parse(get().exportProjectState()));
      return `${appUrl.split('#')[0]}#${SHARE_HASH_KEY}=${await encodePlan(compact)}`;
    },

    buildSizeOptions: () => {
      const state = get();
      const building = state.getSelectedBuilding();
      const analysis = state.getCurrentAnalysis();
      const yieldContext = getYieldContextFromState(state);
      if (!building || !analysis || state.analysisStatus !== 'analyzed' || !yieldContext) return null;
      const panelType = state.getCurrentPanelType();
      const sizes: { id: SizeOption['id']; mode: OptimizationMode }[] = [
        { id: 'small', mode: 'lowest_cost' },
        { id: 'medium', mode: 'need' },
        { id: 'full', mode: 'max_generation' },
      ];
      try {
        return sizes.map(({ id, mode }) => {
          const opt = runOptimization(building, analysis, panelType, state.monthlyConsumptionKWh, mode, yieldContext);
          const derived = computeDerivedSnapshots(
            state.buildings, state.selectedBuildingId, state.analysisResults, opt.placedPanels,
            state.selectedPanelTypeId, state.monthlyConsumptionKWh, mode, opt.maxPossiblePanels
          );
          return {
            id,
            mode,
            panels: derived.energyProfile.panelCount,
            kw: derived.energyProfile.installedCapacityKW,
            cost: derived.financialResult.totalSystemCost,
            monthlySaving: Math.round(derived.financialResult.annualSavings / 12),
            paybackYears: derived.financialResult.paybackYears,
            coveragePercent: derived.energyProfile.solarCoveragePercent,
            current: state.layoutStatus === 'generated' && state.optimizationMode === mode
              && state.placedPanels.length === derived.energyProfile.panelCount,
          };
        });
      } catch {
        return null;
      }
    },

    openSharedPlan: async (code: string) => {
      const json = await decodePlan(code);
      if (json === null) return false;
      const parsed = parseProjectDocument(json, { buildings: get().buildings, panelTypes: PANEL_TYPES });
      if (!parsed.ok) return false;
      if (get().isDemoPlaying) get().stopDemoTour();
      const persistence = getProjectPersistence();
      persistence?.protectCurrent('opened_link');
      get().applyRestoredProject(parsed.project);
      // The link carries no yield estimates; work them out for this roof, as a restore does.
      const wasGenerated = parsed.project.layoutStatus === 'generated';
      void get().runAnalysisForSelectedBuilding().then(() => {
        if (wasGenerated && get().layoutStatus === 'outdated') set({ layoutStatus: 'generated' });
      });
      return true;
    },

    applyRestoredProject: (project: RestoredProject) => {
      // Order matters: selecting the building resets panels and demand, and a location change can
      // switch the currency, so the saved values are applied after both.
      get().selectBuilding(project.buildingId);
      applyingSavedProject = true;
      try {
        get().setLocation(project.location);
      } finally {
        applyingSavedProject = false;
      }
      if (project.panelTypeId) get().setSelectedPanelType(project.panelTypeId);
      if (project.monthlyConsumptionKWh !== null) get().setMonthlyConsumption(project.monthlyConsumptionKWh);
      if (project.optimizationMode) get().setOptimizationMode(project.optimizationMode);
      if (project.financial.currency) get().setCurrency(project.financial.currency);
      get().setCustomFinancials({
        tariff: project.financial.tariffPerKWh,
        costPerKW: project.financial.costPerKW,
        baseCost: project.financial.baseCost,
        emissionFactor: project.financial.emissionFactor,
        exportCreditRatio: project.financial.exportCreditRatio,
      });
      set({
        pricesSetAside: project.financial.setAside,
        maxPossiblePanels: project.maxPossiblePanels,
        panelOrientation: project.panelOrientation,
        selectedPanelIds: [],
        ghostPanel: null,
      });
      get().setPlacedPanelsWithHistory(project.placedPanels);
      set({
        // Undo after a restore must not take the user back to an empty roof.
        history: { past: [], future: [] },
        layoutStatus: project.layoutStatus,
        layoutFeedback: null,
        needTargetShortfall: null,
        layoutErrorMessage: null,
      });
    },

    // Both go through the app's persistence session, so they keep its backups and bookkeeping.
    saveActiveProjectToStorage: () => {
      getProjectPersistence()?.saveNow();
    },

    restoreActiveProjectFromStorage: () => getProjectPersistence()?.restoreNow() ?? false,

    // Internal Accessors
    getSelectedBuilding: () => {
      const state = get();
      return state.buildings.find((b) => b.id === state.selectedBuildingId);
    },

    getCurrentAnalysis: () => {
      const state = get();
      if (!state.selectedBuildingId) return undefined;
      return state.analysisResults[state.selectedBuildingId];
    },

    getCurrentPanelType: () => {
      const state = get();
      return PANEL_TYPES.find((p) => p.id === state.selectedPanelTypeId) || PANEL_TYPES[0];
    },

    getEnergyProfile: () => get().energyProfile,

    getFinancialResult: () => get().financialResult,

    getEnvironmentalResult: () => get().environmentalResult,

    getSolarRecommendation: () => get().solarRecommendation,
  };
});

// The roof heatmap and the panel yield colours share one palette, so only one shows at a time.
useSolarStore.subscribe((state, previous) => {
  if (state.showHeatmap && !previous.showHeatmap) {
    heatmapHiddenForYield = false;
    usePanelYieldView.getState().setEnabled(false);
  }
});
