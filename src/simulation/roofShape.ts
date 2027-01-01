/**
 * The shape of a roof: which slopes it has, how high it is, and what it blocks. One source for the
 * raycasts, the panel rules and the 3D view. Pure TypeScript (no Three.js / React).
 *
 * A sloped roof is one or two convex solids (an L-shaped house has a main roof and a front wing).
 * Each solid stands on a rectangle and is capped by planes y = c + a·x + b·z; its surface is the
 * lowest of them, and the roof is the highest solid. Coordinates are building-local in x/z (origin
 * at the centre of the roof's plan rectangle, East +X, North −Z); heights are above the base.
 */
import { SIMULATION_ASSUMPTIONS } from '../config/assumptions';
import type { Building } from '../types';

export interface RoofPlane {
  readonly tiltDeg: number;
  /** Compass direction the slope faces, clockwise from north. */
  readonly azimuthDeg: number;
  /** Outline on the roof surface, building-local [x, height, z], anticlockwise from above. */
  readonly corners: readonly (readonly [number, number, number])[];
}

/** Height c + a·x + b·z. */
interface Cap { a: number; b: number; c: number }

export interface RoofSolid {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
  readonly base: number;
  readonly top: number;
  readonly caps: readonly Cap[];
}

interface RoofShape {
  solids: RoofSolid[];
  planes: RoofPlane[];
  /** Index of the first plane of each solid. */
  first: number[];
  walls: { minX: number; maxX: number; minZ: number; maxZ: number };
}

export interface PlanBounds { minX: number; maxX: number; minZ: number; maxZ: number }

/** Roof covering lies this far above the wall tops. */
const COVERING = 0.06;
/** The front wing's eaves reach a little less far, and its ridge sits a little lower. */
const WING_EAVES = 0.8;
export const WING_RISE = 0.88;
/** Barn roof: where its steep lower slope meets the shallow upper one. */
export const KNEE = { depth: 0.33, rise: 0.68, foot: 0.3 };

const shapes = new WeakMap<Building, RoofShape | null>();

function shapeOf(building: Building): RoofShape | null {
  let shape = shapes.get(building);
  if (shape === undefined) {
    shape = building.roof && building.roofType !== 'flat' ? buildShape(building) : null;
    shapes.set(building, shape);
  }
  return shape;
}

function buildShape(building: Building): RoofShape {
  const { front, wallWidth: w, wallDepth: d, rise, eaves, wing = 0 } = building.roof!;
  const h = building.height;
  const top = h + rise + COVERING;
  const slope = rise / (d / 2);
  const X = w / 2 + eaves;
  const Z = d / 2 + eaves;

  // House coordinates: u along the front, v towards it
  type Solid = { u: [number, number]; v: [number, number]; caps: Cap[] };
  const both = (c: number, s: number): Cap[] => [{ a: 0, b: -s, c }, { a: 0, b: s, c }];
  const solids: Solid[] = [];
  switch (building.roofType) {
    case 'hip': {
      const ridge = Math.max(0, w / 2 - d / 2);
      const c = top + slope * ridge;
      solids.push({ u: [-X, X], v: [-Z, Z], caps: [...both(top, slope), { a: -slope, b: 0, c }, { a: slope, b: 0, c }] });
      break;
    }
    case 'gambrel': {
      const kneeZ = d * KNEE.depth;
      const kneeY = h + rise * KNEE.rise;
      const eave = h - ((kneeY - h) / (d / 2 - kneeZ)) * KNEE.foot * 0.5 + COVERING;
      const foot = d / 2 + KNEE.foot;
      const steep = (kneeY + COVERING - eave) / (foot - kneeZ);
      solids.push({ u: [-X, X], v: [-foot, foot], caps: [...both(top, (top - kneeY - COVERING) / kneeZ), ...both(eave + steep * foot, steep)] });
      break;
    }
    case 'shed': {
      const s = rise / d;
      solids.push({ u: [-X, X], v: [-Z, Z], caps: [{ a: 0, b: s, c: h + (s * d) / 2 + COVERING }] });
      break;
    }
    case 'cross': {
      const half = w / 4;
      const s = (rise * WING_RISE) / half;
      const reach = half + eaves * WING_EAVES;
      const c = h + rise * WING_RISE + COVERING;
      solids.push({ u: [-X, X], v: [-Z, Z], caps: both(top, slope) });
      solids.push({ u: [-half - reach, -half + reach], v: [0.5, Z + wing], caps: [{ a: -s, b: 0, c: c - s * half }, { a: s, b: 0, c: c + s * half }] });
      break;
    }
    default:
      solids.push({ u: [-X, X], v: [-Z, Z], caps: both(top, slope) });
  }

  // House to building coordinates: turn the front to its compass direction, then centre the plan
  const angle = (front * Math.PI) / 180;
  const [sin, cos] = [Math.round(Math.sin(angle)), Math.round(Math.cos(angle))];
  const shift = wing / 2; // the wing moves the middle of the plan towards the front
  // front direction (x, z) = (sin, −cos); along the front, right-hand side seen from the road
  const toX = (u: number, v: number) => -cos * u + sin * (v - shift);
  const toZ = (u: number, v: number) => -sin * u - cos * (v - shift);
  const rect = (u: [number, number], v: [number, number]) => {
    const xs = [toX(u[0], v[0]), toX(u[1], v[1])];
    const zs = [toZ(u[0], v[0]), toZ(u[1], v[1])];
    return { minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) };
  };
  const placed: RoofSolid[] = solids.map((s) => {
    const caps = s.caps.map(({ a, b, c }): Cap => ({ a: -cos * a + sin * b, b: -sin * a - cos * b, c: c + b * shift }));
    const area = rect(s.u, s.v);
    const heights = [area.minX, area.maxX].flatMap((x) => [area.minZ, area.maxZ].map((z) => surface(caps, x, z)));
    return { ...area, base: Math.min(...heights), top: peak(caps, area), caps };
  });

  const first: number[] = [];
  const planes: RoofPlane[] = [];
  placed.forEach((solid, i) => {
    first.push(planes.length);
    const under = placed.slice(0, i);
    solid.caps.forEach((cap, k) => {
      let outline: [number, number][] = [[solid.minX, solid.maxZ], [solid.maxX, solid.maxZ], [solid.maxX, solid.minZ], [solid.minX, solid.minZ]];
      solid.caps.forEach((other, j) => {
        if (j !== k) outline = clip(outline, { a: other.a - cap.a, b: other.b - cap.b, c: other.c - cap.c });
      });
      // The part of a wing that comes out of the main roof: it only ever meets the slope facing the front
      for (const main of under) {
        const [mx, mz] = [(solid.minX + solid.maxX) / 2, (solid.minZ + solid.maxZ) / 2];
        const facing = main.caps.reduce((low, c) => (heightOf(c, mx, mz) < heightOf(low, mx, mz) ? c : low));
        const outside = clip(outline, { a: cap.a - facing.a, b: cap.b - facing.b, c: cap.c - facing.c });
        outline = outside;
      }
      planes.push({
        tiltDeg: (Math.atan(Math.hypot(cap.a, cap.b)) * 180) / Math.PI,
        azimuthDeg: ((Math.atan2(-cap.a, cap.b) * 180) / Math.PI + 360) % 360,
        corners: outline.map(([x, z]) => [x, heightOf(cap, x, z), z] as const),
      });
    });
  });
  return { solids: placed, planes, first, walls: rect([-w / 2, w / 2], [-d / 2, d / 2]) };
}

const heightOf = (cap: Cap, x: number, z: number) => cap.c + cap.a * x + cap.b * z;
const surface = (caps: readonly Cap[], x: number, z: number) => Math.min(...caps.map((cap) => heightOf(cap, x, z)));

/** Highest point of a solid: on its ridge, so a fine scan along both centre lines and edges finds it. */
function peak(caps: readonly Cap[], r: PlanBounds): number {
  let best = -Infinity;
  for (let i = 0; i <= 2; i++) for (let j = 0; j <= 2; j++) best = Math.max(best, surface(caps, r.minX + ((r.maxX - r.minX) * i) / 2, r.minZ + ((r.maxZ - r.minZ) * j) / 2));
  return best;
}

/** Keeps the part of a convex outline where a·x + b·z + c ≥ 0. */
function clip(outline: [number, number][], { a, b, c }: Cap): [number, number][] {
  const side = ([x, z]: [number, number]) => a * x + b * z + c;
  return outline.flatMap((p, i): [number, number][] => {
    const q = outline[(i + 1) % outline.length];
    const [sp, sq] = [side(p), side(q)];
    const kept: [number, number][] = sp >= 0 ? [p] : [];
    if ((sp > 1e-9 && sq < -1e-9) || (sp < -1e-9 && sq > 1e-9)) {
      const t = sp / (sp - sq);
      kept.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
    }
    return kept;
  });
}

/** The slopes of a roof; none for a flat one. */
export const getRoofPlanes = (building: Building): readonly RoofPlane[] => shapeOf(building)?.planes ?? [];

/** Index into getRoofPlanes of the slope at a point; −1 for a flat roof or off the roof. */
export function roofPlaneAt(building: Building, x: number, z: number): number {
  const shape = shapeOf(building);
  if (!shape) return -1;
  let best = -1;
  let height = -Infinity;
  shape.solids.forEach((solid, i) => {
    if (x < solid.minX - 1e-9 || x > solid.maxX + 1e-9 || z < solid.minZ - 1e-9 || z > solid.maxZ + 1e-9) return;
    let k = 0;
    solid.caps.forEach((cap, j) => {
      if (heightOf(cap, x, z) < heightOf(solid.caps[k], x, z)) k = j;
    });
    const y = heightOf(solid.caps[k], x, z);
    if (y > height) [best, height] = [shape.first[i] + k, y];
  });
  return best;
}

/** Height of the roof surface above the building's base. Off a sloped roof: the wall height. */
export function roofHeightAt(building: Building, x: number, z: number): number {
  const shape = shapeOf(building);
  if (!shape) return building.height;
  const heights = shape.solids
    .filter((s) => x >= s.minX - 1e-9 && x <= s.maxX + 1e-9 && z >= s.minZ - 1e-9 && z <= s.maxZ + 1e-9)
    .map((s) => surface(s.caps, x, z));
  return heights.length ? Math.max(...heights) : building.height;
}

/** Top of the roof itself, above the base. */
export const getRoofTop = (building: Building): number => Math.max(building.height, ...(shapeOf(building)?.solids.map((s) => s.top) ?? []));

/** Roof surface in m², measured along the slopes. */
export function getRoofAreaM2(building: Building): number {
  const planes = getRoofPlanes(building);
  if (planes.length === 0) return building.width * building.length;
  const area = (p: RoofPlane) => {
    const plan = p.corners.reduce((sum, [x, , z], i) => {
      const [nx, , nz] = p.corners[(i + 1) % p.corners.length];
      return sum + x * nz - nx * z;
    }, 0);
    return Math.abs(plan) / 2 / Math.cos((p.tiltDeg * Math.PI) / 180);
  };
  // A wing covers part of the slope behind it
  return planes.reduce((sum, p) => sum + area(p), 0) - hiddenArea(building);
}

function hiddenArea(building: Building): number {
  const shape = shapeOf(building)!;
  if (shape.solids.length < 2) return 0;
  const wing = shape.planes.slice(shape.first[1]);
  const flat = (p: RoofPlane) => Math.abs(p.corners.reduce((s, [x, , z], i) => s + x * p.corners[(i + 1) % p.corners.length][2] - p.corners[(i + 1) % p.corners.length][0] * z, 0)) / 2;
  const main = shape.solids[0];
  const inside = wing.map((p) => {
    let outline = p.corners.map(([x, , z]): [number, number] => [x, z]);
    outline = clip(outline, { a: 1, b: 0, c: -main.minX });
    outline = clip(outline, { a: -1, b: 0, c: main.maxX });
    outline = clip(outline, { a: 0, b: 1, c: -main.minZ });
    outline = clip(outline, { a: 0, b: -1, c: main.maxZ });
    return flat({ ...p, corners: outline.map(([x, z]) => [x, 0, z] as const) });
  });
  return inside.reduce((a, b) => a + b, 0) / Math.cos((shape.planes[0].tiltDeg * Math.PI) / 180);
}

/** The parts of a sloped building that block light: its walls and roof solids. */
export const getRoofSolids = (building: Building) => {
  const shape = shapeOf(building);
  return shape && { solids: shape.solids, walls: shape.walls };
};

/** Where a ray (world coordinates) meets the roof surface, building-local. A flat roof is an endless plane. */
export function hitRoof(building: Building, origin: readonly [number, number, number], direction: readonly [number, number, number]): { x: number; z: number } | null {
  const [bx, by, bz] = building.position;
  const [ox, oy, oz] = [origin[0] - bx, origin[1] - by, origin[2] - bz];
  const [dx, dy, dz] = direction;
  const meet = (cap: Cap) => {
    const speed = dy - cap.a * dx - cap.b * dz;
    if (Math.abs(speed) < 1e-9) return null;
    const t = (heightOf(cap, ox, oz) - oy) / speed;
    return t > 0 ? t : null;
  };
  const shape = shapeOf(building);
  const caps = shape ? shape.solids.flatMap((s) => s.caps) : [{ a: 0, b: 0, c: building.height }];
  let nearest = Infinity;
  caps.forEach((cap, i) => {
    const t = meet(cap);
    if (t !== null && t < nearest && (!shape || roofPlaneAt(building, ox + dx * t, oz + dz * t) === i)) nearest = t;
  });
  return nearest === Infinity ? null : { x: ox + dx * nearest, z: oz + dz * nearest };
}

/** Clear strip kept on each side of a ridge, hip or valley, metres. */
export const RIDGE_CLEARANCE = 0.3;

/** Size of a panel lying on the roof at a point, seen from above: shorter along the slope. */
export function planSize(building: Building | undefined, x: number, z: number, width: number, length: number): { width: number; length: number } {
  const plane = building && getRoofPlanes(building)[roofPlaneAt(building, x, z)];
  if (!plane) return { width, length };
  const cos = Math.cos((plane.tiltDeg * Math.PI) / 180);
  return Math.round(plane.azimuthDeg) % 180 === 0 ? { width, length: length * cos } : { width: width * cos, length };
}

/** Does a rectangle lie on one slope, clear of its ridges and `edge` metres inside the roof? */
export function fitsOneSlope(building: Building, r: PlanBounds, edge: number): boolean {
  if (getRoofPlanes(building).length === 0) return true;
  const plane = roofPlaneAt(building, (r.minX + r.maxX) / 2, (r.minZ + r.maxZ) / 2);
  const every = (by: number, ok: (index: number) => boolean) => {
    const [w, l] = [r.maxX - r.minX + 2 * by, r.maxZ - r.minZ + 2 * by];
    const [nx, nz] = [Math.ceil(w / 0.4), Math.ceil(l / 0.4)];
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) if (!ok(roofPlaneAt(building, r.minX - by + (w * i) / nx, r.minZ - by + (l * j) / nz))) return false;
    return true;
  };
  return plane >= 0 && every(RIDGE_CLEARANCE, (i) => i === plane) && every(edge, (i) => i >= 0);
}

/**
 * Centres of a regular grid of panels on each slope, for a sloped roof. The caller still checks
 * every spot: the grid only covers each slope's bounding rectangle.
 */
export function slopeGrid(building: Building, width: number, length: number, gapX: number, gapZ: number, edge: number, within?: PlanBounds): { x: number; z: number; width: number; length: number }[] {
  const spread = (from: number, to: number, size: number, gap: number) => {
    const count = Math.floor((to - from + gap + 1e-6) / (size + gap));
    const start = (from + to) / 2 - (count * (size + gap) - gap) / 2 + size / 2;
    return Array.from({ length: Math.max(0, count) }, (_, i) => start + i * (size + gap));
  };
  const [halfW, halfL] = [building.width / 2 - edge, building.length / 2 - edge];
  return getRoofPlanes(building).flatMap((plane, index) => {
    const xs = plane.corners.map((c) => c[0]);
    const zs = plane.corners.map((c) => c[2]);
    if (xs.length === 0) return [];
    const area = {
      minX: Math.max(Math.min(...xs) + RIDGE_CLEARANCE, -halfW, within?.minX ?? -Infinity),
      maxX: Math.min(Math.max(...xs) - RIDGE_CLEARANCE, halfW, within?.maxX ?? Infinity),
      minZ: Math.max(Math.min(...zs) + RIDGE_CLEARANCE, -halfL, within?.minZ ?? -Infinity),
      maxZ: Math.min(Math.max(...zs) - RIDGE_CLEARANCE, halfL, within?.maxZ ?? Infinity),
    };
    const cos = Math.cos((plane.tiltDeg * Math.PI) / 180);
    const alongZ = Math.round(plane.azimuthDeg) % 180 === 0;
    const size = { width: alongZ ? width : width * cos, length: alongZ ? length * cos : length };
    // A slope's bounding box reaches into its neighbours on a hip roof: keep only the spots on this
    // slope, or two slopes' grids offer overlapping spots on the same face.
    return spread(area.minZ, area.maxZ, size.length, gapZ)
      .flatMap((z) => spread(area.minX, area.maxX, size.width, gapX).map((x) => ({ x, z, ...size })))
      .filter((spot) => roofPlaneAt(building, spot.x, spot.z) === index);
  });
}

/** Tilt of a panel installed at a point: flush on a slope, on the standard low frame on a flat roof. */
export const installedTiltAt = (building: Building, x: number, z: number): number =>
  getRoofPlanes(building)[roofPlaneAt(building, x, z)]?.tiltDeg ?? SIMULATION_ASSUMPTIONS.installedPanelTiltDeg;
