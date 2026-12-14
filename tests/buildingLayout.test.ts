/** The eight buildings stand apart, keep their streets, and visibly shade one another. */
import { INITIAL_BUILDINGS } from '../src/data/buildings';
import { generateRoofGrid } from '../src/simulation/roofGrid';
import { calculateLiveShading } from '../src/simulation/shadowRaycaster';
import { calculateSunPosition } from '../src/simulation/sunPosition';
import { buildStreetLayout, footprint } from '../src/three/streetLayout';

export function runBuildingLayoutTests() {
  let passed = 0;
  let failed = 0;
  const assert = (ok: boolean, name: string) => {
    if (ok) passed++;
    else failed++;
    console.log(`${ok ? '✅' : '❌'} ${name}`);
  };

  const feet = INITIAL_BUILDINGS.map(footprint);
  // Closer than this, a taller neighbour's roof covers the edge of the next one and they read as one.
  const tight: string[] = [];
  feet.forEach((a, i) =>
    feet.forEach((b, j) => {
      const gap = Math.hypot(Math.max(0, a.minX - b.maxX, b.minX - a.maxX), Math.max(0, a.minZ - b.maxZ, b.minZ - a.maxZ));
      if (j > i && gap < 2) tight.push(`${INITIAL_BUILDINGS[i].id}+${INITIAL_BUILDINGS[j].id} ${gap.toFixed(1)}m`);
    }),
  );
  assert(tight.length === 0, `Layout: every pair of buildings is at least 2 m apart ${tight.join(', ')}`);

  // The ring road and sidewalks follow the outermost walls; moving buildings inside must not move them.
  const { roads } = buildStreetLayout(INITIAL_BUILDINGS);
  assert(roads.west.minX === -59 && roads.east.maxX === 58 && roads.north.minZ === -44.5 && roads.south.maxZ === 55, 'Layout: the ring road is where it was');

  // What the app opens on: San Francisco, 21 June, 13:00, Apex selected.
  const apex = INITIAL_BUILDINGS.find((b) => b.id === 'bldg-3')!;
  const sun = calculateSunPosition({ latitude: 37.7749, longitude: -122.4194, timezone: 'America/Los_Angeles', date: { year: 2026, month: 6, day: 21 }, time: 13 });
  const cells = generateRoofGrid(apex).cells;
  const alone = calculateLiveShading(apex, [apex], cells, sun.vectorToSun).cellShading;
  const among = calculateLiveShading(apex, INITIAL_BUILDINGS, cells, sun.vectorToSun).cellShading;
  const shaded = alone.filter((lit, i) => lit && !among[i]).length;
  assert(shaded >= 25, `Layout: a neighbour shades the opening roof at the opening time (${shaded} cells)`);

  console.log(`\n📋 Building layout tests: ${passed} passed, ${failed} failed\n`);
  return { passed, failed };
}
