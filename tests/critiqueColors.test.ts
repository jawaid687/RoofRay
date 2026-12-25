/** Critique F6, F17, F18, F22: a colour means one thing and charts say what they measure. */
import { readFileSync } from 'node:fs';
import { ROOF_COLORS } from '../src/utils/roofColors';
import { YIELD_COLOR_STOPS } from '../src/three/panelYieldView';

export function runCritiqueColorsTests() {
  let passed = 0;
  let failed = 0;
  const assert = (ok: boolean, name: string) => {
    if (ok) passed++;
    else failed++;
    console.log(`  ${ok ? '✅ PASS' : '❌ FAIL'}: ${name}`);
  };
  const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

  for (const [name, path] of [['3D roof', '../src/three/RoofHeatmap.tsx'], ['Key', '../src/components/ui/HeatmapLegend.tsx'], ['Why Plan', '../src/components/panels/RecommendationCard.tsx']]) {
    assert(read(path).includes('ROOF_COLORS'), `${name} uses the shared roof colours`);
  }
  assert(!Object.values(ROOF_COLORS).some((c) => (YIELD_COLOR_STOPS as readonly string[]).includes(c)), 'Panel yield does not reuse the sun-map colours');
  const why = read('../src/components/panels/RecommendationCard.tsx');
  assert(/<Legend items=\{slices/.test(why), 'Every part of the roof bar has a legend entry');
  assert(why.includes('data-testid="shade-peak"'), 'The shade chart states its largest value');

  console.log(`\nCritique Colour Tests: ${passed} passed, ${failed} failed.`);
  return { passed, failed };
}
