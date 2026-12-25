/**
 * Solar raycasting and shadow analysis engine.
 * Pure TypeScript implementation with zero Three.js or React imports.
 * Uses high-performance branchless slab AABB ray intersection tests.
 */

import { Building, RoofCell, CellExposureClassification, LiveShadingResult } from '../types';
import { SIMULATION_ASSUMPTIONS } from '../config/assumptions';
import { calculateSunPosition } from './sunPosition';
import { getParapetHeight, getParapetWalls } from './parapets';
import { getRoofSolids } from './roofShape';

export interface OccluderBox {
  readonly id: string;
  readonly name: string;
  readonly minX: number;
  readonly minY: number;
  readonly minZ: number;
  readonly maxX: number;
  readonly maxY: number;
  readonly maxZ: number;
  /** Sloped roofs: the solid is the part of the box under every plane y = c + a·x + b·z (world). */
  readonly caps?: readonly { readonly a: number; readonly b: number; readonly c: number }[];
  /** Tree crowns: the solid is the ellipsoid that fills the box. */
  readonly round?: boolean;
}

/**
 * Builds axis-aligned bounding boxes (AABBs) for all occluders in the neighborhood:
 * - Neighboring buildings (full structure volume)
 * - Rooftop obstacles on neighbor buildings
 * - Rooftop obstacles on the target building (cast shadows on own roof)
 * - Sloped roofs, as the solids of ./roofShape, and tree crowns
 * - Roof-edge parapets (same geometry the 3D view draws, see ./parapets):
 *   - target building: its four walls, which shade its own roof cells;
 *   - neighbours: the volume is raised by the parapet height. For a ray from outside the
 *     footprint that rises toward the sun this is exact: if it enters the footprint below the
 *     wall top it is inside the closed wall ring at that point, and if it enters above the top it
 *     can never descend into the ring. Rays toward a sun below the horizon are never cast.
 */
export function buildNeighborhoodOccluders(
  buildings: readonly Building[],
  targetBuildingId: string
): OccluderBox[] {
  const occluders: OccluderBox[] = [];

  for (let b = 0; b < buildings.length; b++) {
    const bldg = buildings[b];
    const isTarget = bldg.id === targetBuildingId;
    const [bx, by, bz] = bldg.position;

    // A sloped roof shades its neighbours and its own other slopes; the walls under it only neighbours
    const sloped = getRoofSolids(bldg);
    if (sloped) {
      sloped.solids.forEach((s, i) => {
        occluders.push({
          id: `roof-${bldg.id}-${i}`,
          name: bldg.name,
          minX: bx + s.minX,
          minY: by + s.base,
          minZ: bz + s.minZ,
          maxX: bx + s.maxX,
          maxY: by + s.top,
          maxZ: bz + s.maxZ,
          caps: s.caps.map(({ a, b: slopeZ, c }) => ({ a, b: slopeZ, c: c + by - a * bx - slopeZ * bz })),
        });
      });
    }
    for (const [i, t] of (bldg.trees ?? []).entries()) {
      occluders.push({
        id: `tree-${bldg.id}-${i}`,
        name: 'Tree',
        minX: t.x - t.radius,
        minY: t.y - t.halfHeight,
        minZ: t.z - t.radius,
        maxX: t.x + t.radius,
        maxY: t.y + t.halfHeight,
        maxZ: t.z + t.radius,
        round: true,
      });
    }

    if (!isTarget) {
      const walls = sloped?.walls ?? { minX: -bldg.width / 2, maxX: bldg.width / 2, minZ: -bldg.length / 2, maxZ: bldg.length / 2 };
      // Neighboring building volume
      occluders.push({
        id: `bldg-${bldg.id}`,
        name: bldg.name,
        minX: bx + walls.minX,
        minY: by,
        minZ: bz + walls.minZ,
        maxX: bx + walls.maxX,
        maxY: by + bldg.height + getParapetHeight(bldg),
        maxZ: bz + walls.maxZ,
      });

      // Rooftop obstacles on neighboring building
      const roofTopY = by + bldg.height;
      for (let o = 0; o < bldg.roofObstacles.length; o++) {
        const obs = bldg.roofObstacles[o];
        const obsWorldX = bx + obs.relX;
        const obsWorldZ = bz + obs.relZ;
        occluders.push({
          id: `neighbor-obs-${bldg.id}-${obs.id}`,
          name: `${bldg.name} - ${obs.name}`,
          minX: obsWorldX - obs.width / 2,
          minY: roofTopY,
          minZ: obsWorldZ - obs.length / 2,
          maxX: obsWorldX + obs.width / 2,
          maxY: roofTopY + obs.height,
          maxZ: obsWorldZ + obs.length / 2,
        });
      }
    } else {
      // For target building, its own rooftop obstacles cast shadows on its roof plane
      const roofTopY = by + bldg.height;
      for (let o = 0; o < bldg.roofObstacles.length; o++) {
        const obs = bldg.roofObstacles[o];
        const obsWorldX = bx + obs.relX;
        const obsWorldZ = bz + obs.relZ;
        occluders.push({
          id: `target-obs-${obs.id}`,
          name: obs.name,
          minX: obsWorldX - obs.width / 2,
          minY: roofTopY,
          minZ: obsWorldZ - obs.length / 2,
          maxX: obsWorldX + obs.width / 2,
          maxY: roofTopY + obs.height,
          maxZ: obsWorldZ + obs.length / 2,
        });
      }

      // Its own parapet walls shade the roof cells near the edge
      const walls = getParapetWalls(bldg);
      for (let w = 0; w < walls.length; w++) {
        const wall = walls[w];
        occluders.push({
          id: `parapet-${wall.side}`,
          name: `Parapet (${wall.side})`,
          minX: bx + wall.centerX - wall.sizeX / 2,
          minY: roofTopY,
          minZ: bz + wall.centerZ - wall.sizeZ / 2,
          maxX: bx + wall.centerX + wall.sizeX / 2,
          maxY: roofTopY + wall.sizeY,
          maxZ: bz + wall.centerZ + wall.sizeZ / 2,
        });
      }
    }
  }

  return occluders;
}

/**
 * Fast branchless slab ray-AABB intersection test.
 * Returns true if ray (origin, dir) intersects box within [minDist, maxDist].
 */
export function intersectRayBox(
  ox: number,
  oy: number,
  oz: number,
  invDx: number,
  invDy: number,
  invDz: number,
  box: OccluderBox,
  minDist: number = 0.05,
  maxDist: number = 500.0
): boolean {
  let t1 = (box.minX - ox) * invDx;
  let t2 = (box.maxX - ox) * invDx;
  if (t1 > t2) {
    const tmp = t1;
    t1 = t2;
    t2 = tmp;
  }

  let t3 = (box.minY - oy) * invDy;
  let t4 = (box.maxY - oy) * invDy;
  if (t3 > t4) {
    const tmp = t3;
    t3 = t4;
    t4 = tmp;
  }

  const tminY = t1 > t3 ? t1 : t3;
  const tmaxY = t2 < t4 ? t2 : t4;

  if (tminY > tmaxY) return false;

  let t5 = (box.minZ - oz) * invDz;
  let t6 = (box.maxZ - oz) * invDz;
  if (t5 > t6) {
    const tmp = t5;
    t5 = t6;
    t6 = tmp;
  }

  const tmin = tminY > t5 ? tminY : t5;
  const tmax = tmaxY < t6 ? tmaxY : t6;

  if (tmin > tmax) return false;
  if (!(tmax >= minDist && tmin <= maxDist)) return false;
  return box.caps || box.round ? hitsSolid(ox, oy, oz, 1 / invDx, 1 / invDy, 1 / invDz, box, tmin, tmax, minDist, maxDist) : true;
}

/** The ray is inside the box from tmin to tmax: does it also meet the sloped or round solid in it? */
function hitsSolid(
  ox: number, oy: number, oz: number, dx: number, dy: number, dz: number,
  box: OccluderBox, tmin: number, tmax: number, minDist: number, maxDist: number
): boolean {
  if (box.round) {
    const rx = (box.maxX - box.minX) / 2, ry = (box.maxY - box.minY) / 2, rz = (box.maxZ - box.minZ) / 2;
    const px = (ox - (box.minX + box.maxX) / 2) / rx, py = (oy - (box.minY + box.maxY) / 2) / ry, pz = (oz - (box.minZ + box.maxZ) / 2) / rz;
    const qx = dx / rx, qy = dy / ry, qz = dz / rz;
    const a = qx * qx + qy * qy + qz * qz;
    const b = px * qx + py * qy + pz * qz;
    const c = px * px + py * py + pz * pz - 1;
    const root = b * b - a * c;
    if (root <= 0) return false;
    const reach = Math.sqrt(root);
    return (-b + reach) / a >= minDist && (-b - reach) / a <= maxDist;
  }
  for (const cap of box.caps!) {
    // Height above the plane at the origin, and how fast it grows along the ray
    const above = oy - (cap.c + cap.a * ox + cap.b * oz);
    const rate = dy - cap.a * dx - cap.b * dz;
    if (Math.abs(rate) < 1e-12) {
      if (above > 0) return false;
    } else if (rate > 0) {
      tmax = Math.min(tmax, -above / rate);
    } else {
      tmin = Math.max(tmin, -above / rate);
    }
    if (tmin > tmax) return false;
  }
  return tmax >= minDist && tmin <= maxDist;
}

/**
 * Leaves out what cannot matter: light only comes from above, so nothing that ends below the lowest
 * roof cell can shade it.
 */
export function occludersAbove(occluders: OccluderBox[], lowestOriginY: number): OccluderBox[] {
  return occluders.filter((o) => o.maxY > lowestOriginY);
}

const lowestOrigin = (cells: readonly RoofCell[]) => cells.reduce((low, c) => Math.min(low, c.worldY), Infinity);

/**
 * Computes instantaneous live shading for all roof cells of the target building
 * against all neighborhood occluders for a single sun direction vector. (FR-5.1)
 */
export function calculateLiveShading(
  targetBuilding: Building,
  allBuildings: readonly Building[],
  cells: readonly RoofCell[],
  sunVector: readonly [number, number, number]
): LiveShadingResult {
  const isSunUp = sunVector[1] > 0.001; // Sun above horizon
  const totalCells = cells.length;
  const cellShading = new Array<boolean>(totalCells);

  let litCellsCount = 0;
  let shadedCellsCount = 0;
  let obstacleCellsCount = 0;

  if (!isSunUp) {
    // Night: all cells are unlit
    for (let i = 0; i < totalCells; i++) {
      if (cells[i].classification === 'obstacle') {
        obstacleCellsCount++;
      } else {
        shadedCellsCount++;
      }
      cellShading[i] = false;
    }

    return {
      isSunUp: false,
      totalCells,
      litCellsCount: 0,
      shadedCellsCount,
      obstacleCellsCount,
      litRatio: 0,
      cellShading,
    };
  }

  const occluders = occludersAbove(buildNeighborhoodOccluders(allBuildings, targetBuilding.id), lowestOrigin(cells));
  const numOccluders = occluders.length;

  const [dx, dy, dz] = sunVector;
  const invDx = Math.abs(dx) > 1e-9 ? 1.0 / dx : 1e9;
  const invDy = Math.abs(dy) > 1e-9 ? 1.0 / dy : 1e9;
  const invDz = Math.abs(dz) > 1e-9 ? 1.0 / dz : 1e9;

  for (let i = 0; i < totalCells; i++) {
    const cell = cells[i];

    if (cell.classification === 'obstacle') {
      obstacleCellsCount++;
      cellShading[i] = false;
      continue;
    }

    // Origin elevated 0.08m above roof plane to avoid self-intersection
    const ox = cell.worldX;
    const oy = cell.worldY + 0.08;
    const oz = cell.worldZ;

    let isBlocked = false;
    for (let o = 0; o < numOccluders; o++) {
      if (intersectRayBox(ox, oy, oz, invDx, invDy, invDz, occluders[o], 0.05, 500)) {
        isBlocked = true;
        break;
      }
    }

    if (isBlocked) {
      shadedCellsCount++;
      cellShading[i] = false;
    } else {
      litCellsCount++;
      cellShading[i] = true;
    }
  }

  const availableCells = totalCells - obstacleCellsCount;
  const litRatio = availableCells > 0 ? litCellsCount / availableCells : 0;

  return {
    isSunUp: true,
    totalCells,
    litCellsCount,
    shadedCellsCount,
    obstacleCellsCount,
    litRatio: Math.round(litRatio * 100) / 100,
    cellShading,
  };
}

/**
 * Runs multi-sample solar raycasting across the roof grid cells against all neighborhood occluders.
 * Pure TypeScript implementation without Three.js.
 */
export function analyzeRoofExposure(
  targetBuilding: Building,
  allBuildings: readonly Building[],
  cells: readonly RoofCell[],
  sampleTimes: readonly number[] = SIMULATION_ASSUMPTIONS.analysisTimes
): RoofCell[] {
  const occluders = occludersAbove(buildNeighborhoodOccluders(allBuildings, targetBuilding.id), lowestOrigin(cells));
  const numOccluders = occluders.length;

  // Precompute ray directions and inverses for each sample time
  const samples = sampleTimes.map((time) => {
    const sunState = calculateSunPosition(time);
    const [dx, dy, dz] = sunState.vectorToSun;
    return {
      dx,
      dy,
      dz,
      invDx: Math.abs(dx) > 1e-9 ? 1.0 / dx : 1e9,
      invDy: Math.abs(dy) > 1e-9 ? 1.0 / dy : 1e9,
      invDz: Math.abs(dz) > 1e-9 ? 1.0 / dz : 1e9,
    };
  });

  const totalSamples = samples.length;

  return cells.map((cell) => {
    if (cell.classification === 'obstacle') {
      return {
        ...cell,
        exposureScore: 0,
        unblockedSamples: 0,
        totalSamples,
      };
    }

    const ox = cell.worldX;
    const oy = cell.worldY + 0.08;
    const oz = cell.worldZ;

    let unblockedCount = 0;

    for (let s = 0; s < totalSamples; s++) {
      const { invDx, invDy, invDz } = samples[s];

      let isBlocked = false;
      for (let o = 0; o < numOccluders; o++) {
        if (intersectRayBox(ox, oy, oz, invDx, invDy, invDz, occluders[o], 0.05, 500)) {
          isBlocked = true;
          break;
        }
      }

      if (!isBlocked) {
        unblockedCount++;
      }
    }

    const exposureScore = unblockedCount / totalSamples;

    const classification: CellExposureClassification =
      exposureScore >= SIMULATION_ASSUMPTIONS.excellentExposureThreshold
        ? 'excellent'
        : exposureScore >= SIMULATION_ASSUMPTIONS.goodExposureThreshold
        ? 'good'
        : 'poor';

    return {
      ...cell,
      exposureScore,
      unblockedSamples: unblockedCount,
      totalSamples,
      classification,
    };
  });
}
