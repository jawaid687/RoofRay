/** The decorative streets ring the buildings: nothing on a road or pavement belongs to a building. */
import { readFileSync } from 'node:fs';
import { INITIAL_BUILDINGS } from '../src/data/buildings';
import { buildNeighborhoodOccluders } from '../src/simulation/shadowRaycaster';
import { ASSETS, TREE_VARIANTS } from '../src/three/assets/manifest';
import { buildStreetLayout, footprint, ROAD_WIDTH, TREE_TRUNK_RADIUS, type Rect } from '../src/three/streetLayout';

const overlaps = (a: Rect, b: Rect) => a.minX < b.maxX && a.maxX > b.minX && a.minZ < b.maxZ && a.maxZ > b.minZ;

export function runStreetLayoutTests() {
  let passed = 0;
  let failed = 0;
  const assert = (ok: boolean, name: string) => {
    if (ok) passed++;
    else failed++;
    console.log(`${ok ? '✅' : '❌'} ${name}`);
  };

  const layout = buildStreetLayout(INITIAL_BUILDINGS);
  const feet = INITIAL_BUILDINGS.map(footprint);
  const roads = Object.values(layout.roads);
  const walks = Object.values(layout.sidewalks);

  assert(!roads.some((r) => feet.some((f) => overlaps(r, f))), 'Streets: no road touches a building footprint');
  assert(!walks.some((r) => feet.some((f) => overlaps(r, f))), 'Streets: no sidewalk touches a building footprint');

  const { north, south, east, west } = layout.roads;
  assert(
    north.maxZ - north.minZ === ROAD_WIDTH && south.maxZ - south.minZ === ROAD_WIDTH &&
      east.maxX - east.minX === ROAD_WIDTH && west.maxX - west.minX === ROAD_WIDTH && ROAD_WIDTH === 12,
    'Streets: every road keeps the 12-unit width',
  );
  assert(
    north.minX === west.minX && south.minX === west.minX && north.maxX === east.maxX && south.maxX === east.maxX &&
      west.minZ === north.maxZ && east.minZ === north.maxZ && west.maxZ === south.minZ && east.maxZ === south.minZ,
    'Streets: the four corners join with no gap',
  );
  const strips = [...roads, ...walks];
  assert(!strips.some((a, i) => strips.some((b, j) => i < j && overlaps(a, b))), 'Streets: roads and sidewalks do not stack on each other');

  const inner = { minX: west.maxX, maxX: east.minX, minZ: north.maxZ, maxZ: south.minZ };
  const w = layout.sidewalks;
  assert(
    w.north.minZ === inner.minZ && w.south.maxZ === inner.maxZ && w.west.minX === inner.minX && w.east.maxX === inner.maxX,
    'Streets: sidewalks run along the inner road edges',
  );
  assert(
    layout.dashes.length > 0 && layout.dashes.every((d) => roads.some((r) => d.minX >= r.minX && d.maxX <= r.maxX && d.minZ >= r.minZ && d.maxZ <= r.maxZ)),
    'Streets: every lane marking lies on a road',
  );

  const around = (t: { x: number; z: number }, r: number): Rect => ({ minX: t.x - r, maxX: t.x + r, minZ: t.z - r, maxZ: t.z + r });
  const canopy = (t: (typeof layout.trees)[number]) => ASSETS[TREE_VARIANTS[t.variant]].canopyRadius * t.scale;
  const street = layout.trees.filter((t) => t.kind === 'street');
  const garden = layout.trees.filter((t) => t.kind === 'garden');
  assert(street.length === 12 && garden.length === 5, 'Streets: twelve street trees and five more on open ground');
  assert(!layout.trees.some((t) => [...feet, ...roads].some((r) => overlaps(around(t, TREE_TRUNK_RADIUS * t.scale), r))), 'Streets: no tree trunk stands in a building or on a road');
  // A canopy is round, so measure from the trunk to the nearest point of each rectangle.
  const clear = (t: { x: number; z: number }, r: Rect, by: number) => Math.hypot(Math.max(r.minX - t.x, 0, t.x - r.maxX), Math.max(r.minZ - t.z, 0, t.z - r.maxZ)) >= by;
  assert(layout.trees.every((t) => feet.every((f) => clear(t, f, canopy(t)))), 'Streets: no canopy reaches into a building');
  assert(garden.every((t) => [...roads, ...walks].every((r) => clear(t, r, canopy(t)))), 'Streets: trees on open ground keep off the roads and sidewalks');
  assert(layout.trees.every((a, i) => layout.trees.every((b, j) => i === j || Math.hypot(a.x - b.x, a.z - b.z) >= canopy(a) + canopy(b))), 'Streets: no two canopies overlap');
  assert(new Set(layout.trees.map((t) => t.variant)).size === TREE_VARIANTS.length, 'Streets: all tree variations are used');

  assert(JSON.stringify(layout) === JSON.stringify(buildStreetLayout([...INITIAL_BUILDINGS].reverse())), 'Streets: the layout is the same every time, in any building order');

  assert(
    JSON.stringify(INITIAL_BUILDINGS.map((b) => [b.id, ...b.position, b.width, b.length, b.height])) ===
      '[["bldg-3",-16,0,-6,15,18,10],["bldg-2",-16,0,13,14,15,26],["bldg-1",18,0,-2,18,20,11],["bldg-4",18,0,18,20,16,13],["bldg-5",1.5,0,-22,16,14,8],["bldg-6",-1,0,32,14,15,15],["bldg-7",-36,0,-2,15,13,9],["bldg-8",36,0,1,13,15,7.5]]',
    'Streets: building positions and sizes are unchanged',
  );
  const boxes = buildNeighborhoodOccluders(INITIAL_BUILDINGS, 'bldg-3');
  assert(
    INITIAL_BUILDINGS.slice(1).every((b) => {
      const box = boxes.find((o) => o.id === `bldg-${b.id}`);
      const f = footprint(b);
      return !!box && box.minX === f.minX && box.maxX === f.maxX && box.minZ === f.minZ && box.maxZ === f.maxZ;
    }),
    'Streets: shading boxes still match the drawn footprints',
  );

  const scene = readFileSync('src/three/Neighborhood.tsx', 'utf8');
  assert(scene.includes('buildStreetLayout(') && !scene.includes('[140, 12]') && !scene.includes('[12, 140]'), 'Streets: the scene draws from the shared layout');

  console.log(`\n📋 Street layout tests: ${passed} passed, ${failed} failed\n`);
  return { passed, failed };
}
