/**
 * Central Engineering Assumptions & Financial Parameters
 * All units are SI internally: meters, kW, kWh, kg CO2, USD.
 */

export interface CityPreset {
  id: string;
  name: string;
  country: string;
  latitude: number;
  longitude: number;
  timezone: string;
  description: string;
  region?: 'Bangladesh' | 'North America' | 'Europe' | 'Oceania' | 'South America' | 'Global Reference';
}

export const CITY_PRESETS: readonly CityPreset[] = [
  {
    id: 'sf',
    name: 'San Francisco, CA',
    country: 'USA',
    latitude: 37.7749,
    longitude: -122.4194,
    timezone: 'America/Los_Angeles',
    description: 'Temperate coastal sunbelt, strong summer solar potential',
    region: 'North America',
  },
  {
    id: 'dhaka',
    name: 'Dhaka',
    country: 'Bangladesh',
    latitude: 23.8103,
    longitude: 90.4125,
    timezone: 'Asia/Dhaka',
    description: 'Dense metropolitan center with high solar insolation and urgent rooftop peak-shaving demand',
    region: 'Bangladesh',
  },
  {
    id: 'chattogram',
    name: 'Chattogram',
    country: 'Bangladesh',
    latitude: 22.3569,
    longitude: 91.7832,
    timezone: 'Asia/Dhaka',
    description: 'Major industrial seaport hub with extensive commercial factory rooftops and strong coastal irradiance',
    region: 'Bangladesh',
  },
  {
    id: 'sylhet',
    name: 'Sylhet',
    country: 'Bangladesh',
    latitude: 24.8949,
    longitude: 91.8687,
    timezone: 'Asia/Dhaka',
    description: 'Northeastern division with intense summer cloudbursts and high dry-season clear-sky insolation',
    region: 'Bangladesh',
  },
  {
    id: 'rajshahi',
    name: 'Rajshahi',
    country: 'Bangladesh',
    latitude: 24.3636,
    longitude: 88.6241,
    timezone: 'Asia/Dhaka',
    description: 'Northwestern division known for intense summer solar radiation and minimal overcast winters',
    region: 'Bangladesh',
  },
  {
    id: 'khulna',
    name: 'Khulna',
    country: 'Bangladesh',
    latitude: 22.8456,
    longitude: 89.5403,
    timezone: 'Asia/Dhaka',
    description: 'Southwestern riverine delta hub with growing distributed renewable microgrid integration',
    region: 'Bangladesh',
  },
  {
    id: 'barishal',
    name: 'Barishal',
    country: 'Bangladesh',
    latitude: 22.7010,
    longitude: 90.3535,
    timezone: 'Asia/Dhaka',
    description: 'South-central coastal agricultural hub with high horizontal solar irradiance',
    region: 'Bangladesh',
  },
  {
    id: 'rangpur',
    name: 'Rangpur',
    country: 'Bangladesh',
    latitude: 25.7439,
    longitude: 89.2752,
    timezone: 'Asia/Dhaka',
    description: 'Northern agrarian plains featuring high dry-season solar yield for irrigation & commercial roofs',
    region: 'Bangladesh',
  },
  {
    id: 'mymensingh',
    name: 'Mymensingh',
    country: 'Bangladesh',
    latitude: 24.7471,
    longitude: 90.4203,
    timezone: 'Asia/Dhaka',
    description: 'North-central division along the Brahmaputra with expanding rooftop solar adoption',
    region: 'Bangladesh',
  },
  {
    id: 'phx',
    name: 'Phoenix, AZ',
    country: 'USA',
    latitude: 33.4484,
    longitude: -112.0740,
    timezone: 'America/Phoenix',
    description: 'High-insolation desert climate, no daylight saving time',
    region: 'North America',
  },
  {
    id: 'nyc',
    name: 'New York, NY',
    country: 'USA',
    latitude: 40.7128,
    longitude: -74.0060,
    timezone: 'America/New_York',
    description: 'Four-season temperate urban rooftop environment',
    region: 'North America',
  },
  {
    id: 'lon',
    name: 'London',
    country: 'UK',
    latitude: 51.5074,
    longitude: -0.1278,
    timezone: 'Europe/London',
    description: 'Northern maritime latitude with distinct seasonal arcs',
    region: 'Europe',
  },
  {
    id: 'syd',
    name: 'Sydney',
    country: 'Australia',
    latitude: -33.8688,
    longitude: 151.2093,
    timezone: 'Australia/Sydney',
    description: 'Southern hemisphere site; midday sun sits in the north',
    region: 'Oceania',
  },
  {
    id: 'equator',
    name: 'Quito (Equator)',
    country: 'Ecuador',
    latitude: -0.1807,
    longitude: -78.4678,
    timezone: 'America/Guayaquil',
    description: 'Equatorial location with true overhead midday zenith',
    region: 'South America',
  },
  {
    id: 'cancer',
    name: 'Tropic of Cancer Marker',
    country: 'Reference',
    latitude: 23.4365,
    longitude: 0.0,
    timezone: 'UTC',
    description: 'Subsolar point overhead at June Solstice solar noon',
    region: 'Global Reference',
  },
  {
    id: 'tromso',
    name: 'Tromsø',
    country: 'Norway',
    latitude: 69.6492,
    longitude: 18.9553,
    timezone: 'Europe/Oslo',
    description: 'Arctic circle demonstrating polar day (midnight sun) and polar night',
    region: 'Europe',
  },
] as const;

/** Where the app and the guided demo open: the product is for owners in Bangladesh. */
export const DEFAULT_CITY: CityPreset = CITY_PRESETS.find((c) => c.id === 'dhaka')!;

export const SIMULATION_ASSUMPTIONS = {
  // Scene Orientation (FR-1.4, FR-4.1)
  // Scene convention: North = -Z, East = +X, Up = +Y
  sceneNorthOffsetDeg: 0, // Clockwise degrees from true north to scene -Z axis

  // Grid Discretization
  roofGridResolution: 0.8, // 0.8m x 0.8m grid cells for fast and accurate raycasting

  // Solar Exposure Thresholds
  excellentExposureThreshold: 0.80, // >= 80% unblocked solar hours
  goodExposureThreshold: 0.60,      // >= 60% unblocked solar hours
  minimumViableExposureScore: 0.60, // Minimum exposure required to place a solar panel

  // Layout Constraints (Meters)
  roofEdgeMargin: 0.8,       // 0.8m perimeter setback for firefighter access & wind buffer

  // Roof parapet (edge wall). Same values the 3D view draws and the raycaster uses as occluders.
  // A building may override them with Building.parapetHeight / parapetThickness (0 = no parapet).
  parapetHeightM: 0.35,      // wall height above the roof plane
  parapetThicknessM: 0.2,    // wall thickness, measured inward from the roof edge
  obstacleBufferMargin: 0.5, // 0.5m clearance buffer around AC units and utility rooms
  panelSpacingX: 0.15,       // 0.15m inter-panel air gap along X
  panelSpacingZ: 0.25,       // 0.25m inter-row spacing along Z for maintenance & tilt clearance

  // Representative Solar Sample Times (Hours of Day in 24h format)
  analysisTimes: [8, 10, 12, 14, 16],

  // Canonical Yield Model Parameters (src/calculations/yieldModel.ts)
  // Energy convention: rated-power (PVWatts-style). Panel kWh = P_STC (kW) x POA irradiation (kWh/m²)
  // / G_STC (1 kW/m²) x weather factor x glass-angle factor x temperature factor x (1 - systemLossFraction).
  // Module efficiency and area are already embedded in P_STC, so they are NOT multiplied in again
  // (the catalogue efficiencyPercent of some modules is not consistent with wattage / (area x
  // 1000 W/m²), which would make an area x efficiency formula disagree with installed kW).
  stcIrradianceKWPerM2: 1.0, // IEC 61215 Standard Test Conditions irradiance (1000 W/m²)
  // Lumped system loss: inverter, cables, mismatch, soiling and ageing (14%, the PVGIS / PVWatts
  // default). It does NOT include temperature, glass-angle or shading losses: those are modelled
  // separately (temperature and angle in yieldModel.ts, shading by the raycast).
  systemLossFraction: 0.14,
  // Martin–Ruiz angular loss coefficient a_r (src/calculations/moduleLosses.ts). 0.16 is pvlib's
  // default; PROVISIONAL, not confirmed to be the value PVGIS uses.
  iamAngularLossCoefficient: 0.16,
  // Faiman module-temperature coefficients (PVGIS, free-standing crystalline silicon, after Koehl
  // et al. 2011). U0 in W/m²K, U1 in W·s/m³K. Panels are modelled as free-standing.
  faimanU0WPerM2K: 26.9,
  faimanU1WsPerM3K: 6.2,
  // Roof-mounted (close to the roof, poorly ventilated) Faiman values. Sensitivity case only; not
  // used by the app.
  faimanRoofMountedU0WPerM2K: 20.0,
  faimanRoofMountedU1WsPerM3K: 3.2,
  moduleReferenceTemperatureC: 25, // STC cell temperature
  // Assumed hour of the daily air-temperature maximum for the cosine daily cycle (local clock time).
  ambientTemperaturePeakHour: 15,
  // Power temperature coefficient used when a panel type gives none: generic crystalline silicon,
  // −0.40 %/K. PROVISIONAL (the value used by the audit's prototype), not from a datasheet.
  genericTempCoeffPmaxPerK: -0.004,
  // Physical tilt of every placed panel (toward the equator in the simulation). The annual
  // irradiance analysis is run at this tilt so yields describe the panels actually placed.
  installedPanelTiltDeg: 10, // 10° low-profile self-cleaning tilt
  // Maximum allowed difference between a panel's tilt and the tilt the analysis was run at
  // before its yield is considered not computable (degrees).
  yieldTiltMatchToleranceDeg: 0.5,

  // Economics & Tariff Assumptions
  electricityPricePerKWh: 0.165, // $0.165 per kWh average grid rate (US EIA benchmark)
  costPerKW: 1850,              // $1,850 per kW installed turnkey (NREL benchmark)
  baseInstallationCost: 2400,   // Fixed engineering, permitting, and grid interconnection base fee ($)
  
  // Bangladesh Regional Economic Benchmarks (Configurable in UI). Owner-approved 2027-01-01.
  // Flat price used only where a single rate is needed (the editable price field starts empty and the
  // slab tariff below applies). Also the net-metering export price.
  bangladeshDefaultTariffBDT: 10.50,
  // Net-metering export price: ৳10.50/kWh for three years, to 28 Feb 2030, for systems installed by
  // 28 Feb 2027 under the Net Metering Guidelines 2025 (Power Division gazette, 1 Sep 2026; The Financial
  // Express, "Govt announces special incentive package for rooftop solar power").
  bangladeshExportPriceBDT: 10.50,
  bangladeshExportIncentiveYears: 3,
  // Installed cost from Dhaka supplier prices, September 2026 (samiulhasan.com, "Rooftop Solar Bangladesh
  // 2026", 5 kW on-grid table): panels ৳21–23/W, 5 kW inverter ৳65,000–1,19,000, mounting and protection
  // ৳60,000–80,000, installation and net meter ৳30,000–50,000. Mid-range values:
  bangladeshPanelPricePerWattBDT: 22,       // ৳22 per watt of panel
  bangladeshInverterPerKW_BDT: 18400,       // ৳92,000 for 5 kW
  bangladeshMountingPerKW_BDT: 14000,       // ৳70,000 for 5 kW
  bangladeshCostPerKW_BDT: 54400,           // panels + inverter + mounting per kW
  bangladeshBaseCostBDT: 40000,             // installation, net-meter setup and bi-directional meter
  usdToBdtExchangeRate: 120.0,       // Interbank reference rate (BDT per USD); display conversions only

  // Example loan, editable in the app (owner-approved 2027-01-01). Bangladesh Bank green refinance scheme,
  // end-borrower rate 5% under 5 years, 5.5% for 5 to 8 years, 6% over 8 years (The Business Standard,
  // 24 July 2022). Banks may charge more; the app labels these as example terms.
  loanInterestRatePercent: 5.5,
  loanTermYears: 5,
  loanDownPaymentPercent: 0,

  // Example backup during a power cut (owner-approved 2027-01-01): a 5 kWh battery, 90% usable, a 95%
  // efficient inverter and 500 W of essentials (4 fans, 6 LED lights, a fridge and a router). No price.
  backupBatteryKWh: 5,
  backupUsableShare: 0.9,
  backupInverterEfficiency: 0.95,
  backupEssentialLoadW: 500,

  // BERC residential (LT-A) energy rates from the June 2026 bill: retail notice 2521 (3 Jun 2026) as amended by
  // notice 2569 (4 Jun 2026). Details and the billing rule: docs/research/bd-residential-tariff-2026.md. Up to 50 units a month, every unit is at the
  // lifeline rate; above that the slabs apply from the first unit. 5% VAT on the energy charge. Demand
  // charge and meter rent do not change with solar and are left out.
  bangladeshResidentialTariff: {
    lifelineMaxKWh: 50,
    lifelineRateBDT: 4.63,
    slabs: [
      { upToKWh: 75, rateBDT: 5.26 },
      { upToKWh: 200, rateBDT: 8.50 },
      { upToKWh: 300, rateBDT: 9.10 },
      { upToKWh: 400, rateBDT: 9.62 },
      { upToKWh: 600, rateBDT: 15.01 },
      { upToKWh: Infinity, rateBDT: 17.35 },
    ],
    vatRate: 0.05,
  },

  // Grid Carbon Intensity
  gridEmissionFactorKgPerKWh: 0.42, // 0.42 kg CO2 / kWh displaced (IEA Global Average)
  
  // Bangladesh Specific Grid Emission Factor
  // Source: Department of Environment (DoE) & SREDA "Grid Emission Factor for the National Grid System of Bangladesh", 2023.
  // Reported Combined Margin (CM) grid emission factor for the 2021–2023 reporting period: 0.62 tCO2/MWh (0.620 kg CO2/kWh).
  bangladeshGridEmissionFactorKgPerKWh: 0.62, // 0.62 kg CO2 / kWh displaced
  
  treesEquivalentPerTonneCO2: 45,   // ~45 seedling trees grown for 10 years per tonne CO2
  milesDrivenPerKgCO2: 2.5,         // Average EPA vehicle equivalence

  // Clear-Sky Irradiance Model Parameters (FR-5.2)
  solarConstantWPerM2: 1367,      // Extraterrestrial solar constant (W/m²)
  clearSkyClearnessFactor: 0.72,  // Atmospheric clearness coefficient a
  meinelExponent: 0.678,          // Air mass exponent b in Meinel DNI model
  clearSkyDiffuseRatio: 0.12,     // Diffuse sky fraction under clear sky conditions
  groundReflectanceAlbedo: 0.18,  // Ground reflection albedo

  // Unit Conversions
  sqMetersToSqFeet: 10.7639,
} as const;

export type SimulationAssumptions = typeof SIMULATION_ASSUMPTIONS;
