/**
 * D6 regression suite: rooftop parapets are physical shading obstructions.
 *
 * Geometry under test (the same walls BuildingMesh draws): a closed ring of four walls of height
 * h and thickness t on the roof edge. For a cell at roof height + 0.08 m (the engine's ray origin)
 * and a rising sun ray, the ring blocks the direct beam exactly when the ray is still below the
 * wall top where it leaves the inner roof rectangle:
 *     blocked  ⇔  0.08 + s_exit · d_y  <  h,   s_exit = distance along the ray to the inner face.
 * Expected shading below is computed from that closed form, independently of the raycaster.
 */

import { INITIAL_BUILDINGS } from '../src/data/buildings';
import { SIMULATION_ASSUMPTIONS } from '../src/config/assumptions';
import { generateRoofGrid } from '../src/simulation/roofGrid';
import { getSunVector } from '../src/simulation/sunPosition';
import { buildNeighborhoodOccluders, calculateLiveShading, intersectRayBox, OccluderBox } from '../src/simulation/shadowRaycaster';
import { runAnnualAnalysisSync, clearAnnualAnalysisCache, AnnualAnalysisOutput } from '../src/simulation/annualAnalysis';
import { getParapetWalls, getParapetHeight } from '../src/simulation/parapets';
import { createPanelYieldContext } from '../src/calculations/yieldModel';
import { placeSolarPanels } from '../src/optimization/panelPlacement';
import { evaluatePanelSolarPotential, getPanelBounds } from '../src/optimization/manualPlacement';
import { convertAnnualOutputToSolarAnalysisResult } from '../src/simulation/annualAnalysis';
import { PANEL_TYPES } from '../src/data/panelTypes';
import { Building, RoofCell } from '../src/types';

export function runParapetShadingTests() {
  console.log('🧱 Starting D6 Parapet-Aware Shading Test Suite...\n');

  let passed = 0;
  let failed = 0;
  function assert(condition: boolean, testName: string, detail?: string) {
    if (condition) {
      console.log(`  ✅ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${testName} ${detail ? `(${detail})` : ''}`);
      failed++;
    }
  }

  const ORIGIN_LIFT = 0.08; // ray origin height above the roof used by the engine
  const VISIBLE_HEIGHT = 0.35; // BuildingMesh parapet height before D6
  const VISIBLE_THICKNESS = 0.2; // BuildingMesh parapet thickness before D6

  function testBuilding(parapetHeight?: number, parapetThickness?: number, extra: Partial<Building> = {}): Building {
    return {
      id: 'parapet-test',
      name: 'Parapet test block',
      type: 'commercial',
      position: [0, 0, 0],
      width: 12,
      length: 10,
      height: 6,
      roofType: 'flat',
      roofObstacles: [],
      defaultMonthlyKWh: 1000,
      ...(parapetHeight !== undefined ? { parapetHeight } : {}),
      ...(parapetThickness !== undefined ? { parapetThickness } : {}),
      ...extra,
    } as Building;
  }

  /** Closed-form ring shading for one cell and a rising sun direction. */
  function expectedBlocked(b: Building, cell: RoofCell, sun: readonly number[], h: number, t: number): boolean {
    if (h <= 0 || t <= 0 || sun[1] <= 0) return false;
    const [dx, dy, dz] = sun;
    const x0 = cell.worldX - b.position[0];
    const z0 = cell.worldZ - b.position[2];
    const ix = b.width / 2 - t;
    const iz = b.length / 2 - t;
    const sx = Math.abs(dx) < 1e-12 ? Infinity : ((dx > 0 ? ix : -ix) - x0) / dx;
    const sz = Math.abs(dz) < 1e-12 ? Infinity : ((dz > 0 ? iz : -iz) - z0) / dz;
    const sExit = Math.min(sx, sz);
    return ORIGIN_LIFT + sExit * dy < h;
  }

  function liveBlocked(b: Building, sun: [number, number, number]): boolean[] {
    const grid = generateRoofGrid(b);
    const res = calculateLiveShading(b, [b], grid.cells, sun);
    return res.cellShading.map((lit) => !lit);
  }

  function checkAgainstClosedForm(label: string, b: Building, sun: [number, number, number], h: number, t: number) {
    const grid = generateRoofGrid(b);
    const got = liveBlocked(b, sun);
    const exp = grid.cells.map((c) => expectedBlocked(b, c, sun, h, t));
    const mismatches = exp.reduce((n, e, i) => n + (e !== got[i] ? 1 : 0), 0);
    const shaded = got.filter(Boolean).length;
    assert(mismatches === 0, `${label}: ${shaded}/${got.length} cells shaded, matching the closed-form wall geometry`, `${mismatches} mismatching cells`);
    return got;
  }

  const sun = (azimuthDeg: number, elevationDeg: number) => getSunVector(azimuthDeg, elevationDeg) as [number, number, number];

  // ------------------------------------------------------------------------------------------
  // Source of truth: the visible parapet
  // ------------------------------------------------------------------------------------------
  {
    const b = testBuilding();
    const walls = getParapetWalls(b);
    assert(
      SIMULATION_ASSUMPTIONS.parapetHeightM === VISIBLE_HEIGHT && SIMULATION_ASSUMPTIONS.parapetThicknessM === VISIBLE_THICKNESS,
      `Geometry: default parapet = the dimensions BuildingMesh drew (${VISIBLE_HEIGHT} m high, ${VISIBLE_THICKNESS} m thick)`
    );
    const north = walls.find((w) => w.side === 'north')!;
    const east = walls.find((w) => w.side === 'east')!;
    assert(
      walls.length === 4 &&
        north.centerZ === -b.length / 2 + VISIBLE_THICKNESS / 2 && north.sizeX === b.width && north.sizeZ === VISIBLE_THICKNESS &&
        east.centerX === b.width / 2 - VISIBLE_THICKNESS / 2 && east.sizeZ === b.length - 2 * VISIBLE_THICKNESS && east.sizeX === VISIBLE_THICKNESS &&
        walls.every((w) => w.sizeY === VISIBLE_HEIGHT),
      'Geometry: four walls at the roof edge with the drawn positions and sizes (N/S full width, E/W between them)'
    );
    const occ = buildNeighborhoodOccluders([b], b.id).filter((o) => o.id.startsWith('parapet-'));
    assert(
      occ.length === 4 && occ.every((o) => o.minY === b.height && o.maxY === b.height + VISIBLE_HEIGHT),
      'Geometry: the target building\'s four walls are raycast occluders standing on the roof'
    );
    assert(getParapetHeight(testBuilding(0)) === 0 && getParapetWalls(testBuilding(0)).length === 0, 'Zero-height parapet: no walls, no occluders');
    assert(getParapetWalls(testBuilding(Number.NaN)).length === 0 && getParapetWalls(testBuilding(-1)).length === 0 && getParapetWalls(testBuilding(0.35, 0)).length === 0,
      'Invalid parapet (NaN/negative height, zero thickness): no walls rather than a guess');
  }

  // ------------------------------------------------------------------------------------------
  // No parapet: shading identical to the pre-D6 engine (no walls anywhere)
  // ------------------------------------------------------------------------------------------
  {
    const b = testBuilding(0);
    const anyShaded = [sun(180, 2), sun(0, 5), sun(90, 1), sun(225, 10)].some((s) => liveBlocked(b, s).some(Boolean));
    assert(!anyShaded, 'No parapet: an isolated roof without obstacles is fully lit at every sun direction');
    const occ0 = buildNeighborhoodOccluders(INITIAL_BUILDINGS.map((x) => ({ ...x, parapetHeight: 0 })), INITIAL_BUILDINGS[0].id);
    const neighbours = INITIAL_BUILDINGS.filter((x) => x.id !== INITIAL_BUILDINGS[0].id);
    assert(
      !occ0.some((o) => o.id.startsWith('parapet-')) &&
        neighbours.every((n) => occ0.find((o) => o.id === `bldg-${n.id}`)!.maxY === n.position[1] + n.height),
      'No parapet: occluders are exactly the pre-D6 set (neighbour volumes at roof height, obstacles unchanged)'
    );
  }

  // ------------------------------------------------------------------------------------------
  // Sun-facing vs opposite parapet, partial and complete shading
  // ------------------------------------------------------------------------------------------
  {
    const b = testBuilding(VISIBLE_HEIGHT, VISIBLE_THICKNESS);
    const grid = generateRoofGrid(b);
    const low = sun(180, 15); // low sun due South
    const got = checkAgainstClosedForm('Sun-facing parapet (sun S, 15°)', b, low, VISIBLE_HEIGHT, VISIBLE_THICKNESS);
    const maxRow = Math.max(...grid.cells.map((c) => c.gridZ));
    const southRow = grid.cells.map((c, i) => (c.gridZ === maxRow ? got[i] : null)).filter((v) => v !== null);
    const northRow = grid.cells.map((c, i) => (c.gridZ === 0 ? got[i] : null)).filter((v) => v !== null);
    assert(southRow.every(Boolean) && northRow.every((v) => !v), 'Sun-facing parapet: the row next to the South wall is shaded; the row next to the opposite North wall is lit');
    const partial = got.some(Boolean) && got.some((v) => !v);
    assert(partial, 'Partial shading: only part of the roof is shaded at 15°');
    const complete = checkAgainstClosedForm('Complete shading (tall 3 m wall, sun 2°)', testBuilding(3, VISIBLE_THICKNESS), sun(180, 2), 3, VISIBLE_THICKNESS);
    assert(complete.every(Boolean), 'Complete shading: a 3 m wall with the sun 2° above the horizon shades every cell');
    const high = liveBlocked(b, sun(180, 60));
    assert(high.every((v) => !v), 'High sun (60°): a 0.35 m parapet shades no cell');
  }

  // ------------------------------------------------------------------------------------------
  // Heights (monotonic), thicknesses, multiple walls, panel positions
  // ------------------------------------------------------------------------------------------
  {
    const suns = [sun(180, 5), sun(0, 8), sun(90, 3), sun(225, 6), sun(315, 12)];
    let monotonic = true;
    let detail = '';
    for (const s of suns) {
      let prev: boolean[] | null = null;
      for (const h of [0, 0.1, 0.2, 0.35, 0.6, 1.0, 2.0]) {
        const cur = liveBlocked(testBuilding(h, VISIBLE_THICKNESS), s);
        if (prev && prev.some((v, i) => v && !cur[i])) { monotonic = false; detail = `height ${h}`; }
        prev = cur;
      }
    }
    assert(monotonic, 'Heights: raising the parapet never un-shades a cell (5 sun directions × 7 heights)', detail);
    for (const h of [0.2, 0.6, 1.2]) checkAgainstClosedForm(`Height ${h} m (sun SW, 6°)`, testBuilding(h, VISIBLE_THICKNESS), sun(225, 6), h, VISIBLE_THICKNESS);
    for (const t of [0.1, 0.2, 0.35]) checkAgainstClosedForm(`Thickness ${t} m (sun S, 10°)`, testBuilding(VISIBLE_HEIGHT, t), sun(180, 10), VISIBLE_HEIGHT, t);
    const thin = liveBlocked(testBuilding(VISIBLE_HEIGHT, 0.1), sun(180, 10)).filter(Boolean).length;
    const thick = liveBlocked(testBuilding(VISIBLE_HEIGHT, 0.35), sun(180, 10)).filter(Boolean).length;
    assert(thick >= thin, `Thickness: a thicker wall (inner face closer) shades at least as many cells (${thick} vs ${thin})`);

    // Multiple walls: a low SW sun is blocked by the South and the West wall
    const b = testBuilding(VISIBLE_HEIGHT, VISIBLE_THICKNESS);
    const grid = generateRoofGrid(b);
    const sw = checkAgainstClosedForm('Multiple walls (sun SW, 4°)', b, sun(225, 4), VISIBLE_HEIGHT, VISIBLE_THICKNESS);
    const maxRow = Math.max(...grid.cells.map((c) => c.gridZ));
    const shadedBySouth = grid.cells.some((c, i) => sw[i] && c.gridZ === maxRow && c.gridX > 2);
    const shadedByWest = grid.cells.some((c, i) => sw[i] && c.gridX === 0 && c.gridZ < maxRow - 2);
    assert(shadedBySouth && shadedByWest, 'Multiple walls: cells along both the South and the West wall are shaded');

    // Grazing ray exactly at the wall top is resolved deterministically (no NaN / random)
    const again = liveBlocked(b, sun(225, 4));
    assert(JSON.stringify(again) === JSON.stringify(sw), 'Numerical: repeated evaluation is bit-identical');
    const axis = checkAgainstClosedForm('Axis-aligned sun (dx = 0 exactly)', b, [0, Math.sin(0.1), Math.cos(0.1)], VISIBLE_HEIGHT, VISIBLE_THICKNESS);
    assert(axis.length > 0, 'Numerical: a ray parallel to the East/West walls is handled');
  }

  // ------------------------------------------------------------------------------------------
  // No sunlight
  // ------------------------------------------------------------------------------------------
  {
    const b = testBuilding(VISIBLE_HEIGHT, VISIBLE_THICKNESS);
    const grid = generateRoofGrid(b);
    const night = calculateLiveShading(b, [b], grid.cells, sun(180, -10));
    assert(!night.isSunUp && night.litCellsCount === 0, 'No sunlight: below the horizon every cell is unlit and no ray is cast');
  }

  // ------------------------------------------------------------------------------------------
  // Neighbour parapets: raised volume equals the explicit four-wall ring for rising rays
  // ------------------------------------------------------------------------------------------
  {
    const target = INITIAL_BUILDINGS[0];
    const grid = generateRoofGrid(target);
    const occ = buildNeighborhoodOccluders(INITIAL_BUILDINGS, target.id);
    // explicit alternative: neighbour volume at roof height + its four walls
    const explicit: OccluderBox[] = [];
    for (const o of occ) {
      const n = INITIAL_BUILDINGS.find((x) => `bldg-${x.id}` === o.id);
      if (!n) { explicit.push(o); continue; }
      explicit.push({ ...o, maxY: n.position[1] + n.height });
      for (const w of getParapetWalls(n)) {
        explicit.push({
          id: `x-${n.id}-${w.side}`, name: '',
          minX: n.position[0] + w.centerX - w.sizeX / 2, maxX: n.position[0] + w.centerX + w.sizeX / 2,
          minY: n.position[1] + n.height, maxY: n.position[1] + n.height + w.sizeY,
          minZ: n.position[2] + w.centerZ - w.sizeZ / 2, maxZ: n.position[2] + w.centerZ + w.sizeZ / 2,
        });
      }
    }
    let diff = 0;
    let checks = 0;
    for (const s of [sun(90, 3), sun(135, 6), sun(180, 2), sun(225, 4), sun(270, 1), sun(315, 8), sun(45, 0.5)]) {
      const inv = s.map((v) => (Math.abs(v) > 1e-9 ? 1 / v : 1e9));
      for (const c of grid.cells) {
        if (c.classification === 'obstacle') continue;
        const hitA = occ.some((o) => intersectRayBox(c.worldX, c.worldY + ORIGIN_LIFT, c.worldZ, inv[0], inv[1], inv[2], o, 0.05, 500));
        const hitB = explicit.some((o) => intersectRayBox(c.worldX, c.worldY + ORIGIN_LIFT, c.worldZ, inv[0], inv[1], inv[2], o, 0.05, 500));
        checks++;
        if (hitA !== hitB) diff++;
      }
    }
    assert(diff === 0, `Neighbours: raising each neighbour by its parapet height gives the same shading as its explicit four walls (${checks} rays)`);
    assert(
      occ.filter((o) => o.id.startsWith('target-obs-')).length === target.roofObstacles.length &&
        occ.filter((o) => o.id.startsWith('parapet-')).length === 4,
      `Existing obstacles: all ${target.roofObstacles.length} rooftop obstacles stay occluders, plus the 4 target walls (no duplicates)`
    );
    const inWall = INITIAL_BUILDINGS.flatMap((bb) => generateRoofGrid(bb).cells.filter((c) =>
      Math.abs(c.localX) > bb.width / 2 - SIMULATION_ASSUMPTIONS.parapetThicknessM || Math.abs(c.localZ) > bb.length / 2 - SIMULATION_ASSUMPTIONS.parapetThicknessM));
    assert(inWall.length === 0, 'Numerical: no roof-grid ray origin lies inside a parapet wall (no self-intersection)');
  }

  // ------------------------------------------------------------------------------------------
  // Annual analysis: direct beam only, diffuse kept; hemispheres; panel positions; parity
  // ------------------------------------------------------------------------------------------
  {
    function annual(b: Building, lat: number, lon: number, tz: string): AnnualAnalysisOutput {
      clearAnnualAnalysisCache();
      const grid = generateRoofGrid(b);
      return runAnnualAnalysisSync({ targetBuilding: b, allBuildings: [b], cells: grid.cells, latitude: lat, longitude: lon, timezone: tz, panelTiltDeg: SIMULATION_ASSUMPTIONS.installedPanelTiltDeg });
    }
    for (const [label, lat, lon, tz, poleSide] of [
      ['Dhaka (N hemisphere)', 23.8103, 90.4125, 'Asia/Dhaka', 'south'],
      ['Sydney (S hemisphere)', -33.8688, 151.2093, 'Australia/Sydney', 'north'],
    ] as const) {
      const without = annual(testBuilding(0), lat, lon, tz);
      const withP = annual(testBuilding(VISIBLE_HEIGHT, VISIBLE_THICKNESS), lat, lon, tz);
      const loss = withP.cells.map((c, i) => without.cells[i].annualKWhPerM2 - c.annualKWhPerM2);
      const neverMore = loss.every((l) => l >= -1e-9);
      const unshadedPoaSame = withP.monthlyUnshadedPoaKWhPerM2.join() === without.monthlyUnshadedPoaKWhPerM2.join();
      assert(neverMore && unshadedPoaSame, `${label}: parapets only remove energy, and the unshaded reference POA is unchanged`);
      const maxRow = Math.max(...withP.cells.map((c) => c.gridZ));
      const rowLoss = (row: number) => {
        const idx = withP.cells.map((c, i) => (c.gridZ === row ? i : -1)).filter((i) => i >= 0);
        return idx.reduce((s, i) => s + loss[i], 0) / idx.length;
      };
      const sunSide = poleSide === 'south' ? rowLoss(maxRow) : rowLoss(0);
      const otherSide = poleSide === 'south' ? rowLoss(0) : rowLoss(maxRow);
      assert(sunSide > otherSide && sunSide > 0, `${label}: the ${poleSide}-wall row loses more (${sunSide.toFixed(2)} kWh/m²/yr) than the opposite row (${otherSide.toFixed(2)})`);
      // Direct beam only: a fully blocked sample keeps its diffuse share, so no cell drops to zero
      assert(withP.cells.every((c) => c.annualKWhPerM2 > 0), `${label}: shaded samples keep diffuse irradiance (no cell drops to zero)`);
    }

    // Panel positions + auto/manual parity on a parapet-aware analysis
    const b = testBuilding(VISIBLE_HEIGHT, VISIBLE_THICKNESS);
    const out = annual(b, 23.8103, 90.4125, 'Asia/Dhaka');
    const grid = generateRoofGrid(b);
    const legacy = convertAnnualOutputToSolarAnalysisResult(out, b, grid.cols, grid.rows);
    const ctx = createPanelYieldContext(out, null)!;
    const pt = PANEL_TYPES[0];
    const auto = placeSolarPanels(b, legacy.cells, pt, undefined, undefined, ctx).panels;
    const parity = auto.every((p) => evaluatePanelSolarPotential(getPanelBounds(p.localX, p.localZ, p.width, p.length), legacy.cells, ctx, undefined, p.wattage).annualKWh === p.annualKWh);
    assert(auto.length > 0 && parity, `Parity: ${auto.length} automatic panels get exactly the manual evaluator's kWh from the same parapet-aware analysis`);
    const southMost = auto.reduce((a, p) => (p.localZ > a.localZ ? p : a), auto[0]);
    const center = auto.reduce((a, p) => (Math.hypot(p.localX, p.localZ) < Math.hypot(a.localX, a.localZ) ? p : a), auto[0]);
    assert(southMost.annualKWh! <= center.annualKWh!, `Panel positions: the panel nearest the South wall (${southMost.annualKWh} kWh) does not out-produce the central one (${center.annualKWh} kWh) in Dhaka`);
  }

  console.log(`\n========================================`);
  console.log(`Parapet Shading Tests: ${passed} passed, ${failed} failed.`);
  console.log(`========================================\n`);
  return { passed, failed };
}
