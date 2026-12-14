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
  trees: [number, number][];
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
  const trees: [number, number][] = [
    ...spread(mid.minX, mid.maxX, TREES_PER_SIDE).flatMap((x): [number, number][] => [[x, mid.minZ], [x, mid.maxZ]]),
    ...spread(mid.minZ, mid.maxZ, TREES_PER_SIDE).flatMap((z): [number, number][] => [[mid.minX, z], [mid.maxX, z]]),
  ];

  return { roads, sidewalks: ring(sidewalkOuter, SIDEWALK_WIDTH), dashes: [...alongX, ...alongZ], trees };
}
