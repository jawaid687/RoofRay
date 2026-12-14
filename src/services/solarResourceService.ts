/**
 * Solar Resource Service — NASA POWER Climatology Integration
 * 
 * Provides real-world, satellite-derived solar irradiance and meteorological data.
 * Authoritative Source: NASA Langley Research Center (LaRC) POWER Project.
 * Open Access & Global Coverage.
 * Parameters:
 *  - ALLSKY_SFC_SW_DWN: All Sky Surface Shortwave Downward Irradiance (kWh/m²/day)
 *  - CLRSKY_SFC_SW_DWN: Clear Sky Surface Shortwave Downward Irradiance (kWh/m²/day)
 *  - T2M: Temperature at 2 Meters (°C)
 *  - ALLSKY_SFC_SW_DIFF: All Sky Surface Shortwave Diffuse Irradiance, horizontal (kWh/m²/day)
 *  - T2M_RANGE: Mean daily temperature range at 2 Meters (°C)
 *  - WS2M: Wind Speed at 2 Meters (m/s)
 * The last three are fetched and stored only; no calculation reads them yet.
 */

export interface MonthlyClimatology {
  month: number; // 1-12
  monthName: string;
  allSkyIrradianceKWhM2Day: number;
  clearSkyIrradianceKWhM2Day: number;
  cloudinessClearnessIndex: number; // all-sky / clear-sky ratio
  ambientTempC: number | null; // Real observed temperature or null if unrecorded (no invented fallbacks)
  // Optional extra climatology. Omitted (never invented) when NASA gives no valid value for the month.
  diffuseIrradianceKWhM2Day?: number; // ALLSKY_SFC_SW_DIFF, horizontal diffuse, kWh/m²/day
  dailyTemperatureRangeC?: number; // T2M_RANGE, mean daily temperature range, °C
  windSpeed2mMS?: number; // WS2M, wind speed at 2 m, m/s
}

export interface SolarResourceData {
  available: boolean;
  latitude: number;
  longitude: number;
  retrievalDate: string;
  source: string;
  license: string;
  annualAverageAllSkyKWhM2Day: number;
  annualAverageClearSkyKWhM2Day: number;
  averageCloudPenaltyPercent: number;
  monthly: MonthlyClimatology[];
  cached: boolean;
  error?: string;
}

const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

/** Bump when the stored shape changes so older cached entries are refetched. v2 added diffuse, T2M_RANGE and WS2M. */
const CACHE_SCHEMA_VERSION = 2;
const CACHE_KEY_PREFIX = `nasa_power_v${CACHE_SCHEMA_VERSION}_`;

/** A valid optional NASA value: finite, non-negative (rejects the -999 fill value and missing months). */
function validOptional(raw: unknown): number | undefined {
  return typeof raw === 'number' && Number.isFinite(raw) && raw >= 0 ? raw : undefined;
}

const MONTH_KEYS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'] as const;

/** Location key used for caching NASA POWER data (coordinates rounded to 0.01°, as requested). */
export function getSolarResourceKey(latitude: number, longitude: number): string {
  return `${Math.round(latitude * 100) / 100}_${Math.round(longitude * 100) / 100}`;
}

export function parseNasaPowerPayload(
  json: any,
  latitude: number,
  longitude: number
): SolarResourceData {
  const roundedLat = Math.round(latitude * 100) / 100;
  const roundedLon = Math.round(longitude * 100) / 100;
  const properties = json?.properties?.parameter;

  if (!properties || !properties.ALLSKY_SFC_SW_DWN) {
    throw new Error('Invalid NASA POWER payload format: missing parameters');
  }

  const allSky = properties.ALLSKY_SFC_SW_DWN;
  const clrSky = properties.CLRSKY_SFC_SW_DWN;
  const t2m = properties.T2M || {};
  const diffuse = properties.ALLSKY_SFC_SW_DIFF || {};
  const tempRange = properties.T2M_RANGE || {};
  const wind = properties.WS2M || {};

  if (!clrSky) {
    throw new Error('Incomplete NASA POWER data: CLRSKY_SFC_SW_DWN parameter is missing');
  }

  const monthly: MonthlyClimatology[] = [];
  let sumAllSky = 0;
  let sumClrSky = 0;

  for (let i = 0; i < 12; i++) {
    const key = MONTH_KEYS[i];
    const rawAll = allSky[key];
    const rawClr = clrSky[key];
    const rawTemp = t2m[key];

    // Strictly validate: never substitute missing clear-sky with all-sky irradiance
    if (typeof rawAll !== 'number' || isNaN(rawAll) || rawAll <= 0) {
      throw new Error(`Incomplete NASA POWER data: Missing or invalid ALLSKY_SFC_SW_DWN for month ${key}`);
    }

    if (typeof rawClr !== 'number' || isNaN(rawClr) || rawClr <= 0) {
      throw new Error(`Incomplete NASA POWER data: Missing or invalid CLRSKY_SFC_SW_DWN for month ${key}`);
    }

    if (rawClr < rawAll) {
      throw new Error(`Physically invalid NASA POWER data: Clear-sky (${rawClr}) is less than all-sky (${rawAll}) for month ${key}`);
    }

    const valAll = rawAll;
    const valClr = rawClr;
    // Real observed temperature or null if unrecorded (never default to 25.0)
    const temp = typeof rawTemp === 'number' && !isNaN(rawTemp) ? Math.round(rawTemp * 10) / 10 : null;

    sumAllSky += valAll;
    sumClrSky += valClr;

    // Optional extras: omitted when missing or fill value, never invented. A diffuse value above
    // global horizontal is physically impossible, so it is dropped too.
    const rawDiff = validOptional(diffuse[key]);
    const diffVal = rawDiff !== undefined && rawDiff <= rawAll ? rawDiff : undefined;
    const rangeVal = validOptional(tempRange[key]);
    const windVal = validOptional(wind[key]);

    monthly.push({
      month: i + 1,
      monthName: MONTH_NAMES[i],
      allSkyIrradianceKWhM2Day: Math.round(valAll * 100) / 100,
      clearSkyIrradianceKWhM2Day: Math.round(valClr * 100) / 100,
      cloudinessClearnessIndex: valClr > 0 ? Math.round((valAll / valClr) * 100) / 100 : 1,
      ambientTempC: temp,
      ...(diffVal !== undefined && { diffuseIrradianceKWhM2Day: diffVal }),
      ...(rangeVal !== undefined && { dailyTemperatureRangeC: rangeVal }),
      ...(windVal !== undefined && { windSpeed2mMS: windVal }),
    });
  }

  const avgAll = Math.round((sumAllSky / 12) * 100) / 100;
  const avgClr = Math.round((sumClrSky / 12) * 100) / 100;
  const avgCloudPenalty = Math.max(0, Math.round(((avgClr - avgAll) / avgClr) * 100));

  return {
    available: true,
    latitude: roundedLat,
    longitude: roundedLon,
    retrievalDate: new Date().toISOString().split('T')[0],
    source: 'NASA POWER (Prediction of Worldwide Energy Resources) Climatology API v2.0',
    license: 'NASA Open Data Policy (Public Domain)',
    annualAverageAllSkyKWhM2Day: avgAll,
    annualAverageClearSkyKWhM2Day: avgClr,
    averageCloudPenaltyPercent: avgCloudPenalty,
    monthly,
    cached: false,
  };
}

export async function fetchNasaSolarResource(
  latitude: number,
  longitude: number
): Promise<SolarResourceData> {
  const roundedLat = Math.round(latitude * 100) / 100;
  const roundedLon = Math.round(longitude * 100) / 100;
  const cacheKey = `${CACHE_KEY_PREFIX}${getSolarResourceKey(latitude, longitude)}`;

  // Check LocalStorage Cache
  if (typeof window !== 'undefined') {
    try {
      const cachedStr = localStorage.getItem(cacheKey);
      if (cachedStr) {
        const cached = JSON.parse(cachedStr);
        // Entries without the current schema marker (lacking the newer fields) are a miss and get refetched.
        if (cached.schemaVersion === CACHE_SCHEMA_VERSION && Date.now() - cached.timestamp < CACHE_TTL_MS) {
          return {
            ...cached.data,
            cached: true,
          };
        }
      }
    } catch {
      // ignore cache read error
    }
  }

  const url = `https://power.larc.nasa.gov/api/temporal/climatology/point?parameters=ALLSKY_SFC_SW_DWN,CLRSKY_SFC_SW_DWN,T2M,ALLSKY_SFC_SW_DIFF,T2M_RANGE,WS2M&community=RE&longitude=${roundedLon}&latitude=${roundedLat}&format=JSON`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000); // 8s timeout

  try {
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (!res.ok) {
      throw new Error(`NASA POWER API HTTP ${res.status}`);
    }

    const json = await res.json();
    const resultData = parseNasaPowerPayload(json, roundedLat, roundedLon);

    // Cache to localStorage
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(
          cacheKey,
          JSON.stringify({ schemaVersion: CACHE_SCHEMA_VERSION, timestamp: Date.now(), data: resultData })
        );
      } catch {
        // ignore cache write error
      }
    }

    return resultData;
  } catch (err: unknown) {
    clearTimeout(timeoutId);
    const msg = err instanceof Error ? err.message : 'Network failure';

    return {
      available: false,
      latitude: roundedLat,
      longitude: roundedLon,
      retrievalDate: new Date().toISOString().split('T')[0],
      source: 'NASA POWER Climatology (Offline / Fallback to Clear-Sky Engine)',
      license: 'NASA Open Data Policy',
      annualAverageAllSkyKWhM2Day: 0,
      annualAverageClearSkyKWhM2Day: 0,
      averageCloudPenaltyPercent: 0,
      monthly: [],
      cached: false,
      error: msg,
    };
  }
}
