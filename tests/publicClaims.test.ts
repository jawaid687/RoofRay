/** Reports and public pages claim only what has been checked: no validated twin, no standards compliance. */
import { readFileSync } from 'node:fs';
import { translations } from '../src/i18n/translations';
import { useSolarStore } from '../src/store/useSolarStore';
import { parseNasaPowerPayload } from '../src/services/solarResourceService';
import { REFERENCE_LOCATIONS, toNasaPayload } from './fixtures/solarReferenceData';

/** The pitched demo path (choose Dhaka, then Run Demo) on the recorded NASA POWER data. */
async function runPitchedDemo() {
  const before = useSolarStore.getState();
  const s = () => useSolarStore.getState();
  try {
    s().resetFinancialDefaults();
    s().setCityPreset('dhaka');
    s().selectBuilding('bldg-3');
    s().setSolarResource(parseNasaPowerPayload(toNasaPayload(REFERENCE_LOCATIONS.dhaka), s().location.latitude, s().location.longitude));
    s().startDemoTour();
    for (let i = 0; i < 300 && (s().demoStep !== 6 || s().layoutStatus === 'generating'); i++) await new Promise((r) => setTimeout(r, 100));
    const estimate = () => ({
      environmental: s().environmentalResult,
      highlights: s().solarRecommendation?.technicalHighlights ?? [],
    });
    const demo = { panels: s().placedPanels.length, energy: s().energyProfile, financial: s().financialResult, ...estimate() };
    s().setCustomFinancials({ emissionFactor: 0.7 });
    return { ...demo, customEmissions: estimate() };
  } finally {
    s().stopDemoTour();
    s().setCurrency(before.currency); // the store also keeps the currency outside its state
    useSolarStore.setState(before, true);

    s().setCustomFinancials({
      tariff: before.customElectricityTariff,
      costPerKW: before.customCostPerKW,
      baseCost: before.customBaseCost,
      emissionFactor: before.customGridEmissionFactor,
      exportCreditRatio: before.customExportCreditRatio,
    });
  }
}

export async function runPublicClaimsTests() {
  let passed = 0;
  let failed = 0;
  const assert = (ok: boolean, name: string) => {
    if (ok) passed++;
    else failed++;
    console.log(`${ok ? '✅' : '❌'} ${name}`);
  };

  const { en, bn } = translations;
  assert(/sample 3D building/.test(en.report.foot), 'Claims: the English report says it uses a sample 3D building');
  assert(/নমুনা ৩ডি ভবন/.test(bn.report.foot), 'Claims: the Bangla report says it uses a sample 3D building');

  const all = JSON.stringify(translations);
  assert(!/VALIDATED DIGITAL TWIN|যাচাইকৃত ডিজিটাল টুইন/i.test(all), 'Claims: no text claims a validated digital twin');
  assert(!/SREDA|স্রেডা|IEEE|conform/i.test(JSON.stringify([en.report, bn.report])), 'Claims: the report does not claim the financial model meets SREDA or IEEE rules');
  assert(!/Applied in accordance with statutory|Net-Metering Compliance|Pre-configured with SREDA|নির্দেশিকা ২০২৫ অনুযায়ী পরিকল্পনা|নির্দেশিকা ২০২৫ অনুযায়ী প/.test(all), 'Claims: no interface text says the app applies SREDA rules');
  assert(!readFileSync('src/site/content/copy.ts', 'utf8').includes('Net Metering Ready'), 'Claims: the landing page does not claim net-metering readiness');

  const pages = ['src/site/docs/text/reference.ts', 'docs/business-model.md', 'docs/three-minute-pitch.md'].map((f) => readFileSync(f, 'utf8')).join('\n');
  assert(!/compliance (checks|verification)|sanctioned load net-metering limit|ট্রান্সফরমার ধারণক্ষমতা যাচাই|লোড সীমা যাচাই/i.test(pages), 'Claims: presentation material does not say the app checks SREDA limits');

  for (const file of ['README.md', 'docs/data-flow.md']) {
    const text = readFileSync(file, 'utf8');
    assert(/model-to-model annual comparison/i.test(text) && /not real-world validation/i.test(text), `Claims: ${file} calls the PVGIS figures a model-to-model annual comparison`);
  }

  const pitch = readFileSync('docs/three-minute-pitch.md', 'utf8');
  const demo = await runPitchedDemo();
  for (const [label, result] of [['Dhaka grid', demo], ['custom grid factor', demo.customEmissions]] as const) {
    const { annualCO2ReductionKg, equivalentTreesPlanted } = result.environmental;
    assert(result.highlights.some((item) => item.includes(`${annualCO2ReductionKg.toLocaleString('en-US')} kg CO₂`) &&
      item.includes(`${equivalentTreesPlanted} trees`)), `Why Plan: ${label} matches the canonical CO₂ and tree estimates`);
  }
  const spoken = [
    `${demo.panels} panels`,
    `${demo.energy.installedCapacityKW} kilowatts`,
    `${(Math.round(demo.energy.annualGenerationKWh / 100) * 100).toLocaleString('en-US')} kilowatt-hours`,
    `${demo.financial.paybackYears} years`,
    `৳${demo.financial.tariffPerKWh?.toFixed(2)}`,
  ];
  for (const figure of spoken) assert(pitch.includes(figure), `Pitch: states the demo's own figure "${figure}"`);
  assert(!/0\.62|0\.637|passing[^.\n]*tests|\d+ (calculation )?tests/i.test(pitch), 'Pitch: no emission factor figure or internal test count');
  assert(!/digital twin|hardware-accelerated|milliseconds|monsoon|verified|75%|ready for deployment|monocrystalline/i.test(pitch), 'Pitch: no claim the app cannot back');
  assert(!/two weeks|thousand dollars|\$1,000|30% to 50%|30.50%/i.test(pitch), 'Pitch: no unsourced survey time, survey cost or shading-loss figure');

  console.log(`\n📋 Public claim tests: ${passed} passed, ${failed} failed\n`);
  return { passed, failed };
}
