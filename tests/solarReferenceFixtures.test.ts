/**
 * A2 fixture validation: the recorded NASA POWER and PVGIS reference data are complete, in the
 * stated units and consistent with each other. These tests check the data only; no model uses it.
 */

import { PHYSICS_REFERENCE_LOCATIONS, REFERENCE_LOCATIONS, NasaMonthlyRecord } from './fixtures/solarReferenceData';

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'] as const;
// Mean month lengths over 2001-2025 (6 leap years in 25), for NASA's day-weighted ANN.
const DAYS = [31, 28.24, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const SYSTEM_LOSS = 0.14; // the PVGIS request's loss=14

/** Peak months the recorded data must show (guards against months copied in the wrong order). */
const PEAKS = {
  dhaka: { poa: 'MAR', diffuse: 'MAY', t2m: 'MAY', poaLow: 'JUL' },
  phoenix: { poa: 'MAY', diffuse: 'JUL', t2m: 'JUL', poaLow: 'DEC' },
  london: { poa: 'JUL', diffuse: 'JUN', t2m: 'JUL', poaLow: 'DEC' },
} as const;

export function runSolarReferenceFixtureTests() {
  console.log('📚 Starting Solar Reference Fixture Tests (A2)...\n');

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

  const values = (r: NasaMonthlyRecord) => MONTHS.map((m) => r[m]);
  const isComplete = (r: NasaMonthlyRecord) =>
    Object.keys(r).length === 12 && MONTHS.every((m) => typeof r[m] === 'number' && Number.isFinite(r[m]) && r[m] !== -999);
  const dayWeightedMean = (r: NasaMonthlyRecord) => values(r).reduce((s, v, i) => s + v * DAYS[i], 0) / DAYS.reduce((a, b) => a + b, 0);

  const ids = ['dhaka', 'phoenix', 'london'] as const;
  assert(Object.keys(PHYSICS_REFERENCE_LOCATIONS).sort().join() === [...ids].sort().join(), 'Fixtures: Dhaka, Phoenix and London are present');

  for (const id of ids) {
    const loc = PHYSICS_REFERENCE_LOCATIONS[id];
    const base = REFERENCE_LOCATIONS[id];
    const { nasa, pvgis } = loc;

    assert(loc.id === id && loc.latitude === base.latitude && loc.longitude === base.longitude, `${id}: same point as the existing fixtures`);

    // NASA POWER: complete, no fill values, units in plausible ranges.
    const records = { diffuse: nasa.diffuse, airTemperatureC: nasa.airTemperatureC, maxAirTemperatureC: nasa.maxAirTemperatureC, windSpeed2mMS: nasa.windSpeed2mMS, dailyTemperatureRangeC: nasa.dailyTemperatureRangeC };
    assert(Object.values(records).every(isComplete), `${id}: NASA records have all 12 months and no fill values`);
    assert(
      MONTHS.every((m) => nasa.diffuse[m] > 0 && nasa.diffuse[m] <= base.nasaAllSky[m]),
      `${id}: diffuse irradiation (kWh/m²/day) is positive and never above global horizontal`
    );
    assert(values(nasa.airTemperatureC).every((t) => t > -60 && t < 60), `${id}: T2M in °C range`);
    assert(values(nasa.maxAirTemperatureC).every((t) => t > -60 && t < 60), `${id}: T2M_MAX in °C range (not kelvin)`);
    assert(
      MONTHS.every((m) => nasa.maxAirTemperatureC[m] >= nasa.airTemperatureC[m] && nasa.maxAirTemperatureC[m] - nasa.airTemperatureC[m] < 30),
      `${id}: T2M_MAX is above the monthly mean T2M by less than 30 °C`
    );
    assert(values(nasa.windSpeed2mMS).every((w) => w >= 0 && w < 12), `${id}: WS2M in a climatological m/s range (not km/h)`);
    assert(values(nasa.dailyTemperatureRangeC).every((r) => r > 0 && r < 30), `${id}: T2M_RANGE is a positive daily range in °C below 30`);
    assert(Math.abs(nasa.annual.T2M_RANGE - dayWeightedMean(nasa.dailyTemperatureRangeC)) <= 0.01, `${id}: T2M_RANGE ANN matches the day-weighted mean of the months`);
    assert(nasa.airTemperatureC.JUL > nasa.airTemperatureC.JAN, `${id}: northern-hemisphere seasons (July warmer than January)`);

    // NASA's ANN values: day-weighted means of the months; T2M_MAX is the highest month.
    for (const [key, record] of [['ALLSKY_SFC_SW_DIFF', nasa.diffuse], ['T2M', nasa.airTemperatureC], ['WS2M', nasa.windSpeed2mMS]] as const) {
      const mean = dayWeightedMean(record);
      assert(Math.abs(nasa.annual[key] - mean) <= 0.01, `${id}: ${key} ANN matches the day-weighted mean of the months`, `${nasa.annual[key]} vs ${mean.toFixed(4)}`);
    }
    assert(nasa.annual.T2M_MAX === Math.max(...values(nasa.maxAirTemperatureC)), `${id}: T2M_MAX ANN is the highest month (an extreme, not a mean)`);

    // Seasonal shape: catches months recorded in the wrong order.
    const argmax = (r: Record<string, number>) => MONTHS.reduce((best, m) => (r[m] > r[best] ? m : best), MONTHS[0]);
    const poaRecord = Object.fromEntries(MONTHS.map((m, i) => [m, pvgis.planeOfArrayMonthlyKWhPerM2[i]]));
    const minPoa = MONTHS.reduce((best, m) => (poaRecord[m] < poaRecord[best] ? m : best), MONTHS[0]);
    assert(
      argmax(poaRecord) === PEAKS[id].poa && argmax(nasa.diffuse) === PEAKS[id].diffuse && argmax(nasa.airTemperatureC) === PEAKS[id].t2m && minPoa === PEAKS[id].poaLow,
      `${id}: peak months of H(i)_m, diffuse and T2M, and the lowest H(i)_m month, are as recorded by the sources`,
      `${argmax(poaRecord)} ${argmax(nasa.diffuse)} ${argmax(nasa.airTemperatureC)} ${minPoa}`
    );

    // PVGIS plane-of-array irradiation and losses.
    const poa = pvgis.planeOfArrayMonthlyKWhPerM2;
    assert(poa.length === 12 && poa.every((h) => Number.isFinite(h) && h > 0), `${id}: PVGIS H(i)_m has 12 positive months`);
    const poaSum = poa.reduce((a, b) => a + b, 0);
    assert(Math.abs(poaSum - pvgis.planeOfArrayAnnualKWhPerM2) <= 0.1, `${id}: monthly H(i)_m sum to H(i)_y (kWh/m²/month vs /year)`, `${poaSum.toFixed(2)} vs ${pvgis.planeOfArrayAnnualKWhPerM2}`);
    const ratios = poa.map((h, i) => base.pvgisMonthlyKWhPerKWp[i] / h);
    assert(ratios.every((r) => r > 0.65 && r < 0.85), `${id}: PVGIS E_m / H(i)_m is a monthly performance ratio between 0.65 and 0.85 for 1 kWp`, ratios.map((r) => r.toFixed(3)).join(' '));
    const nasaHorizontalAnnual = dayWeightedMean(base.nasaAllSky) * 365.25;
    assert(
      Math.abs(pvgis.planeOfArrayAnnualKWhPerM2 / nasaHorizontalAnnual - 1) < 0.2,
      `${id}: PVGIS 10° plane-of-array and NASA horizontal annual irradiation agree within 20% (different datasets)`,
      `${pvgis.planeOfArrayAnnualKWhPerM2} vs ${nasaHorizontalAnnual.toFixed(1)}`
    );
    assert(pvgis.angleOfIncidenceLossPercent < 0 && pvgis.angleOfIncidenceLossPercent > -10, `${id}: l_aoi is a loss between 0 and -10%`);
    assert(pvgis.temperatureIrradianceLossPercent < 0 && pvgis.temperatureIrradianceLossPercent > -20, `${id}: l_tg is a loss between 0 and -20%`);

    // PVGIS losses chain as factors: E_y = H(i)_y x (1+l_aoi)(1+l_spec)(1+l_tg)(1-system loss) = H(i)_y x (1+l_total).
    const spec = Number(pvgis.spectralLossPercent);
    const specFactor = 1 + (Number.isFinite(spec) ? spec : 0) / 100;
    const chain = (1 + pvgis.angleOfIncidenceLossPercent / 100) * specFactor * (1 + pvgis.temperatureIrradianceLossPercent / 100) * (1 - SYSTEM_LOSS);
    const energyRatio = base.pvgisAnnualKWhPerKWp / pvgis.planeOfArrayAnnualKWhPerM2;
    assert(Math.abs(chain - energyRatio) < 0.0005 && Math.abs(1 + pvgis.totalLossPercent / 100 - energyRatio) < 0.0005,
      `${id}: l_aoi, l_spec, l_tg and the 14% system loss reproduce E_y / H(i)_y and l_total`, `${chain.toFixed(4)} vs ${energyRatio.toFixed(4)}`);
    assert(['PVGIS-ERA5', 'PVGIS-SARAH3'].includes(pvgis.radiationDb) && pvgis.elevationM >= 0, `${id}: PVGIS radiation database and elevation recorded`);
  }

  // Cross-location physics that the recorded data must show.
  const diffuseFraction = (id: 'dhaka' | 'phoenix' | 'london') =>
    PHYSICS_REFERENCE_LOCATIONS[id].nasa.annual.ALLSKY_SFC_SW_DIFF / dayWeightedMean(REFERENCE_LOCATIONS[id].nasaAllSky);
  assert(diffuseFraction('phoenix') < diffuseFraction('dhaka'), 'Physics: desert Phoenix has a lower diffuse fraction than monsoon Dhaka',
    `${diffuseFraction('phoenix').toFixed(3)} vs ${diffuseFraction('dhaka').toFixed(3)}`);
  assert(
    PHYSICS_REFERENCE_LOCATIONS.phoenix.pvgis.temperatureIrradianceLossPercent < PHYSICS_REFERENCE_LOCATIONS.london.pvgis.temperatureIrradianceLossPercent,
    'Physics: hot Phoenix loses more to temperature than London'
  );
  for (const id of ['dhaka', 'phoenix', 'london'] as const) {
    const { pvgis } = PHYSICS_REFERENCE_LOCATIONS[id];
    assert(Math.abs(pvgis.temperatureIrradianceLossPercent) > Math.abs(pvgis.angleOfIncidenceLossPercent),
      `Provenance: ${id} temperature loss is larger than its angle-of-incidence loss, as PVGIS reported (l_tg and l_aoi not swapped)`);
  }
  assert(PHYSICS_REFERENCE_LOCATIONS.phoenix.pvgis.spectralLossPercent === '?(0)', 'Provenance: Phoenix l_spec is kept as the text PVGIS sent, not converted');

  console.log(`\n========================================`);
  console.log(`Solar Reference Fixture Tests: ${passed} passed, ${failed} failed.`);
  console.log(`========================================\n`);
  return { passed, failed };
}
