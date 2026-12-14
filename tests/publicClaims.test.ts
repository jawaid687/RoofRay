/** Reports and public pages claim only what has been checked: no validated twin, no standards compliance. */
import { readFileSync } from 'node:fs';
import { translations } from '../src/i18n/translations';

export function runPublicClaimsTests() {
  let passed = 0;
  let failed = 0;
  const assert = (ok: boolean, name: string) => {
    if (ok) passed++;
    else failed++;
    console.log(`${ok ? '✅' : '❌'} ${name}`);
  };

  const { en, bn } = translations;
  assert(en.solarReportModal.statusValue === '3D Roof Model', 'Claims: the English report calls the model a 3D Roof Model');
  assert(bn.solarReportModal.statusValue === '৩ডি ছাদ মডেল', 'Claims: the Bangla report calls the model a 3D Roof Model');

  const all = JSON.stringify(translations);
  assert(!/VALIDATED DIGITAL TWIN|যাচাইকৃত ডিজিটাল টুইন/i.test(all), 'Claims: no text claims a validated digital twin');
  assert(!/SREDA|স্রেডা|IEEE|conform/i.test(en.solarReportModal.regulatoryText + bn.solarReportModal.regulatoryText), 'Claims: the report does not claim the financial model meets SREDA or IEEE rules');
  assert(!/Applied in accordance with statutory|Net-Metering Compliance|Pre-configured with SREDA|নির্দেশিকা ২০২৫ অনুযায়ী পরিকল্পনা|নির্দেশিকা ২০২৫ অনুযায়ী প/.test(all), 'Claims: no interface text says the app applies SREDA rules');
  assert(!readFileSync('src/pages/LandingPage.tsx', 'utf8').includes('Net Metering Ready'), 'Claims: the landing page does not claim net-metering readiness');

  const pages = ['src/pages/docsData.ts', 'docs/business-model.md', 'docs/three-minute-pitch.md'].map((f) => readFileSync(f, 'utf8')).join('\n');
  assert(!/compliance (checks|verification)|sanctioned load net-metering limit|ট্রান্সফরমার ধারণক্ষমতা যাচাই|লোড সীমা যাচাই/i.test(pages), 'Claims: presentation material does not say the app checks SREDA limits');

  for (const file of ['README.md', 'docs/data-flow.md']) {
    const text = readFileSync(file, 'utf8');
    assert(/model-to-model annual comparison/i.test(text) && /not real-world validation/i.test(text), `Claims: ${file} calls the PVGIS figures a model-to-model annual comparison`);
  }

  console.log(`\n📋 Public claim tests: ${passed} passed, ${failed} failed\n`);
  return { passed, failed };
}
