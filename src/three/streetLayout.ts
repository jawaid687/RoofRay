/**
 * Where the decorative streets go: a ring around the buildings, worked out from their footprints.
 * Visual only. Shading and yield use the building data alone.
 */
import type { Building } from '../types';

/** Ground rectangle in world x/z. */
export interface Rect {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface Ring {
  north: Rect;
  south: Rect;
  west: Rect;
  east: Rect;
}

export interface StreetLayout {
  roads: Ring;
  sidewalks: Ring;
  /** Yellow centre-line marks. */
  dashes: Rect[];
  trees: Tree[];
}

export interface Tree {
  x: number;
  z: number;
  /** Which of the tree shapes (see TREE_VARIANTS). */
  variant: number;
  scale: number;
  /** Rotation about the trunk, radians. */
  turn: number;
  /** On the sidewalk, or on open ground between the buildings. */
  kind: 'street' | 'garden';
}

export const ROAD_WIDTH = 12;
export const SIDEWALK_WIDTH = 2.5;
export const TREE_TRUNK_RADIUS = 0.26;
/** Open ground between the outermost walls and the sidewalk. */
const SETBACK = 1;
const DASH_LENGTH = 4.5;
const DASH_WIDTH = 0.3;
const DASH_PITCH = 9.5;
const TREES_PER_SIDE = 3;
const GARDEN_TREES = 5;
/** Room a tree on open ground needs from walls and sidewalks: more than any canopy at full size. */
const GARDEN_CLEARANCE = 2.6;
const TREE_SCALES = [1, 0.9, 1.08];
const GOLDEN_ANGLE = 2.4;

export const footprint = ({ position: [x, , z], width, length }: Building): Rect => ({
  minX: x - width / 2,
  maxX: x + width / 2,
  minZ: z - length / 2,
  maxZ: z + length / 2,
});

const grow = (r: Rect, by: number): Rect => ({ minX: r.minX - by, maxX: r.maxX + by, minZ: r.minZ - by, maxZ: r.maxZ + by });

/** Four strips inside `outer`: north and south run the full width, west and east fill between them. */
function ring(outer: Rect, width: number): Ring {
  const minZ = outer.minZ + width;
  const maxZ = outer.maxZ - width;
  return {
    north: { ...outer, maxZ: minZ },
    south: { ...outer, minZ: maxZ },
    west: { minX: outer.minX, maxX: outer.minX + width, minZ, maxZ },
    east: { minX: outer.maxX - width, maxX: outer.maxX, minZ, maxZ },
  };
}

/** Evenly spaced points from `from` to `to`, both ends left clear. */
const spread = (from: number, to: number, count: number) =>
  Array.from({ length: count }, (_, i) => from + ((to - from) * (i + 1)) / (count + 1));

/** Dash centres along a road, a whole number of them, centred on its length. */
function dashCentres(from: number, to: number): number[] {
  const count = Math.floor((to - from - DASH_LENGTH) / DASH_PITCH) + 1;
  const first = (from + to) / 2 - ((count - 1) * DASH_PITCH) / 2;
  return Array.from({ length: count }, (_, i) => first + i * DASH_PITCH);
}

const distance = (x: number, z: number, r: Rect) => Math.hypot(Math.max(r.minX - x, 0, x - r.maxX), Math.max(r.minZ - z, 0, z - r.maxZ));

/**
 * Spreads trees over the open ground: each one goes where it is furthest from the trees already
 * placed, on a one-metre grid that keeps clear of every building and the sidewalks.
 */
function gardenSpots(inside: Rect, feet: Rect[], taken: [number, number][], count: number): [number, number][] {
  const free: [number, number][] = [];
  const area = grow(inside, -GARDEN_CLEARANCE);
  for (let x = Math.ceil(area.minX); x <= area.maxX; x++)
    for (let z = Math.ceil(area.minZ); z <= area.maxZ; z++)
      if (feet.every((f) => distance(x, z, f) >= GARDEN_CLEARANCE)) free.push([x, z]);

  const all = [...taken];
  const chosen: [number, number][] = [];
  while (chosen.length < count) {
    let best: [number, number] | null = null;
    let room = GARDEN_CLEARANCE * 2;
    for (const [x, z] of free) {
      const nearest = Math.min(...all.map(([a, b]) => Math.hypot(a - x, b - z)));
      if (nearest > room) [best, room] = [[x, z], nearest];
    }
    if (!best) break;
    all.push(best);
    chosen.push(best);
  }
  return chosen;
}

export function buildStreetLayout(buildings: readonly Building[]): StreetLayout {
  const feet = buildings.map(footprint);
  const cluster: Rect = {
    minX: Math.min(...feet.map((f) => f.minX)),
    maxX: Math.max(...feet.map((f) => f.maxX)),
    minZ: Math.min(...feet.map((f) => f.minZ)),
    maxZ: Math.max(...feet.map((f) => f.maxZ)),
  };
  const sidewalkOuter = grow(cluster, SETBACK + SIDEWALK_WIDTH);
  const roadOuter = grow(sidewalkOuter, ROAD_WIDTH);
  const roads = ring(roadOuter, ROAD_WIDTH);

  // Lane marks run between the corner centres, so the two directions never cross.
  const half = ROAD_WIDTH / 2;
  const alongX = dashCentres(roadOuter.minX + ROAD_WIDTH, roadOuter.maxX - ROAD_WIDTH).flatMap((x) =>
    [roadOuter.minZ + half, roadOuter.maxZ - half].map((z) => ({ minX: x - DASH_LENGTH / 2, maxX: x + DASH_LENGTH / 2, minZ: z - DASH_WIDTH / 2, maxZ: z + DASH_WIDTH / 2 })),
  );
  const alongZ = dashCentres(roadOuter.minZ + ROAD_WIDTH, roadOuter.maxZ - ROAD_WIDTH).flatMap((z) =>
    [roadOuter.minX + half, roadOuter.maxX - half].map((x) => ({ minX: x - DASH_WIDTH / 2, maxX: x + DASH_WIDTH / 2, minZ: z - DASH_LENGTH / 2, maxZ: z + DASH_LENGTH / 2 })),
  );

  // Trees stand in the middle of the sidewalk.
  const mid = grow(sidewalkOuter, -SIDEWALK_WIDTH / 2);
  const street: [number, number][] = [
    ...spread(mid.minX, mid.maxX, TREES_PER_SIDE).flatMap((x): [number, number][] => [[x, mid.minZ], [x, mid.maxZ]]),
    ...spread(mid.minZ, mid.maxZ, TREES_PER_SIDE).flatMap((z): [number, number][] => [[mid.minX, z], [mid.maxX, z]]),
  ];

  const garden = gardenSpots(grow(sidewalkOuter, -SIDEWALK_WIDTH), feet, street, GARDEN_TREES);
  const trees: Tree[] = [...street, ...garden].map(([x, z], i) => ({
    x,
    z,
    variant: i % TREE_SCALES.length,
    scale: TREE_SCALES[(i + Math.floor(i / 3)) % TREE_SCALES.length],
    turn: (i * GOLDEN_ANGLE) % (Math.PI * 2),
    kind: i < street.length ? 'street' : 'garden',
  }));

  return { roads, sidewalks: ring(sidewalkOuter, SIDEWALK_WIDTH), dashes: [...alongX, ...alongZ], trees };
}
