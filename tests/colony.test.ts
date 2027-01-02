/** The model colony: every building can be chosen and is counted, and what is drawn is what is counted. */
import { INITIAL_BUILDINGS } from '../src/data/buildings';
import { COLONY_BUILDINGS, COLONY_HOUSES, COLONY_TREES, crownOf, GREENS, GREEN_RADIUS, GROUNDS, HOUSE_LIMIT, ROOF_FORMS } from '../src/data/colony';
import { PANEL_TYPES } from '../src/data/panelTypes';
import { createPanelYieldContext } from '../src/calculations/yieldModel';
import { runOptimization } from '../src/optimization/optimizationEngine';
import { convertAnnualOutputToSolarAnalysisResult, runAnnualAnalysisSync } from '../src/simulation/annualAnalysis';
import { generateRoofGrid } from '../src/simulation/roofGrid';
import { getRoofPlanes, getRoofTop, roofHeightAt, roofPlaneAt } from '../src/simulation/roofShape';
import { buildNeighborhoodOccluders } from '../src/simulation/shadowRaycaster';
import { useSolarStore } from '../src/store/useSolarStore';
import { buildingStyle, facadeTrim } from '../src/three/buildingStyles';
import { buildHouseGeometry } from '../src/three/houseGeometry';
import { gateLayout } from '../src/three/gateLayout';
import { buildStreetLayout, distance, footprint, type Rect } from '../src/three/streetLayout';

const overlaps = (a: Rect, b: Rect) => a.minX < b.maxX - 1e-6 && a.maxX > b.minX + 1e-6 && a.minZ < b.maxZ - 1e-6 && a.maxZ > b.minZ + 1e-6;
const dhaka = { latitude: 23.8103, longitude: 90.4125, timezone: 'Asia/Dhaka', year: 2026, panelTiltDeg: 10, panelAzimuthDeg: 180 };

/** Height of the drawn roof covering above a world point, from its triangles. */
function drawnHeight(position: { getX(i: number): number; getY(i: number): number; getZ(i: number): number; count: number }, x: number, z: number) {
  let best = -Infinity;
  for (let i = 0; i < position.count; i += 3) {
    const [a, b, c] = [i, i + 1, i + 2].map((k) => [position.getX(k), position.getY(k), position.getZ(k)]);
    const area = (b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2]);
    if (Math.abs(area) < 1e-9) continue;
    const u = ((x - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (z - a[2])) / area;
    const v = ((b[0] - a[0]) * (z - a[2]) - (x - a[0]) * (b[2] - a[2])) / area;
    if (u >= 0 && v >= 0 && u + v <= 1) best = Math.max(best, a[1] + u * (b[1] - a[1]) + v * (c[1] - a[1]));
  }
  return best;
}

export function runColonyTests() {
  let passed = 0;
  let failed = 0;
  const assert = (ok: boolean, name: string) => {
    if (ok) passed++;
    else failed++;
    console.log(`  ${ok ? '✅ PASS' : '❌ FAIL'}: ${name}`);
  };
  const houses = COLONY_HOUSES;
  const built = houses.map((h) => h.building);

  // --- The plan
  assert(COLONY_BUILDINGS.length === 30 && INITIAL_BUILDINGS.every((b, i) => COLONY_BUILDINGS[i] === b), 'the colony is the eight buildings, untouched, and 22 houses');
  assert(new Set(COLONY_BUILDINGS.map((b) => b.id)).size === 30, 'every building has its own id');
  assert(ROOF_FORMS.every((form) => built.some((b) => b.roofType === form)), `every roof form is built: ${ROOF_FORMS.join(', ')}`);
  const taken = [...Object.values(GROUNDS.roads), ...Object.values(GROUNDS.sidewalks), GROUNDS.entry, ...INITIAL_BUILDINGS.map(footprint)];
  assert(houses.every((h) => !taken.some((r) => overlaps(h.lot, r))), 'no house stands on a road, a sidewalk or a building');
  assert(!houses.some((a, i) => houses.some((b, j) => i < j && overlaps(a.lot, b.lot))), 'no two houses overlap');
  assert(GROUNDS.hedges.every((r) => r.maxX > r.minX && r.maxZ > r.minZ && ![...taken, ...houses.map((h) => h.lot)].some((t) => overlaps(r, t))), 'hedges stay off the roads and out of the houses');
  assert(houses.every((h) => h.lot.minX > GROUNDS.limits.minX && h.lot.maxX < GROUNDS.limits.maxX && h.lot.minZ > GROUNDS.limits.minZ && h.lot.maxZ < GROUNDS.limits.maxZ), 'every house is inside the colony wall');
  const solid = [...taken, ...houses.map((h) => h.lot)];
  const gap = (a: Rect, b: Rect) => Math.hypot(Math.max(0, a.minX - b.maxX, b.minX - a.maxX), Math.max(0, a.minZ - b.maxZ, b.minZ - a.maxZ));
  const indoors = [...INITIAL_BUILDINGS.map(footprint), ...houses.map((h) => h.lot)];
  assert(COLONY_TREES.every((t) => indoors.every((r) => distance(t.x, t.z, r) >= crownOf(t).radius)), 'no crown reaches into a house or a building');
  assert(COLONY_TREES.every((t) => [...Object.values(GROUNDS.roads), GROUNDS.entry].every((r) => distance(t.x, t.z, r) > 0.3)), 'no tree stands on a road');
  assert(COLONY_TREES.every((a, i) => COLONY_TREES.every((b, j) => j <= i || Math.hypot(a.x - b.x, a.z - b.z) >= crownOf(a).radius + crownOf(b).radius)), 'no two crowns overlap');
  const tight = indoors.flatMap((a, i) => indoors.slice(i + 1).filter((b, j) => i + 1 + j >= INITIAL_BUILDINGS.length && gap(a, b) < 2));
  assert(tight.length === 0, `every house stands at least 2 m from its neighbours (${tight.length} do not)`);
  const streetTrees = buildStreetLayout(INITIAL_BUILDINGS).trees.length;
  const paved = [...Object.values(GROUNDS.roads), ...Object.values(GROUNDS.sidewalks), GROUNDS.entry];
  assert(COLONY_TREES.slice(streetTrees).every((t) => paved.every((r) => distance(t.x, t.z, r) >= crownOf(t).radius)), 'trees on open ground keep off the roads and sidewalks');
  const roads = Object.values(GROUNDS.roads);
  assert(
    GROUNDS.lamps.every((l) => [...solid, ...GROUNDS.hedges].every((r) => distance(l.x, l.z, r) > 0.1) && roads.some((r) => distance(l.x + l.toX, l.z + l.toZ, r) === 0)),
    'every lamp stands beside the road, clear of hedges and houses, and reaches over it',
  );
  const pathEnds = indoors.map((r) => gap(GROUNDS.parkPath, r)).sort((a, b) => a - b);
  assert(pathEnds[0] > 0 && pathEnds[1] <= 1 && !GROUNDS.hedges.some((r) => overlaps(r, GROUNDS.parkPath)), 'the park path runs from door to door without entering a building');
  assert(GREENS.length > 0 && GREENS.every((g) => indoors.every((r) => distance(g.x, g.z, r) >= GREEN_RADIUS)), 'the park greens lie clear of the walls');
  // A planned colony leaves no bare lawn: the widest empty circle inside the wall, in metres
  let bare = { r: 0, x: 0, z: 0 };
  const { limits } = GROUNDS;
  for (let x = limits.minX + 1; x < limits.maxX; x++)
    for (let z = limits.minZ + 1; z < limits.maxZ; z++) {
      const r = Math.min(
        x - limits.minX, limits.maxX - x, z - limits.minZ, limits.maxZ - z,
        ...solid.map((s) => distance(x, z, s)),
        ...COLONY_TREES.map((t) => Math.hypot(t.x - x, t.z - z) - crownOf(t).radius),
        ...GREENS.map((g) => Math.hypot(g.x - x, g.z - z) - GREEN_RADIUS),
      );
      if (r > bare.r) bare = { r, x, z };
    }
  assert(bare.r <= 4, `no eye-catching empty ground (widest bare circle ${bare.r.toFixed(1)} m in radius, at ${bare.x}, ${bare.z})`);

  // --- The gate: a name board both sides can read, and a pair of gates standing open
  const gate = gateLayout(GROUNDS.gate);
  const { sign } = gate;
  const signBottom = sign.y - sign.h / 2;
  assert([...gate.piers, ...gate.caps].every((p) => p.y + p.h / 2 <= signBottom + 1e-6), 'no pier reaches into the name board, so both names show in full');
  assert([...gate.piers, ...gate.caps].every((p) => Math.abs(p.x - sign.x) + p.w / 2 <= sign.w / 2 + 1e-6), 'the board spans both piers');
  const pierFaces = gate.piers.map((p) => Math.abs(p.x - GROUNDS.gate.x) - p.w / 2);
  assert(pierFaces.every((f) => Math.abs(f - GROUNDS.gate.width / 2) < 1e-6), 'the piers stand at the edges of the way in');
  const ends = gate.leaves.map((l) => [l.hinge[0] + l.side * l.length * Math.cos(l.turn), l.hinge[1] - l.length * Math.abs(Math.sin(l.turn))]);
  assert(gate.leaves.length === 2 && gate.leaves.every((l) => 2 * l.length <= GROUNDS.gate.width && 2 * l.length > GROUNDS.gate.width - 0.2), 'two gates that close the way in');
  assert(ends.every(([x, z]) => z < GROUNDS.gate.z - 1 && x > GROUNDS.entry.minX && x < GROUNDS.entry.maxX) && ends[0][0] * ends[1][0] < 0, 'they stand open into the colony, over the drive, apart');
  const gateTop = Math.max(...[...gate.piers, ...gate.caps, sign, ...gate.lanterns].map((b) => b.y + b.h / 2));
  assert(gateTop <= 5, `the gate stays low (${gateTop.toFixed(2)} m)`);

  // --- Counted = drawn
  let worst = 0;
  let checked = 0;
  for (const h of houses) {
    if (h.roof === 'flat') continue;
    const b = h.building;
    const cover = buildHouseGeometry([h])[h.roofing].getAttribute('position');
    for (let i = 1; i < 12; i++)
      for (let j = 1; j < 12; j++) {
        const [x, z] = [(i / 12 - 0.5) * b.width + 0.013, (j / 12 - 0.5) * b.length + 0.017];
        if (roofPlaneAt(b, x, z) < 0) continue;
        worst = Math.max(worst, Math.abs(drawnHeight(cover, b.position[0] + x, b.position[2] + z) - roofHeightAt(b, x, z)));
        checked++;
      }
  }
  assert(checked > 1500 && worst < 0.02, `the drawn slopes are the counted slopes (largest gap ${(worst * 100).toFixed(1)} cm at ${checked} points)`);
  let stray = 0;
  let top = 0;
  for (const h of houses) {
    const b = h.building;
    const reach = Math.max(getRoofTop(b), b.height + Math.max(b.parapetHeight ?? 0, ...b.roofObstacles.map((o) => o.height)));
    for (const part of Object.values(buildHouseGeometry([h]))) {
      const p = part.getAttribute('position');
      for (let i = 0; i < p.count; i++) {
        top = Math.max(top, p.getY(i));
        if (p.getY(i) > reach + 0.01) stray++;
        if (p.getY(i) > 0.1 && (p.getX(i) < h.lot.minX - 0.01 || p.getX(i) > h.lot.maxX + 0.01 || p.getZ(i) < h.lot.minZ - 0.01 || p.getZ(i) > h.lot.maxZ + 0.01)) stray++;
      }
    }
    // Chimneys, tanks and stair rooms: the drawn box is the counted box
    const drawn = buildHouseGeometry([h]).plain.getAttribute('position');
    for (const o of b.roofObstacles) {
      const found = [[-1, -1], [1, 1]].every(([sx, sz]) => {
        const [ox, oy, oz] = [b.position[0] + o.relX + (sx * o.width) / 2, b.height + o.height, b.position[2] + o.relZ + (sz * o.length) / 2];
        for (let i = 0; i < drawn.count; i++) if (Math.hypot(drawn.getX(i) - ox, drawn.getY(i) - oy, drawn.getZ(i) - oz) < 0.01) return true;
        return false;
      });
      if (!found) stray++;
    }
  }
  let poking = 0;
  for (const h of houses) {
    if (h.roof === 'flat') continue;
    const b = h.building;
    const glass = buildHouseGeometry([h]).glass.getAttribute('position');
    // 0.1 m of frame and 0.14 m of roof thickness above every pane
    for (let i = 0; i < glass.count; i++) if (glass.getY(i) + 0.24 > roofHeightAt(b, glass.getX(i) - b.position[0], glass.getZ(i) - b.position[2])) poking++;
  }
  assert(poking === 0, `no window reaches through a roof (${poking})`);
  assert(stray === 0, `nothing on a house is drawn outside what is counted (${stray})`);
  assert(top <= HOUSE_LIMIT + 0.01 && HOUSE_LIMIT < Math.min(...INITIAL_BUILDINGS.map((b) => b.height)), `no house reaches the lowest of the eight roofs (${top.toFixed(2)} m)`);
  assert(built.reduce((n, b) => n + (b.trees?.length ?? 0), 0) === COLONY_TREES.length, 'every tree is counted once');

  // --- Interactive: all are in the store, and selecting one makes it the project's building
  const store = useSolarStore.getState();
  assert(store.buildings.length === 30, 'the planner offers all 30');
  store.selectBuilding('house-1');
  const chosen = useSolarStore.getState();
  assert(chosen.selectedBuildingId === 'house-1' && chosen.liveShading !== null && chosen.liveShading.totalCells > 50, 'choosing a house gives it live shade');
  store.selectBuilding('bldg-3');

  // --- Counted: each house has a full result, shaded by the colony, with panels that make energy
  let without = 0;
  let withPlan = 0;
  for (const b of built) {
    const cells = generateRoofGrid(b).cells;
    const out = runAnnualAnalysisSync({ targetBuilding: b, allBuildings: COLONY_BUILDINGS, cells, ...dhaka });
    const ctx = createPanelYieldContext(out, null)!;
    const plan = runOptimization(b, convertAnnualOutputToSolarAnalysisResult(out, b, 1, 1), PANEL_TYPES[0], b.defaultMonthlyKWh, 'max_generation', ctx);
    if (!(out.averageAnnualKWhPerM2 > 500) || out.cells.some((c) => !c)) without++;
    if (plan.placedPanels.length >= 4 && plan.placedPanels.every((p) => (p.annualKWh ?? 0) > 100)) withPlan++;
    else console.log(`    ${b.id} ${b.roofType}: ${plan.placedPanels.length} panels`);
  }
  assert(without === 0, 'every house has a yearly result');
  assert(withPlan === built.length, `every house gets a working panel plan (${withPlan} of ${built.length})`);
  assert(built.every((b) => buildNeighborhoodOccluders(COLONY_BUILDINGS, 'bldg-3').some((o) => o.id === `bldg-${b.id}`)), 'every house can shade its neighbours');
  assert(getRoofPlanes(built[0]).length > 0 && Object.isFrozen(built[0]) && Object.isFrozen(built[0].roof), 'the houses are fixed data, like the eight');

  // --- The eight keep their look
  assert(new Set(INITIAL_BUILDINGS.map((b) => buildingStyle(b).facade)).size >= 7, 'the eight buildings do not all look alike');
  const trims = INITIAL_BUILDINGS.map((b) => ({ b, trim: facadeTrim(b) }));
  assert(trims.every(({ b, trim }) => trim.every((t) => t.y + t.height / 2 <= b.height)), 'balconies and canopies stay below their own roof');
  assert(trims.every(({ b, trim }) => trim.every((t) => Math.abs(t.x) + t.width / 2 <= b.width / 2 + 0.95 && Math.abs(t.z) + t.length / 2 <= b.length / 2 + 0.95)), 'and reach no more than 0.95 m out');

  console.log(`\nColony Tests: ${passed} passed, ${failed} failed.`);
  return { passed, failed };
}
