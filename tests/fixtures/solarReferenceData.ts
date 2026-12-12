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
  return {
    properties: {
      parameter: {
        ALLSKY_SFC_SW_DWN: { ...loc.nasaAllSky },
        CLRSKY_SFC_SW_DWN: { ...loc.nasaClearSky },
      },
    },
  };
}
