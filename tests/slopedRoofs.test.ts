/**
 * Sloped roofs in the solar figures. Expected values come from plane geometry worked by hand or
 * from the flat-roof engine run at the same tilt and azimuth, never from the code under test.
 */
import { INITIAL_BUILDINGS } from '../src/data/buildings';
import { PANEL_TYPES } from '../src/data/panelTypes';
import { createPanelYieldContext, estimatePanelYield } from '../src/calculations/yieldModel';
import { getPanelBounds, validatePanelPlacement } from '../src/optimization/manualPlacement';
import { runOptimization } from '../src/optimization/optimizationEngine';
import { convertAnnualOutputToSolarAnalysisResult, runAnnualAnalysisSync } from '../src/simulation/annualAnalysis';
import { generateRoofGrid } from '../src/simulation/roofGrid';
import { getRoofAreaM2, getRoofPlanes, hitRoof, roofHeightAt, roofPlaneAt } from '../src/simulation/roofShape';
import { calculateLiveShading } from '../src/simulation/shadowRaycaster';
import type { Building } from '../src/types';

const near = (a: number, b: number, tolerance: number) => Math.abs(a - b) <= tolerance;
const dhaka = { latitude: 23.8103, longitude: 90.4125, timezone: 'Asia/Dhaka', year: 2026 };

/** Gable with a 45° roof: walls 10 × 8 m, no overhang, ridge 4 m above 3 m walls, running east-west. */
const gable: Building = {
  id: 'test-gable', name: 'Test gable', type: 'residential', position: [0, 0, 0],
  width: 10, length: 8, height: 3, roofType: 'gable', parapetHeight: 0,
  roof: { front: 180, wallWidth: 10, wallDepth: 8, rise: 4, eaves: 0 },
  roofObstacles: [], defaultMonthlyKWh: 650,
};
const variant = (change: Partial<Building>, roof: Partial<NonNullable<Building['roof']>> = {}): Building => ({ ...gable, ...change, roof: { ...gable.roof!, ...roof } });
const wall = (id: string, x: number, z: number, height: number): Building => ({
  id, name: id, type: 'commercial', position: [x, 0, z], width: 30, length: 1, height, roofType: 'flat', parapetHeight: 0, roofObstacles: [], defaultMonthlyKWh: 0,
});
const analyse = (target: Building, others: Building[] = [], tilt = 10, azimuth = 180) =>
  runAnnualAnalysisSync({ targetBuilding: target, allBuildings: [target, ...others], cells: generateRoofGrid(target).cells, ...dhaka, panelTiltDeg: tilt, panelAzimuthDeg: azimuth });

export function runSlopedRoofTests() {
  let passed = 0;
  let failed = 0;
  const assert = (ok: boolean, name: string) => {
    if (ok) passed++;
    else failed++;
    console.log(`  ${ok ? '✅ PASS' : '❌ FAIL'}: ${name}`);
  };

  // --- Shape
  const planes = getRoofPlanes(gable);
  assert(planes.length === 2 && planes.every((p) => near(p.tiltDeg, 45, 1e-6)), 'a 4 m rise over a 4 m run is a 45° slope');
  assert(planes.map((p) => Math.round(p.azimuthDeg)).sort().join() === '0,180', 'an east-west ridge gives a north and a south slope');
  assert(near(roofHeightAt(gable, 0, 0), 7, 0.1) && near(roofHeightAt(gable, 0, 2), 5, 0.1), 'height falls from ridge to wall');
  assert(near(getRoofAreaM2(gable), 80 * Math.SQRT2, 0.5), 'roof area is measured along the slope');
  const turned = variant({ id: 'turned', width: 8, length: 10 }, { front: 90 });
  assert(getRoofPlanes(turned).map((p) => Math.round(p.azimuthDeg)).sort((a, b) => a - b).join() === '90,270', 'a house facing east slopes east and west');
  const shed = variant({ id: 'shed', roofType: 'shed' });
  assert(getRoofPlanes(shed).length === 1 && Math.round(getRoofPlanes(shed)[0].azimuthDeg) === 0, 'a lean-to facing south slopes north, away from its tall front');
  const hip = variant({ id: 'hip', roofType: 'hip' });
  assert(getRoofPlanes(hip).map((p) => Math.round(p.azimuthDeg)).sort((a, b) => a - b).join() === '0,90,180,270', 'a hip roof has four slopes');
  const cross = variant({ id: 'cross', roofType: 'cross', length: 10 }, { wing: 2 });
  assert(getRoofPlanes(cross).length === 4 && roofPlaneAt(cross, 4, 4.5) === -1, 'an L-shaped house has no roof over its front garden');
  assert(getRoofPlanes(INITIAL_BUILDINGS[0]).length === 0 && roofHeightAt(INITIAL_BUILDINGS[0], 3, 3) === 10, 'a flat roof has no slopes');
  for (const b of [gable, turned, shed, hip, cross, variant({ id: 'gambrel', roofType: 'gambrel' })]) {
    const hit = hitRoof(b, [b.position[0] + 1.2, 40, b.position[2] + 1.1], [0, -1, 0]);
    assert(!!hit && near(hit.x, 1.2, 1e-6) && near(hit.z, 1.1, 1e-6), `the pointer finds the slope it is over (${b.roofType})`);
  }

  // --- Live shade
  const cells = generateRoofGrid(gable).cells;
  const low = [0, Math.sin(Math.PI / 9), Math.cos(Math.PI / 9)] as const; // sun 20° up in the south
  const lit = calculateLiveShading(gable, [gable], cells, low).cellShading;
  assert(cells.every((c, i) => lit[i] === c.localZ > 0), 'with a low southern sun only the south slope is lit');
  // Shadow of a 45° gable at 20°: behind the ridge the shadow line drops tan 20° per metre
  const behind = wall('behind', 0, -14, 6.9 - Math.tan(Math.PI / 9) * 14 + 0.05 > 0 ? 1.4 : 1.4);
  const roofBehind = { ...behind, length: 2 };
  const ground = calculateLiveShading(roofBehind, [roofBehind, gable], generateRoofGrid(roofBehind).cells, low);
  const ridgeShadowTop = 7.06 - Math.tan(Math.PI / 9) * 14; // 1.96 m: above the 1.4 m roof
  assert(ridgeShadowTop > 1.5 && ground.litCellsCount > 0 && ground.litCellsCount < ground.totalCells, 'a gable shades the roof behind it, but only as wide as the house');
  const higher = { ...roofBehind, height: 2.2 };
  assert(calculateLiveShading(higher, [higher, gable], generateRoofGrid(higher).cells, low).litRatio === 1, 'and not a roof above the ridge shadow, which a full box would miss by the gable corners');
  const side = { ...gable, id: 'side', position: [-12, 0, 0] as const };
  const east = [Math.cos(Math.PI / 9), Math.sin(Math.PI / 9), 0] as const;
  const eaveLit = calculateLiveShading(side, [side, gable], generateRoofGrid(side).cells, east);
  assert(eaveLit.litRatio > 0.2 && eaveLit.litRatio <= 1, 'a neighbour of the same height leaves the upper slope in the sun');
  const tree = { ...gable, trees: [{ x: 0, y: 8, z: 9, radius: 1.5, halfHeight: 2 }] };
  const shaded = calculateLiveShading(tree, [tree], cells, [0, Math.sin(0.4), Math.cos(0.4)]);
  const open = calculateLiveShading(gable, [gable], cells, [0, Math.sin(0.4), Math.cos(0.4)]);
  assert(shaded.litCellsCount < open.litCellsCount && shaded.litCellsCount > 0, 'a tree crown shades part of the slope');

  // --- Yearly analysis: each slope must equal the flat engine run at that tilt and azimuth
  const out = analyse(gable);
  assert(out.planes?.length === 2, 'each slope gets its own yearly analysis');
  const bare = { ...wall('bare', 0, 0, 5), width: 10, length: 8 };
  const flatAt = (azimuth: number) => analyse({ ...bare, id: `bare-${azimuth}` }, [], 45, azimuth);
  for (const azimuth of [180, 0]) {
    const slope = out.planes!.find((p) => Math.round(p.panelAzimuthDeg) === azimuth)!;
    const flat = flatAt(azimuth);
    assert(near(slope.averageAnnualKWhPerM2, flat.averageAnnualKWhPerM2, 0.2), `the ${azimuth ? 'south' : 'north'} slope receives what a 45° plane does (${slope.averageAnnualKWhPerM2} kWh/m²)`);
  }
  const south = out.cells.filter((c) => c.localZ > 0);
  const north = out.cells.filter((c) => c.localZ < 0);
  assert(south.every((c) => c.annualExposureScore === 1) && north.every((c) => c.annualExposureScore < 0.8 && c.annualExposureScore > 0.3), 'the score compares every slope with the best one');
  assert(out.cells.length === cells.length && out.cells.every((c, i) => c.localX === cells[i].localX && c.localZ === cells[i].localZ), 'cells keep the order of the roof grid');
  assert(near(out.totalRoofArea, 80 * Math.SQRT2, 0.5) && near(out.excellentArea + out.goodArea + out.poorArea + out.obstacleArea, out.totalRoofArea, 1), 'the areas add up to the sloped roof');

  // --- Yield of a panel lying on a slope
  const type = PANEL_TYPES[0];
  const ctx = createPanelYieldContext(out, null)!;
  const yieldAt = (z: number) => estimatePanelYield({ footprint: getPanelBounds(0, z, type.width, type.length, gable), ratedPowerW: 400, tiltDeg: 45 }, ctx);
  const flatYield = (azimuth: number) => {
    const analysis = flatAt(azimuth);
    return estimatePanelYield({ footprint: getPanelBounds(0, 0, type.width, type.length), ratedPowerW: 400, tiltDeg: 45 }, createPanelYieldContext(analysis, null)!)!.annualKWh;
  };
  assert(near(yieldAt(2)!.annualKWh, flatYield(180), 2) && near(yieldAt(-2)!.annualKWh, flatYield(0), 2), 'a panel makes what its own slope receives');
  assert(estimatePanelYield({ footprint: getPanelBounds(0, 2, type.width, type.length, gable), ratedPowerW: 400, tiltDeg: 10 }, ctx) === null, 'a panel at another tilt gets no estimate');

  // --- Placement
  const bounds = getPanelBounds(0, 2, 1.13, 1.72, gable);
  assert(near(bounds.maxX - bounds.minX, 1.13, 1e-9) && near(bounds.maxZ - bounds.minZ, 1.72 / Math.SQRT2, 1e-6), 'seen from above a panel shrinks along the slope only');
  const place = (x: number, z: number, b = gable) => validatePanelPlacement({ localX: x, localZ: z, width: 1.13, length: 1.72 }, b, [], generateRoofGrid(b).cells);
  assert(place(0, 2).isValid && !place(0, 0).isValid, 'a panel fits on a slope and not across the ridge');
  assert(place(0, 0).rejectionReason === 'slope_edge' && place(4.5, 2).rejectionReason === 'outside_setback', 'the reason tells a ridge from the edge of the roof');
  assert(!place(3, 4, cross).isValid, 'nor beside the wing, where there is no roof');
  const result = convertAnnualOutputToSolarAnalysisResult(out, gable, 1, 1);
  const layout = runOptimization(gable, result, type, 100000, 'max_generation', ctx);
  assert(layout.placedPanels.length >= 6, `the planner fills a sloped roof (${layout.placedPanels.length} panels)`);
  assert(layout.placedPanels.every((p) => near(p.tiltDegrees, 45, 0.01) && (p.annualKWh ?? 0) > 0), 'its panels lie flush and each has an estimate');
  assert(layout.placedPanels.every((p, i) => validatePanelPlacement(p, gable, layout.placedPanels.slice(0, i), cells).isValid), 'and every one passes the manual rules');
  const few = runOptimization(gable, result, type, 100, 'lowest_cost', ctx);
  assert(few.placedPanels.length > 0 && few.placedPanels.every((p) => p.localZ > 0), 'a small system goes on the sunny slope');

  console.log(`\nSloped Roof Tests: ${passed} passed, ${failed} failed.`);
  return { passed, failed };
}
