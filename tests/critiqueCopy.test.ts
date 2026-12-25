/** Critique F5, F8, F11, F15, F19-F21, F23, F26, F28: plain words, stated assumptions. */
import { readFileSync } from 'node:fs';
import { translations } from '../src/i18n/translations';

export function runCritiqueCopyTests() {
  let passed = 0;
  let failed = 0;
  const assert = (ok: boolean, name: string) => {
    if (ok) passed++;
    else failed++;
    console.log(`  ${ok ? '✅ PASS' : '❌ FAIL'}: ${name}`);
  };
  const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
  const { en, bn } = translations;

  const money = read('../src/components/panels/FinancialSummary.tsx');
  assert(money.includes('<DetailViews part="assumptions" />') && !money.includes('advanced && <DetailViews part="assumptions"'), 'Simple mode shows the assumptions too');
  assert(money.includes('data-testid="assumed-use"'), 'The assumed electricity use is stated beside the money');
  assert(money.includes('visual.yearNote'), 'Solar share says it is counted over a year');
  assert(read('../src/components/panels/TabFlowBar.tsx').includes('<span>{item(next).label}</span>'), 'The next button is labelled');
  assert(read('../src/components/panels/OptimizationCard.tsx').includes('data-testid="goal-description"'), 'The chosen goal is explained on screen');
  assert(!/annualCO2ReductionKg\}/.test(read('../src/calculations/recommendation.ts')), 'CO₂ is formatted with separators');
  assert(en.viewportControls.noaaSunModel === 'Sun position' && !/NOAA/.test(bn.viewportControls.noaaSunModel), 'The sun panel has a plain name');
  assert(en.visual.titles.sunny === 'Usable roof', 'One name for the usable part of the roof');
  assert(bn.app.rationaleTab === 'কেন এই পরিকল্পনা', 'Bangla Why Plan reads as "why this plan"');
  assert(!bn.visual.notes.room.includes('জ্বলা') && !/Lit ones/.test(en.visual.notes.room), 'Panel note reads naturally');

  console.log(`\nCritique Copy Tests: ${passed} passed, ${failed} failed.`);
  return { passed, failed };
}
