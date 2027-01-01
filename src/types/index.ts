export type RoofType = 'flat' | 'gable' | 'hip' | 'cross' | 'gambrel' | 'shed';

export type ObstacleType = 'hvac' | 'water_tank' | 'utility_room' | 'skylight' | 'chimney';

export interface RoofObstacle {
  readonly id: string;
  readonly name: string;
  readonly type: ObstacleType;
  /** Position relative to roof center: [-width/2 .. width/2, -length/2 .. length/2] in meters */
  readonly relX: number;
  readonly relZ: number;
  readonly width: number;
  readonly length: number;
  readonly height: number;
}

/** A sloped roof over a rectangular house. The shape itself is worked out in simulation/roofShape.ts. */
export interface SlopedRoof {
  /** Compass direction the front of the house faces. */
  readonly front: 0 | 90 | 180 | 270;
  /** Walls: along the front, and front to back (meters). */
  readonly wallWidth: number;
  readonly wallDepth: number;
  /** Ridge height above the wall tops (meters). */
  readonly rise: number;
  /** How far the roof reaches past the walls (meters). */
  readonly eaves: number;
  /** 'cross' only: how far the front wing stands out from the main wall (meters). */
  readonly wing?: number;
}

/** A tree's crown, as the shade calculation sees it: an ellipsoid at a world position. */
export interface TreeCrown {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly radius: number;
  readonly halfHeight: number;
}

export interface Building {
  readonly id: string;
  readonly name: string;
  readonly type: 'residential' | 'commercial' | 'mixed_use' | 'industrial';
  readonly position: readonly [number, number, number]; // [x, y, z] in world coordinates (meters)
  readonly width: number;                               // X dimension (meters)
  readonly length: number;                              // Z dimension (meters)
  readonly height: number;                              // Y dimension (meters)
  readonly roofType: RoofType;
  /** Sloped roofs only. width and length then measure the roof from above, and height is to the wall tops. */
  readonly roof?: SlopedRoof;
  /** Trees near this building that can shade a roof. */
  readonly trees?: readonly TreeCrown[];
  readonly roofObstacles: readonly RoofObstacle[];
  /** Roof-edge parapet height in meters (default SIMULATION_ASSUMPTIONS.parapetHeightM; 0 = none). */
  readonly parapetHeight?: number;
  /** Roof-edge parapet thickness in meters (default SIMULATION_ASSUMPTIONS.parapetThicknessM). */
  readonly parapetThickness?: number;
  readonly defaultMonthlyKWh: number;
  readonly color?: string;
  readonly description?: string;
}

export type HeatmapMode = 'live' | 'annual' | 'monthly';

export interface LocationState {
  readonly city: string;
  readonly country: string;
  readonly latitude: number;
  readonly longitude: number;
  readonly timezone: string;
  readonly northOffsetDeg: number;
}

export interface DateTimeState {
  readonly year: number;
  readonly month: number;
  readonly day: number;
  readonly timeDecimal: number; // e.g. 13.5 = 13:30
}

export interface LiveShadingResult {
  readonly isSunUp: boolean;
  readonly totalCells: number;
  readonly litCellsCount: number;
  readonly shadedCellsCount: number;
  readonly obstacleCellsCount: number;
  readonly litRatio: number; // 0.0 to 1.0 of available roof cells
  readonly cellShading: readonly boolean[]; // true = lit, false = shaded or obstacle
}

export type CellExposureClassification = 'excellent' | 'good' | 'poor' | 'obstacle';

export interface RoofCell {
  gridX: number; // grid column index
  gridZ: number; // grid row index
  localX: number; // relative to roof center X (meters)
  localZ: number; // relative to roof center Z (meters)
  worldX: number;
  worldY: number; // roof top level
  worldZ: number;
  exposureScore: number; // 0.0 to 1.0 (ratio of unblocked sun sample vectors)
  unblockedSamples: number;
  totalSamples: number;
  classification: CellExposureClassification;
  obstacleId?: string;
}

export interface RecommendedZone {
  minX: number; // local relative meters
  maxX: number;
  minZ: number;
  maxZ: number;
  width: number;
  length: number;
  area: number;
  avgExposure: number;
}

export interface SolarAnalysisResult {
  buildingId: string;
  timestamp: number;
  gridResolution: number;
  cells: RoofCell[];
  gridCols: number;
  gridRows: number;
  totalCells: number;
  // Areas in square meters
  totalRoofArea: number;
  obstacleArea: number;
  availableRoofArea: number;
  excellentArea: number;
  goodArea: number;
  poorArea: number;
  recommendedInstallationArea: number;
  averageExposureScore: number;
  recommendedZone?: RecommendedZone;
}

export interface PanelType {
  id: string;
  name: string;
  wattage: number; // Watts, e.g. 400
  width: number;   // meters, e.g. 1.13
  length: number;  // meters, e.g. 1.72
  cost: number;    // USD demo cost per panel
  efficiencyPercent: number;
  category: 'Residential' | 'Commercial' | 'High-Density';
  description: string;
  /** Power temperature coefficient of Pmax as a fraction per K (e.g. −0.0035). Omitted when unknown. */
  tempCoeffPmaxPerK?: number;
  /** Where tempCoeffPmaxPerK comes from (catalogue modules are fictional: technology-typical values). */
  tempCoeffSource?: string;
}

export type PanelOrientation = 'portrait' | 'landscape';

export interface PlacedPanel {
  id: string;
  gridCol: number;
  gridRow: number;
  localX: number; // relative to roof center
  localZ: number; // relative to roof center
  width: number;  // panel width along local X (depending on orientation)
  length: number; // panel length along local Z
  orientation: PanelOrientation;
  tiltDegrees: number;
  wattage: number;
  exposureScore: number; // average exposure of cells covered by this panel
  annualKWh?: number;    // per-panel estimated annual generation in kWh (FR-7.8), canonical yield model
  monthlyKWh?: number[]; // 12 monthly generation values (Jan..Dec) in kWh, canonical yield model
  unshadedAnnualKWh?: number; // same panel with no shading (reference for shading loss), kWh
  unshadedMonthlyKWh?: number[]; // the no-shading reference by month, kWh
  yieldBasis?: IrradianceBasis; // irradiance basis behind annualKWh
  yieldModelVersion?: number; // YIELD_MODEL_VERSION of the model that produced annualKWh
}

/**
 * Irradiance basis of an energy estimate.
 * - nasa_power_weather_adjusted: NASA POWER monthly all-sky global and diffuse horizontal irradiation,
 *   transposed to the panel plane with the analysis' shading and sky-view factors (yieldModel.ts).
 * - clear_sky_unadjusted: clear-sky model only, no weather adjustment (upper-bound estimate).
 */
export type IrradianceBasis = 'nasa_power_weather_adjusted' | 'clear_sky_unadjusted';

export type PlacementMode = 'select' | 'place' | 'fill';

export type OptimizationMode = 
  | 'need'             // Meet My Electricity Need
  | 'max_generation'   // Maximum Solar Generation
  | 'lowest_cost'      // Lowest Initial Cost
  | 'balanced';        // Best Value / Balanced

export type AnalysisStatus = 'not_analyzed' | 'analyzing' | 'analyzed' | 'stale';

export type LayoutStatus = 'not_generated' | 'generating' | 'generated' | 'outdated';

export interface EnergyResult {
  monthlyConsumptionKWh: number;
  annualConsumptionKWh: number;
  installedCapacityKW: number;
  panelCount: number;
  annualGenerationKWh: number;
  solarCoveragePercent: number;
  surplusKWh: number;
  deficitKWh: number;
  averageCapacityFactorPercent: number;
  /** Sum of per-panel monthly kWh (Jan..Dec) when every panel carries monthly values. */
  monthlyGenerationKWh?: number[];
  /** Basis of annualGenerationKWh: one basis, 'mixed' if panels disagree, 'unavailable' if none estimated. */
  yieldBasis?: IrradianceBasis | 'mixed' | 'unavailable';
  /** Panels whose yield could not be estimated (no irradiance analysis); they contribute 0 kWh. */
  panelsWithoutYieldEstimate?: number;
  /** Example backup in a power cut; computed in the store from the backup settings. */
  backup?: BackupResult | null;
}

export type CurrencyCode = 'USD' | 'BDT';

export interface FinancialCustomInputs {
  currency?: CurrencyCode;
  customElectricityTariff?: number; // per kWh in selected currency
  customCostPerKW?: number;          // turnkey per kW in selected currency
  customBaseCost?: number;           // base fee in selected currency
  customExportCreditRatio?: number;  // wholesale export credit ratio (0.0 to 1.0, e.g. 0.5)
  /** Generation per calendar month; the Bangladesh slab tariff nets each month. Else annual / 12. */
  monthlyGenerationKWh?: number[];
}

export interface FinancialResult {
  totalSystemCost: number;
  baseInstallationCost: number;
  equipmentCost: number;
  annualSavings: number;             // Currency-neutral savings in active currency
  annualSavingsUSD: number;          // Legacy backwards compatibility alias
  paybackYears: number | null;
  twentyYearNetSavings: number;      // Currency-neutral 20-year net benefit
  twentyYearNetSavingsUSD: number;   // Legacy backwards compatibility alias
  roiPercent: number;
  currency?: CurrencyCode;
  annualSavingsFormatted?: string;
  totalSystemCostFormatted?: string;
  /** The shown price: the flat rate, or the average slab price of the household's use. */
  tariffPerKWh?: number;
  exportCreditRatio?: number;
  /** 'slab': BERC residential slabs with net metering; 'flat': one price per kWh. */
  tariffModel?: 'slab' | 'flat';
  /** Average month's electricity bill before solar (energy charge, VAT included). */
  monthlyBillBefore?: number;
  /** Slab model: export price per kWh during the incentive, and how many years it lasts. */
  exportRatePerKWh?: number;
  exportIncentiveYears?: number;
  // Lifecycle assumption parameters (disclosed to user)
  annualOMCost?: number;
  inverterReplacementCost?: number;
  degradationRatePercent?: number;
  twentyYearGrossSavings?: number;
  cashFlow?: CashFlowYear[];
  /** Parts list that adds up to totalSystemCost; only for the Bangladesh market prices, not typed ones. */
  costBreakdown?: CostLine[];
  /** Example loan for the installation; computed in the store from the loan terms. */
  loan?: LoanResult | null;
}

/** One line of the installer's parts list (Bangladesh market prices). */
export interface CostLine {
  item: 'panels' | 'inverter' | 'mounting' | 'installation';
  /** Panels: count. Inverter and mounting: kW. Installation: 1. */
  quantity: number;
  unitPrice: number;
  amount: number;
}

export interface BackupSettings {
  batteryKWh: number;
  essentialLoadW: number;
}

export interface BackupResult extends BackupSettings {
  usableKWh: number;
  /** Hours the essentials run on a full battery. */
  hours: number;
  /** An average day of the roof's solar. */
  dailySolarKWh: number;
  refillsPerDay: number;
}

export interface LoanTerms {
  ratePercent: number;        // yearly interest rate
  years: number;              // repayment term
  downPaymentPercent: number; // share of the installation paid up front
}

export interface LoanResult extends LoanTerms {
  principal: number;
  downPayment: number;
  monthlyPayment: number;
  /** First-year bill savings and export credit, per month. */
  monthlySavings: number;
  /** Savings minus payment: positive means the household keeps money each month. */
  monthlyNet: number;
  totalInterest: number;
}

export interface CashFlowYear {
  year: number;
  generationKWh: number;
  savings: number;    // bill savings and export credit
  upkeep: number;     // maintenance, plus the inverter in year 10
  cumulative: number; // savings − upkeep − installation cost, up to this year
}

export interface EnvironmentalResult {
  annualCO2ReductionKg: number;
  annualCO2ReductionTonnes: number;
  equivalentTreesPlanted: number;
  equivalentMilesDriven: number;
  gridEmissionFactorKgPerKWh?: number;
  gridEmissionFactorSource?: string;
}

export interface SolarRecommendation {
  headline: string;
  narrative: string;
  keyPoints: string[];
  exclusions: string[];
  technicalHighlights: string[];
  /** The same reasons in a few words each, in the same order, for the on-screen list. */
  brief: Record<'keyPoints' | 'exclusions' | 'technicalHighlights', { name: string; note: string }[]>;
}

/** One of the three ready-made system sizes shown side by side. */
export interface SizeOption {
  id: 'small' | 'medium' | 'full';
  mode: OptimizationMode;
  panels: number;
  kw: number;
  cost: number;
  monthlySaving: number;
  paybackYears: number | null;
  coveragePercent: number;
  /** The layout on the roof now is this size. */
  current: boolean;
}
