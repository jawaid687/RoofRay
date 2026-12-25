/** Critique F7, F9, F34: every tab fits, the phone sheet has room, and targets can be hit. */
import { readFileSync } from 'node:fs';

export function runCritiqueAdaptTests() {
  let passed = 0;
  let failed = 0;
  const assert = (ok: boolean, name: string) => {
    if (ok) passed++;
    else failed++;
    console.log(`  ${ok ? '✅ PASS' : '❌ FAIL'}: ${name}`);
  };
  const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

  assert(read('../src/components/panels/ControlPanel.tsx').includes('tabItems.length > 4'), 'Five tabs drop their icons to fit');
  const host = read('../src/components/layout/WorkspaceSheet.tsx');
  assert(host.includes('compactTitle={!demoShowing}'), 'The sheet does not spend a row repeating the tab name');
  assert(/demoStep === 6[\s\S]{0,80}setSnap\('half'\)/.test(host), 'The sheet opens up to show the demo result');
  assert(read('../src/components/ui/SegmentedControl.tsx').includes('max-lg:min-h-11'), 'Choices are 44px tall on touch layouts');
  assert(read('../src/components/ui/primitives/Tabs.tsx').includes('max-lg:min-h-11'), 'Tabs are 44px tall on touch layouts');
  assert(/pointer: coarse[\s\S]*input\[type='range'\]/.test(read('../src/index.css')), 'Sliders have a taller hit area for fingers');

  console.log(`\nCritique Adapt Tests: ${passed} passed, ${failed} failed.`);
  return { passed, failed };
}
