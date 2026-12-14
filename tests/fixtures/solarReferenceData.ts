/**
 * Recorded external reference data for the canonical yield model tests.
 * These are real API responses captured once; tests never call the network.
 *
 * NASA POWER climatology (monthly-mean daily irradiation, kWh/m²/day):
 *   https://power.larc.nasa.gov/api/temporal/climatology/point
 *     ?parameters=ALLSKY_SFC_SW_DWN,CLRSKY_SFC_SW_DWN&community=RE&latitude=<lat>&longitude=<lon>&format=JSON
 *   Retrieved 2026-12-12. API v2.10.2, source SYN1DEG, climatology period January 2001 - December 2025.
 *
 * PVGIS 5.3 PVcalc (EU Joint Research Centre), used only as an independent comparison:
 *   https://re.jrc.ec.europa.eu/api/v5_3/PVcalc
 *     ?lat=<lat>&lon=<lon>&peakpower=1&loss=14&angle=10&aspect=0&mountingplace=free&outputformat=json
 *   Retrieved 2026-12-12. 1 kWp crystalline-Si, 14% system loss, 10° tilt facing south (aspect 0),
 *   free-standing. Radiation DB: PVGIS-ERA5 (Dhaka, Phoenix), PVGIS-SARAH3 (London); 2005-2023;
 *   horizon shading from DEM included. PVGIS models temperature and angular losses separately
 *   from the 14% system loss, so it is not an identical loss convention to RoofRay's PR 0.82.
 */

export interface NasaMonthlyRecord {
  [month: string]: number;
}

export interface ReferenceLocation {
  id: string;
  latitude: number;   // as requested from NASA POWER (rounded to 0.01°)
  longitude: number;
  timezone: string;
  nasaAllSky: NasaMonthlyRecord;   // ALLSKY_SFC_SW_DWN
  nasaClearSky: NasaMonthlyRecord; // CLRSKY_SFC_SW_DWN
  pvgisAnnualKWhPerKWp: number;     // outputs.totals.fixed.E_y
  pvgisMonthlyKWhPerKWp: number[];  // outputs.monthly.fixed[].E_m
}

export const REFERENCE_LOCATIONS: Record<'dhaka' | 'phoenix' | 'london', ReferenceLocation> = {
  dhaka: {
    id: 'dhaka',
    latitude: 23.81,
    longitude: 90.41,
    timezone: 'Asia/Dhaka',
    nasaAllSky: { JAN: 3.6233, FEB: 4.6032, MAR: 5.2853, APR: 5.4965, MAY: 5.2361, JUN: 4.4378, JUL: 4.3798, AUG: 4.5518, SEP: 4.3258, OCT: 4.3915, NOV: 4.2132, DEC: 3.5177 },
    nasaClearSky: { JAN: 4.038, FEB: 4.9267, MAR: 5.8373, APR: 6.4469, MAY: 6.6732, JUN: 6.7596, JUL: 6.99, AUG: 6.7579, SEP: 6.1438, OCT: 5.4156, NOV: 4.5727, DEC: 3.9026 },
    pvgisAnnualKWhPerKWp: 1325.18,
    pvgisMonthlyKWhPerKWp: [120.82, 120.85, 140.82, 129.38, 115.26, 92.49, 90.75, 94.72, 94.78, 105.87, 109.94, 109.52],
  },
  phoenix: {
    id: 'phoenix',
    latitude: 33.45,
    longitude: -112.07,
    timezone: 'America/Phoenix',
    nasaAllSky: { JAN: 3.432, FEB: 4.4314, MAR: 5.8872, APR: 7.2782, MAY: 8.1689, JUN: 8.4958, JUL: 7.4866, AUG: 6.9103, SEP: 6.1613, OCT: 5.0069, NOV: 3.78, DEC: 3.0816 },
    nasaClearSky: { JAN: 3.9521, FEB: 5.0902, MAR: 6.5203, APR: 7.7918, MAY: 8.5565, JUN: 8.7602, JUL: 8.1334, AUG: 7.4722, SEP: 6.5501, OCT: 5.3518, NOV: 4.1669, DEC: 3.5974 },
    pvgisAnnualKWhPerKWp: 1707.78,
    pvgisMonthlyKWhPerKWp: [105.93, 116.66, 155.76, 173.91, 185.88, 175.87, 161.61, 153.9, 141.16, 133.69, 108.16, 95.26],
  },
  london: {
    id: 'london',
    latitude: 51.51,
    longitude: -0.13,
    timezone: 'Europe/London',
    nasaAllSky: { JAN: 0.8366, FEB: 1.5079, MAR: 2.6426, APR: 4.0387, MAY: 4.8749, JUN: 5.2968, JUL: 5.0887, AUG: 4.1856, SEP: 3.2347, OCT: 1.8506, NOV: 0.9874, DEC: 0.6619 },
    nasaClearSky: { JAN: 1.4386, FEB: 2.5618, MAR: 4.2206, APR: 6.0413, MAY: 7.4882, JUN: 8.0462, JUL: 7.6272, AUG: 6.3838, SEP: 4.7479, OCT: 2.9774, NOV: 1.6745, DEC: 1.1364 },
    pvgisAnnualKWhPerKWp: 920.49,
    pvgisMonthlyKWhPerKWp: [26.0, 39.16, 73.48, 107.36, 121.09, 127.61, 126.89, 107.86, 84.18, 53.53, 31.72, 21.63],
  },
};

/** Wraps a reference location as a NASA POWER API payload for parseNasaPowerPayload. */
export function toNasaPayload(loc: ReferenceLocation) {
  const physics = PHYSICS_REFERENCE_LOCATIONS[loc.id as keyof typeof PHYSICS_REFERENCE_LOCATIONS]?.nasa;
  return {
    properties: {
      parameter: {
        ALLSKY_SFC_SW_DWN: { ...loc.nasaAllSky },
        CLRSKY_SFC_SW_DWN: { ...loc.nasaClearSky },
        ...(physics && {
          ALLSKY_SFC_SW_DIFF: { ...physics.diffuse },
          T2M: { ...physics.airTemperatureC },
          T2M_RANGE: { ...physics.dailyTemperatureRangeC },
          WS2M: { ...physics.windSpeed2mMS },
        }),
      },
    },
  };
}

// -------------------------------------------------------------------------------------------------
// A2 physics reference fixtures: diffuse irradiance, temperature, wind and PVGIS plane-of-array data
// -------------------------------------------------------------------------------------------------

/**
 * Additional recorded reference data for physics work (diffuse split, temperature and angular
 * losses). Fixtures only: no model reads these values. Same coordinates as REFERENCE_LOCATIONS.
 * Every number is copied from the API response; nothing is estimated or filled in.
 *
 * NASA POWER climatology, same endpoint and point as above:
 *   ?parameters=ALLSKY_SFC_SW_DWN,CLRSKY_SFC_SW_DWN,ALLSKY_SFC_SW_DIFF,T2M,T2M_MAX,WS2M&community=RE
 *   Retrieved 2026-12-14. API v2.10.2, sources MERRA2, SYN1DEG, POWER; climatology period
 *   January 2001 - December 2025; time standard LST. The ALLSKY_SFC_SW_DWN and CLRSKY_SFC_SW_DWN
 *   values in this response are identical to the 2026-12-12 capture above.
 *   - ALLSKY_SFC_SW_DIFF: all-sky surface shortwave diffuse irradiation on a horizontal surface,
 *     monthly-mean daily total, kWh/m²/day (API units "kW-hr/m^2/day").
 *   - T2M: air temperature at 2 m, monthly mean, °C.
 *   - T2M_MAX: air temperature at 2 m, maximum, °C. This is an extreme, not an average of daily
 *     maxima: NASA's processing notes say extreme-value parameters such as T2M_MAX "retain the
 *     instantaneous hourly extreme rather than averaging" (power.larc.nasa.gov/docs/methodology/
 *     data/processing/). Checked for London against the daily API (2001-2025): each monthly value
 *     equals one day's daily T2M_MAX in the period; in 4 months the current daily series has a higher
 *     day. Do not use as a typical daily maximum or as module operating temperature. The climatology
 *     T2M_MAX_AVG is not a typical daily maximum either: for London it gives JAN 11.59 and JUL 28.70 °C,
 *     close to the yearly monthly maxima averaged over the years (11.72, 28.99), while the mean of the
 *     daily T2M_MAX values is 6.89 and 22.66 °C. A typical daily maximum needs the daily API.
 *   - WS2M: wind speed at 2 m, monthly mean, m/s.
 *   - T2M_RANGE (dailyTemperatureRangeC): mean daily temperature range (daily max minus daily min of
 *     air temperature at 2 m), monthly mean, °C. Fetched separately from the same endpoint and points
 *     (?parameters=T2M_RANGE&community=RE), retrieved 2026-12-14, API v2.10.2. Verified against the daily
 *     API for London: JAN 5.33 vs 5.44 and JUL 10.02 vs 10.08 from the mean of the daily ranges.
 *   - annual: the response's ANN values. For the means these equal the day-weighted mean of the
 *     months to within 0.01; for T2M_MAX it is the highest month.
 *   - nasa.elevationM: geometry.coordinates[2] of the response. The API gives no unit for it; metres
 *     is assumed (it matches the site elevations to within tens of metres).
 *
 * PVGIS 5.3 PVcalc, same request and system as above (1 kWp c-Si, 14% system loss, 10° tilt,
 * facing south, free-standing, horizon from DEM, 2005-2023). Retrieved 2026-12-14; the monthly E_m
 * and E_y values are identical to the 2026-12-12 capture above.
 *   - planeOfArrayMonthlyKWhPerM2: outputs.monthly.fixed[].H(i)_m, average monthly sum of global
 *     irradiation on the module plane, kWh/m²/month.
 *   - planeOfArrayAnnualKWhPerM2: outputs.totals.fixed.H(i)_y, kWh/m²/year.
 *   - angleOfIncidenceLossPercent: outputs.totals.fixed.l_aoi, %, annual (PVGIS gives no monthly value).
 *   - temperatureIrradianceLossPercent: outputs.totals.fixed.l_tg, %, annual; PVGIS combines module
 *     temperature and low-irradiance losses in this one figure and gives no monthly value.
 *   - spectralLossPercent: outputs.totals.fixed.l_spec exactly as returned: PVGIS sends it as text,
 *     and for Phoenix the text is "?(0)", not a number. PVGIS does not explain this value in the
 *     response; the loss chain below reproduces E_y when it is taken as 0.
 *   - totalLossPercent: outputs.totals.fixed.l_total, %.
 *   PVGIS gives only "%" as the unit. The losses chain as factors, in this order:
 *   E_y = H(i)_y x (1 + l_aoi) x (1 + l_spec) x (1 + l_tg) x (1 - system loss 14%) = H(i)_y x (1 + l_total),
 *   which the recorded values reproduce (Phoenix with l_spec 0). So only l_aoi is relative to the
 *   plane-of-array irradiation; each later loss applies to what is left.
 *   - radiationDb and elevationM: as reported in inputs (PVGIS uses its own elevation, not NASA's).
 */
export interface NasaClimateReference {
  elevationM: number;
  diffuse: NasaMonthlyRecord;            // ALLSKY_SFC_SW_DIFF, kWh/m²/day
  airTemperatureC: NasaMonthlyRecord;    // T2M, °C (monthly mean)
  maxAirTemperatureC: NasaMonthlyRecord; // T2M_MAX, °C (extreme, see above)
  windSpeed2mMS: NasaMonthlyRecord;      // WS2M, m/s
  dailyTemperatureRangeC: NasaMonthlyRecord; // T2M_RANGE, °C (mean daily range)
  annual: { ALLSKY_SFC_SW_DIFF: number; T2M: number; T2M_MAX: number; WS2M: number; T2M_RANGE: number };
}

export interface PvgisPlaneOfArrayReference {
  radiationDb: string;
  elevationM: number;
  planeOfArrayMonthlyKWhPerM2: number[]; // H(i)_m, Jan..Dec
  planeOfArrayAnnualKWhPerM2: number;    // H(i)_y
  angleOfIncidenceLossPercent: number;   // l_aoi (annual)
  temperatureIrradianceLossPercent: number; // l_tg (annual)
  spectralLossPercent: string;           // l_spec, verbatim text (may be "?(0)")
  totalLossPercent: number;              // l_total (annual)
}

export interface PhysicsReferenceLocation {
  id: string;
  latitude: number;
  longitude: number;
  nasa: NasaClimateReference;
  pvgis: PvgisPlaneOfArrayReference;
}

export const PHYSICS_REFERENCE_LOCATIONS: Record<'dhaka' | 'phoenix' | 'london', PhysicsReferenceLocation> = {
  dhaka: {
    id: 'dhaka',
    latitude: 23.81,
    longitude: 90.41,
    nasa: {
      elevationM: 10.06,
      diffuse: { JAN: 1.6901, FEB: 1.9538, MAR: 2.3758, APR: 2.8627, MAY: 2.9148, JUN: 2.8325, JUL: 2.832, AUG: 2.8836, SEP: 2.6213, OCT: 2.021, NOV: 1.5614, DEC: 1.476 },
      airTemperatureC: { JAN: 17.65, FEB: 21.68, MAR: 26.74, APR: 29.55, MAY: 29.61, JUN: 28.77, JUL: 28.39, AUG: 28.24, SEP: 27.79, OCT: 26.14, NOV: 22.54, DEC: 18.87 },
      maxAirTemperatureC: { JAN: 30.24, FEB: 36.53, MAR: 41.2, APR: 42.54, MAY: 41.61, JUN: 39.14, JUL: 34.66, AUG: 34.55, SEP: 33.74, OCT: 33.26, NOV: 31.94, DEC: 30.4 },
      windSpeed2mMS: { JAN: 1.47, FEB: 1.58, MAR: 1.84, APR: 2.41, MAY: 2.39, JUN: 2.76, JUL: 2.92, AUG: 2.42, SEP: 1.83, OCT: 1.34, NOV: 1.19, DEC: 1.25 },
      dailyTemperatureRangeC: { JAN: 13.42, FEB: 14.37, MAR: 14.48, APR: 11.8, MAY: 8.44, JUN: 5.43, JUL: 5.07, AUG: 5.15, SEP: 5.21, OCT: 7.08, NOV: 10.09, DEC: 11.67 },
      annual: { ALLSKY_SFC_SW_DIFF: 2.3369, T2M: 25.51, T2M_MAX: 42.54, WS2M: 1.95, T2M_RANGE: 9.33 },
    },
    pvgis: {
      radiationDb: 'PVGIS-ERA5',
      elevationM: 18.0,
      planeOfArrayMonthlyKWhPerM2: [156.93, 160.7, 191.41, 175.14, 154.24, 123.69, 121.79, 125.29, 126.26, 141.26, 146.6, 142.5],
      planeOfArrayAnnualKWhPerM2: 1765.79,
      angleOfIncidenceLossPercent: -2.79,
      temperatureIrradianceLossPercent: -10.83,
      spectralLossPercent: '0.67',
      totalLossPercent: -24.95,
    },
  },
  phoenix: {
    id: 'phoenix',
    latitude: 33.45,
    longitude: -112.07,
    nasa: {
      elevationM: 494.49,
      diffuse: { JAN: 0.9797, FEB: 1.2706, MAR: 1.4933, APR: 1.5938, MAY: 1.5917, JUN: 1.3858, JUL: 1.8936, AUG: 1.6267, SEP: 1.2401, OCT: 1.0214, NOV: 0.9094, DEC: 0.9187 },
      airTemperatureC: { JAN: 11.41, FEB: 12.87, MAR: 16.84, APR: 20.61, MAY: 25.92, JUN: 31.96, JUL: 33.91, AUG: 32.96, SEP: 29.97, OCT: 23.42, NOV: 16.82, DEC: 10.98 },
      maxAirTemperatureC: { JAN: 30.03, FEB: 29.95, MAR: 36.99, APR: 39.92, MAY: 44.16, JUN: 48.57, JUL: 47.43, AUG: 46.58, SEP: 45.82, OCT: 40.99, NOV: 36.35, DEC: 28.39 },
      windSpeed2mMS: { JAN: 1.92, FEB: 1.87, MAR: 1.94, APR: 2.2, MAY: 2.2, JUN: 2.19, JUL: 2.02, AUG: 1.75, SEP: 1.91, OCT: 1.94, NOV: 1.95, DEC: 1.82 },
      dailyTemperatureRangeC: { JAN: 13.93, FEB: 14.33, MAR: 15.77, APR: 16.72, MAY: 17.03, JUN: 17.34, JUL: 13.77, AUG: 13.43, SEP: 14.5, OCT: 14.97, NOV: 14.19, DEC: 13.39 },
      annual: { ALLSKY_SFC_SW_DIFF: 1.3279, T2M: 22.35, T2M_MAX: 48.57, WS2M: 1.97, T2M_RANGE: 14.95 },
    },
    pvgis: {
      radiationDb: 'PVGIS-ERA5',
      elevationM: 337.0,
      planeOfArrayMonthlyKWhPerM2: [133.82, 149.34, 203.85, 233.37, 255.02, 249.06, 229.27, 217.83, 196.22, 179.36, 140.64, 120.12],
      planeOfArrayAnnualKWhPerM2: 2307.91,
      angleOfIncidenceLossPercent: -2.83,
      temperatureIrradianceLossPercent: -11.45,
      spectralLossPercent: '?(0)',
      totalLossPercent: -26.0,
    },
  },
  london: {
    id: 'london',
    latitude: 51.51,
    longitude: -0.13,
    nasa: {
      elevationM: 73.15,
      diffuse: { JAN: 0.4553, FEB: 0.8201, MAR: 1.4549, APR: 2.1386, MAY: 2.6222, JUN: 2.9278, JUL: 2.7278, AUG: 2.3213, SEP: 1.7069, OCT: 1.0063, NOV: 0.533, DEC: 0.3636 },
      airTemperatureC: { JAN: 4.14, FEB: 4.27, MAR: 6.09, APR: 9.02, MAY: 12.27, JUN: 15.48, JUL: 17.63, AUG: 17.31, SEP: 14.65, OCT: 11.29, NOV: 7.33, DEC: 4.79 },
      maxAirTemperatureC: { JAN: 12.99, FEB: 16.88, MAR: 19.38, APR: 25.19, MAY: 26.47, JUN: 28.96, JUL: 33.96, AUG: 32.79, SEP: 27.94, OCT: 27.07, NOV: 17.67, DEC: 13.94 },
      windSpeed2mMS: { JAN: 3.87, FEB: 3.88, MAR: 3.66, APR: 3.12, MAY: 3.17, JUN: 2.97, JUL: 2.99, AUG: 3.04, SEP: 3.12, OCT: 3.45, NOV: 3.43, DEC: 3.63 },
      dailyTemperatureRangeC: { JAN: 5.33, FEB: 6.32, MAR: 7.92, APR: 9.53, MAY: 9.7, JUN: 9.87, JUL: 10.02, AUG: 9.8, SEP: 9.62, OCT: 7.63, NOV: 6.01, DEC: 4.97 },
      annual: { ALLSKY_SFC_SW_DIFF: 1.5931, T2M: 10.39, T2M_MAX: 33.96, WS2M: 3.36, T2M_RANGE: 8.07 },
    },
    pvgis: {
      radiationDb: 'PVGIS-SARAH3',
      elevationM: 25.0,
      planeOfArrayMonthlyKWhPerM2: [32.56, 47.93, 88.46, 131.87, 150.88, 161.48, 162.73, 137.29, 105.54, 66.62, 39.85, 27.8],
      planeOfArrayAnnualKWhPerM2: 1153.01,
      angleOfIncidenceLossPercent: -4.02,
      temperatureIrradianceLossPercent: -4.98,
      spectralLossPercent: '1.79',
      totalLossPercent: -20.17,
    },
  },
};
