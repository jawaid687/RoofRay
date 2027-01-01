import { COLONY_BUILDINGS } from '../src/data/colony';
import { fitsOneSlope, slopeGrid } from '../src/simulation/roofShape';
import { SIMULATION_ASSUMPTIONS } from '../src/config/assumptions';
import { PANEL_TYPES } from '../src/data/panelTypes';
import { useSolarStore, __setAnalysisWorkerForTests } from '../src/store/useSolarStore';

/**
 * Owner's bug (2027-01-01): a hipped house showed 2 panels in 3D while the numbers counted 3.
 * Each slope's grid spans that slope's bounding box, which on a hip roof reaches into the
 * neighbouring slopes, so two grids offered spots on the same slope that overlapped.
 */
export async function runPanelOverlapTests() {
  console.log('🧩 Starting Panel Overlap Test Suite...\n');
  let passed = 0;
  let failed = 0;
  const assert = (ok: boolean, name: string, detail?: string) => {
    if (ok) { console.log(`  ✅ PASS: ${name}`); passed++; }
    else { console.error(`  ❌ FAIL: ${name}${detail ? ` (${detail})` : ''}`); failed++; }
  };
  type Box = { x: number; z: number; width: number; length: number };
  const overlap = (a: Box, b: Box) =>
    Math.abs(a.x - b.x) < (a.width + b.width) / 2 - 1e-6 && Math.abs(a.z - b.z) < (a.length + b.length) / 2 - 1e-6;
  const firstOverlap = (boxes: Box[]) => {
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) if (overlap(boxes[i], boxes[j])) return [boxes[i], boxes[j]];
    return null;
  };

  const panel = PANEL_TYPES[0];
  const A = SIMULATION_ASSUMPTIONS;
  for (const b of COLONY_BUILDINGS) {
    for (const [w, l] of [[panel.width, panel.length], [panel.length, panel.width]]) {
      const spots = slopeGrid(b, w, l, A.panelSpacingX, A.panelSpacingZ, A.roofEdgeMargin).filter((s) =>
        fitsOneSlope(b, { minX: s.x - s.width / 2, maxX: s.x + s.width / 2, minZ: s.z - s.length / 2, maxZ: s.z + s.length / 2 }, A.roofEdgeMargin));
      const hit = firstOverlap(spots);
      if (hit) { assert(false, `Grid: no two panel spots overlap on ${b.id} (${b.roofType ?? 'flat'})`, JSON.stringify(hit)); }
    }
  }
  assert(failed === 0, 'Grid: no two panel spots overlap on any building, in either orientation');

  // The reported house: a generated layout never stacks panels, so the 3D view and the count agree
  __setAnalysisWorkerForTests(null);
  const st = () => useSolarStore.getState();
  st().setCityPreset('dhaka');
  st().selectBuilding('house-18');
  await st().runAnalysisForSelectedBuilding();
  for (const mode of ['lowest_cost', 'max_generation'] as const) {
    st().setMonthlyConsumption(107);
    st().setOptimizationMode(mode);
    await st().generateSolarLayout();
    // Panel sizes are along the slope; their plan footprint is shorter, so compare centres: stacked panels sit within half a panel.
    const boxes = st().placedPanels.map((p) => ({ x: p.localX, z: p.localZ, width: 0.5, length: 0.5 }));
    assert(boxes.length > 0 && firstOverlap(boxes) === null, `Layout (${mode}): ${boxes.length} panels on house-18, none overlapping`, JSON.stringify(firstOverlap(boxes)));
  }
  useSolarStore.setState(useSolarStore.getInitialState(), true);

  console.log(`\n🧩 Panel overlap tests: ${passed} passed, ${failed} failed\n`);
  return { passed, failed };
}
