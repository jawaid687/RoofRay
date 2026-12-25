/** Critique F39, F41: figures are set in the app's own face and nothing is 11px. */
import { readFileSync } from 'node:fs';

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
