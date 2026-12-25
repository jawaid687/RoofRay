/** Critique F4, F12, F13, F36, F37: the roof stays visible and each screen has one clear next step. */
import { readFileSync } from 'node:fs';
import { WORKSPACE_TABS } from '../src/store/uiMode';

export function runCritiqueLayoutTests() {
  let passed = 0;
  let failed = 0;
  const assert = (ok: boolean, name: string) => {
    if (ok) passed++;
    else failed++;
    console.log(`  ${ok ? '✅ PASS' : '❌ FAIL'}: ${name}`);
  };
  const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

  const dock = read('../src/components/layout/ViewportControls.tsx');
  assert(dock.includes("useState(() => window.matchMedia('(min-width: 1024px)').matches)"), 'The slim sun player is out on wide screens and folded on small ones');
  assert(!dock.includes('folded-key') && (dock.match(/<SunKey/g) ?? []).length === 1, 'The colour key opens only from the sun player, nowhere else over the view');

  const order = [...WORKSPACE_TABS];
  assert(order.indexOf('rationale') === order.indexOf('analytics') + 1, 'After Economics comes Why Plan, not the paid advisor');
  const panel = read('../src/components/panels/ControlPanel.tsx');
  assert(panel.indexOf("id: 'rationale'") < panel.indexOf("id: 'advisor'"), 'Tab bar shows the same order');

  assert(/isGenerated\s*\?\s*'border/.test(read('../src/components/panels/OptimizationCard.tsx')), 'Re-optimize is a secondary button');
  assert(!read('../src/components/panels/BuildingInspector.tsx').includes('t.visual.height'), 'Building facts are one line, without height');
  assert(/HIDDEN_PRESETS = \['equator', 'cancer'\]/.test(read('../src/components/panels/LocationTimeCard.tsx')), 'Test places are not offered');

  console.log(`\nCritique Layout Tests: ${passed} passed, ${failed} failed.`);
  return { passed, failed };
}
