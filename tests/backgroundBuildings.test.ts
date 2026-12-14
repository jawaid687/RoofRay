/** The three background buildings are scenery: clear of everything, and too far off to matter to the sun. */
import { CITY_PRESETS } from '../src/config/assumptions';
import { INITIAL_BUILDINGS } from '../src/data/buildings';
import { runAnnualAnalysisSync, clearAnnualAnalysisCache } from '../src/simulation/annualAnalysis';
import { generateRoofGrid } from '../src/simulation/roofGrid';
import { calculateLiveShading } from '../src/simulation/shadowRaycaster';
import { calculateSunPosition } from '../src/simulation/sunPosition';
import { BACKGROUND_BUILDINGS } from '../src/three/backgroundBuildings';
import { buildStreetLayout, footprint, type Rect } from '../src/three/streetLayout';
import type { Building } from '../src/types';

/** Half the side of the ground plane drawn in Neighborhood.tsx. */
const GROUND_HALF = 80;
const overlaps = (a: Rect, b: Rect) => a.minX < b.maxX && a.maxX > b.minX && a.minZ < b.maxZ && a.maxZ > b.minZ;
export function runBackgroundBuildingTests() {
  let passed = 0;
  let failed = 0;
  const assert = (ok: boolean, name: string) => {
    if (ok) passed++;
    else failed++;
    console.log(`${ok ? '✅' : '❌'} ${name}`);
  };

  const [west, east, north] = BACKGROUND_BUILDINGS;
  assert(BACKGROUND_BUILDINGS.length === 3 && BACKGROUND_BUILDINGS.every((b) => !INITIAL_BUILDINGS.some((a) => a.id === b.id)), 'Background: exactly three buildings, none of them selectable ones');
  assert(east.height > west.height && east.height > north.height, 'Background: the east one is the tall one');
  assert(west.length > west.width && east.length > east.width && north.width > north.length, 'Background: each long side runs along its road');
  assert(BACKGROUND_BUILDINGS.every((b) => b.roofObstacles.length > 0 && b.roofObstacles.every((o) => Math.abs(o.relX) + o.width / 2 < b.width / 2 && Math.abs(o.relZ) + o.length / 2 < b.length / 2)), 'Background: equipment stands on its own roof');

  const layout = buildStreetLayout(INITIAL_BUILDINGS);
  const { roads } = layout;
  const feet = BACKGROUND_BUILDINGS.map(footprint);
  const gaps = [roads.west.minX - feet[0].maxX, feet[1].minX - roads.east.maxX, roads.north.minZ - feet[2].maxZ];
  assert(gaps.every((g) => g >= 2 && g <= 4), `Background: west, east and north, 2 to 4 m off the ring road (${gaps.map((g) => g.toFixed(1)).join(', ')})`);
  const others = [...INITIAL_BUILDINGS.map(footprint), ...Object.values(roads), ...Object.values(layout.sidewalks), ...layout.trees.map((t) => ({ minX: t.x - 2, maxX: t.x + 2, minZ: t.z - 2, maxZ: t.z + 2 }))];
  assert(feet.every((f, i) => !others.some((o) => overlaps(f, o)) && !feet.some((g, j) => i !== j && overlaps(f, g))), 'Background: clear of roads, sidewalks, trees and buildings');
  assert(feet.every((f) => f.minX > -GROUND_HALF && f.maxX < GROUND_HALF && f.minZ > -GROUND_HALF && f.maxZ < GROUND_HALF), 'Background: all stand on the ground plane');

  // Drawing them without adding them to the shading engine is only honest while they would hardly shade anything.
  // Their parapets and equipment are included, as for any other occluder.
  const all: Building[] = [...INITIAL_BUILDINGS, ...BACKGROUND_BUILDINGS];
  let highest = 0;
  let worstAnnual = 0;
  for (const { latitude, longitude, timezone } of CITY_PRESETS) {
    for (const building of INITIAL_BUILDINGS) {
      const cells = generateRoofGrid(building).cells;
      // The 21st of each month, every half hour.
      for (let month = 1; month <= 12; month++)
        for (let time = 3; time <= 22; time += 0.5) {
          const sun = calculateSunPosition({ latitude, longitude, timezone, date: { year: 2026, month, day: 21 }, time });
          if (sun.elevationDeg <= highest) continue;
          const before = calculateLiveShading(building, INITIAL_BUILDINGS, cells, sun.vectorToSun).cellShading;
          const after = calculateLiveShading(building, all, cells, sun.vectorToSun).cellShading;
          if (before.some((lit, i) => lit && !after[i])) highest = sun.elevationDeg;
        }
      // Annual check on the three roofs nearest to them.
      if (!['bldg-5', 'bldg-7', 'bldg-8'].includes(building.id)) continue;
      const total = (buildings: readonly Building[]) => {
        clearAnnualAnalysisCache();
        return runAnnualAnalysisSync({ targetBuilding: building, allBuildings: buildings, cells, latitude, longitude, timezone }).cells.reduce((sum, c) => sum + c.annualKWhPerM2, 0);
      };
      const without = total(INITIAL_BUILDINGS);
      worstAnnual = Math.max(worstAnnual, (without - total(all)) / without);
    }
  }
  clearAnnualAnalysisCache();
  assert(highest < 8, `Background: they would add shade only with the sun below 8 degrees (highest seen ${highest.toFixed(1)})`);
  assert(worstAnnual < 0.0001, `Background: they would cost under 0.01% of a roof's yearly sun (worst ${(worstAnnual * 100).toFixed(4)}%)`);

  console.log(`\n📋 Background building tests: ${passed} passed, ${failed} failed\n`);
  return { passed, failed };
}
