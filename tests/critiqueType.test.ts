/** Critique F39, F41: figures are set in the app's own face and nothing is 11px. */
import { readFileSync } from 'node:fs';
import { translations } from '../src/i18n/translations';
import { CITY_PRESETS } from '../src/config/assumptions';

export function runCritiqueTypeTests() {
  let passed = 0;
  let failed = 0;
  const assert = (ok: boolean, name: string) => {
    if (ok) passed++;
    else failed++;
    console.log(`  ${ok ? '✅ PASS' : '❌ FAIL'}: ${name}`);
  };
  const files = [
    'panels/EnergyDemandCard', 'panels/FinancialSummary', 'panels/BuildingInspector', 'panels/LocationTimeCard',
    'ui/DemoTourOverlay', 'ui/HeatmapLegend', 'ui/SegmentedControl', 'layout/ViewportControls', 'charts/index', 'analytics/DetailViews',
  ];
  for (const file of files) {
    const text = readFileSync(new URL(`../src/components/${file}.tsx`, import.meta.url), 'utf8');
    assert(!/font-mono|text-\[11px\]/.test(text), `${file}: no monospace costume or 11px text`);
  }
  assert(!/font-mono/.test(readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8')), 'Map hint uses the app face');

  console.log(`\nCritique Type Tests: ${passed} passed, ${failed} failed.`);
  return { passed, failed };
}

/** Critique F19, F27, F29, F35: one CO₂ format, Bangla place names and title, a named Report button. */
export function runCritiqueLeftoverTests() {
  let passed = 0;
  let failed = 0;
  const assert = (ok: boolean, name: string) => {
    if (ok) passed++;
    else failed++;
    console.log(`  ${ok ? '✅ PASS' : '❌ FAIL'}: ${name}`);
  };
  const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
  const money = read('../src/components/panels/FinancialSummary.tsx');
  assert(!money.includes('annualCO2ReductionTonnes') && money.includes('annualCO2ReductionKg.toLocaleString'), 'Economics and Why Plan give CO₂ in the same unit');
  const bn = translations.bn;
  assert(CITY_PRESETS.every((c) => !/[A-Za-z]/.test(bn.locationTime.cityNames[c.id] ?? 'missing')), 'Every place has a Bangla name');
  assert(!/[A-Za-z]{2}/.test(bn.app.documentTitle.replace('RoofRay', '')), 'The Bangla page has a Bangla title');
  assert(read('../src/components/layout/Header.tsx').includes('hidden xl:inline'), 'The Report button is named at desktop width');
  console.log(`\nCritique Leftover Tests: ${passed} passed, ${failed} failed.`);
  return { passed, failed };
}
