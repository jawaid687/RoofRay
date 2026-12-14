import { parseNasaPowerPayload, fetchNasaSolarResource } from '../src/services/solarResourceService';
import { PHYSICS_REFERENCE_LOCATIONS, REFERENCE_LOCATIONS, toNasaPayload } from './fixtures/solarReferenceData';

export async function runNasaResourceTests() {
  console.log('🛰️ Starting Deterministic NASA POWER Climatology Test Suite...\n');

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

  const validMonthKeys = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

  // Helper to build a synthetic mock NASA POWER response
  function buildMockNasaPayload(opts: {
    omitClrSky?: boolean;
    omitAllSky?: boolean;
    missingMonth?: string;
    clrSkyBelowAllSky?: boolean;
    omitTemp?: boolean;
  } = {}) {
    const allSky: Record<string, number> = {};
    const clrSky: Record<string, number> = {};
    const t2m: Record<string, number | null> = {};

    for (const m of validMonthKeys) {
      if (opts.missingMonth === m) continue;
      allSky[m] = 4.5;
      clrSky[m] = opts.clrSkyBelowAllSky && m === 'JUN' ? 3.8 : 5.8;
      t2m[m] = opts.omitTemp ? null : 26.5;
    }

    const parameter: any = {};
    if (!opts.omitAllSky) parameter.ALLSKY_SFC_SW_DWN = allSky;
    if (!opts.omitClrSky) parameter.CLRSKY_SFC_SW_DWN = clrSky;
    if (!opts.omitTemp) parameter.T2M = t2m;

    return {
      properties: { parameter },
    };
  }

  // Test 1: Complete valid response produces 12 months & accurate averages
  const validPayload = buildMockNasaPayload();
  const result = parseNasaPowerPayload(validPayload, 23.81, 90.41);
  assert(result.available === true, 'Valid payload returns available: true');
  assert(result.monthly.length === 12, 'Valid payload produces 12 monthly climatology records');
  assert(result.annualAverageAllSkyKWhM2Day === 4.5, 'Annual all-sky average accurately calculated');
  assert(result.annualAverageClearSkyKWhM2Day === 5.8, 'Annual clear-sky average accurately calculated');
  assert(result.averageCloudPenaltyPercent === 22, 'Cloud penalty percent accurately calculated (5.8 - 4.5 / 5.8 = ~22%)');

  // Test 2: Temperature preservation & nullability (no 25.0 fallback)
  const noTempPayload = buildMockNasaPayload({ omitTemp: true });
  const noTempResult = parseNasaPowerPayload(noTempPayload, 23.81, 90.41);
  assert(noTempResult.monthly[0].ambientTempC === null, 'Missing temperature is strictly null (never defaults to 25.0°C)');
  assert(noTempResult.monthly[11].ambientTempC === null, 'All months preserve null temperature when unrecorded');

  // Test 3: Missing CLRSKY_SFC_SW_DWN must throw error, NEVER substitute all-sky
  let clrSkyErrorCaught = false;
  try {
    const missingClrSkyPayload = buildMockNasaPayload({ omitClrSky: true });
    parseNasaPowerPayload(missingClrSkyPayload, 23.81, 90.41);
  } catch (err: any) {
    clrSkyErrorCaught = true;
    assert(err.message.includes('CLRSKY_SFC_SW_DWN'), 'Missing clear-sky parameter throws descriptive error');
  }
  assert(clrSkyErrorCaught, 'Missing clear-sky data is NEVER substituted with all-sky irradiance');

  // Test 4: Missing ALLSKY_SFC_SW_DWN must throw error
  let allSkyErrorCaught = false;
  try {
    const missingAllSkyPayload = buildMockNasaPayload({ omitAllSky: true });
    parseNasaPowerPayload(missingAllSkyPayload, 23.81, 90.41);
  } catch (err: any) {
    allSkyErrorCaught = true;
    assert(err.message.includes('ALLSKY_SFC_SW_DWN') || err.message.includes('missing parameters'), 'Missing all-sky parameter throws descriptive error');
  }
  assert(allSkyErrorCaught, 'Missing all-sky parameter strictly rejected');

  // Test 5: Missing month data must throw error
  let monthErrorCaught = false;
  try {
    const missingMonthPayload = buildMockNasaPayload({ missingMonth: 'JUL' });
    parseNasaPowerPayload(missingMonthPayload, 23.81, 90.41);
  } catch (err: any) {
    monthErrorCaught = true;
    assert(err.message.includes('Incomplete NASA POWER data'), 'Missing month observation strictly rejected');
  }
  assert(monthErrorCaught, 'Incomplete 11-month response rejected as unavailable');

  // Test 6: Physically invalid data (Clear-sky < All-sky) must throw error
  let physicalErrorCaught = false;
  try {
    const physicalPayload = buildMockNasaPayload({ clrSkyBelowAllSky: true });
    parseNasaPowerPayload(physicalPayload, 23.81, 90.41);
  } catch (err: any) {
    physicalErrorCaught = true;
    assert(err.message.includes('Physically invalid'), 'Clear-sky lower than all-sky rejected as physically invalid');
  }
  assert(physicalErrorCaught, 'Physical constraint enforced: Clear-sky >= All-sky');

  // ---- E2: diffuse, daily temperature range and wind (fetched and stored only) ----
  const MONTH_KEYS = validMonthKeys;
  const london = REFERENCE_LOCATIONS.london;
  const londonPhys = PHYSICS_REFERENCE_LOCATIONS.london.nasa;
  const fullResult = parseNasaPowerPayload(toNasaPayload(london), london.latitude, london.longitude);
  assert(
    MONTH_KEYS.every((k, i) => fullResult.monthly[i].diffuseIrradianceKWhM2Day === londonPhys.diffuse[k]),
    'E2: ALLSKY_SFC_SW_DIFF parsed per month from recorded London payload'
  );
  assert(
    MONTH_KEYS.every((k, i) => fullResult.monthly[i].dailyTemperatureRangeC === londonPhys.dailyTemperatureRangeC[k]),
    'E2: T2M_RANGE parsed per month from recorded London payload'
  );
  assert(
    MONTH_KEYS.every((k, i) => fullResult.monthly[i].windSpeed2mMS === londonPhys.windSpeed2mMS[k]),
    'E2: WS2M parsed per month from recorded London payload'
  );

  // GHI behaviour is unchanged by the extra parameters
  const basePayload: any = toNasaPayload(london);
  delete basePayload.properties.parameter.ALLSKY_SFC_SW_DIFF;
  delete basePayload.properties.parameter.T2M_RANGE;
  delete basePayload.properties.parameter.WS2M;
  const baseResult = parseNasaPowerPayload(basePayload, london.latitude, london.longitude);
  const ghiView = (r: ReturnType<typeof parseNasaPowerPayload>) =>
    JSON.stringify([
      r.annualAverageAllSkyKWhM2Day, r.annualAverageClearSkyKWhM2Day, r.averageCloudPenaltyPercent,
      r.monthly.map((m) => [m.allSkyIrradianceKWhM2Day, m.clearSkyIrradianceKWhM2Day, m.cloudinessClearnessIndex, m.ambientTempC]),
    ]);
  assert(ghiView(fullResult) === ghiView(baseResult), 'E2: GHI, clear-sky, clearness index and temperature identical with and without the new parameters');
  assert(
    baseResult.monthly.every((m) => !('diffuseIrradianceKWhM2Day' in m) && !('dailyTemperatureRangeC' in m) && !('windSpeed2mMS' in m)),
    'E2: payload without the new parameters yields no new fields (nothing invented)'
  );

  // -999 fill value or a missing month yields no value for that month only
  const holey: any = toNasaPayload(london);
  holey.properties.parameter.ALLSKY_SFC_SW_DIFF.MAR = -999;
  delete holey.properties.parameter.T2M_RANGE.APR;
  holey.properties.parameter.WS2M.MAY = -999;
  const holeyResult = parseNasaPowerPayload(holey, london.latitude, london.longitude);
  assert(holeyResult.monthly[2].diffuseIrradianceKWhM2Day === undefined && !('diffuseIrradianceKWhM2Day' in holeyResult.monthly[2]), 'E2: -999 diffuse month is omitted, not invented');
  assert(holeyResult.monthly[3].dailyTemperatureRangeC === undefined, 'E2: missing T2M_RANGE month is omitted');
  assert(holeyResult.monthly[4].windSpeed2mMS === undefined, 'E2: -999 WS2M month is omitted');
  assert(holeyResult.monthly[1].diffuseIrradianceKWhM2Day === londonPhys.diffuse.FEB && holeyResult.monthly[5].windSpeed2mMS === londonPhys.windSpeed2mMS.JUN, 'E2: valid months next to a gap keep their values');
  assert(holeyResult.available === true && ghiView(holeyResult) === ghiView(baseResult), 'E2: gaps in the new parameters never affect availability or GHI');

  // Request URL and cache behaviour (fetch and localStorage are faked; no network)
  const g: any = globalThis;
  const savedWindow = g.window, savedStorage = g.localStorage, savedFetch = g.fetch;
  const store = new Map<string, string>();
  g.window = {};
  g.localStorage = {
    getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
    setItem: (k: string, v: string) => { store.set(k, v); },
    removeItem: (k: string) => { store.delete(k); },
  };
  const requested: string[] = [];
  g.fetch = async (url: string) => {
    requested.push(url);
    return { ok: true, status: 200, json: async () => toNasaPayload(london) };
  };
  try {
    store.set('nasa_power_other_app_key', 'keep');
    const unrelated = 'unrelated_key';
    store.set(unrelated, 'keep');
    const oldKey = `nasa_power_${london.latitude}_${london.longitude}`;
    // An entry under the old key (written before E2, no new fields) must not be served
    store.set(oldKey, JSON.stringify({ timestamp: Date.now(), data: { ...baseResult, cached: false } }));

    const first = await fetchNasaSolarResource(london.latitude, london.longitude);
    assert(requested.length === 1, 'E2: old-key cache entry is ignored and NASA is refetched');
    const params = new URL(requested[0]).searchParams.get('parameters') || '';
    assert(
      ['ALLSKY_SFC_SW_DWN', 'CLRSKY_SFC_SW_DWN', 'T2M', 'ALLSKY_SFC_SW_DIFF', 'T2M_RANGE', 'WS2M'].every((p) => params.split(',').includes(p)),
      'E2: request URL asks for the three new parameters plus the existing ones', params
    );
    assert(first.available && first.cached === false && first.monthly[0].windSpeed2mMS === londonPhys.windSpeed2mMS.JAN, 'E2: fetch returns the new fields');
    const v2Keys = [...store.keys()].filter((k) => k.startsWith('nasa_power_v2_'));
    assert(v2Keys.length === 1, 'E2: result is cached under a versioned key (nasa_power_v2_...)', v2Keys.join());

    const second = await fetchNasaSolarResource(london.latitude, london.longitude);
    assert(requested.length === 1 && second.cached === true && second.monthly[0].dailyTemperatureRangeC === londonPhys.dailyTemperatureRangeC.JAN, 'E2: complete cached entry is served without refetching');

    // A versioned-key entry that lacks the new fields (no schema marker) is a miss
    store.set(v2Keys[0], JSON.stringify({ timestamp: Date.now(), data: { ...baseResult, cached: false } }));
    await fetchNasaSolarResource(london.latitude, london.longitude);
    assert(requested.length === 2, 'E2: cached entry lacking the new fields triggers a refetch');

    assert(store.get(unrelated) === 'keep' && store.get('nasa_power_other_app_key') === 'keep', 'E2: unrelated localStorage keys are untouched');
  } finally {
    g.window = savedWindow; g.localStorage = savedStorage; g.fetch = savedFetch;
    if (savedWindow === undefined) delete g.window;
    if (savedStorage === undefined) delete g.localStorage;
    if (savedFetch === undefined) delete g.fetch;
  }

  console.log(`\n========================================`);
  console.log(`NASA Resource Tests: ${passed} passed, ${failed} failed.`);
  console.log(`========================================\n`);

  if (failed > 0) {
    process.exit(1);
  }

  return { passed, failed };
}

if (process.argv[1]?.endsWith('nasaResource.test.ts')) {
  runNasaResourceTests().catch((e) => { console.error(e); process.exit(1); });
}
