/**
 * The model colony, laid out like a developer's gated estate: a row of houses along the north and south
 * roads, a centre block with the eight sample buildings around a park and houses filling its corners, and
 * tree-lined avenues to the east and west. 22 numbered houses, all facing a road.
 * Every one is a Building, so all can be chosen, planned and shaded alike.
 * The houses stay lower than the lowest of the eight, so the eight keep their figures.
 */
import { buildStreetLayout, footprint, gardenSpots, type Rect, type Tree } from '../three/streetLayout';
import { ASSETS, TREE_VARIANTS } from '../three/assets/manifest';
import type { Building, RoofObstacle, SlopedRoof, TreeCrown } from '../types';
import { INITIAL_BUILDINGS } from './buildings';

export const ROOF_FORMS = ['gable', 'hip', 'flat', 'cross', 'gambrel', 'shed'] as const;
export type RoofForm = (typeof ROOF_FORMS)[number];

/** How a house looks. Its size and roof as the figures see them are in `building`. */
export interface House {
  building: Building;
  /** Middle of the main walls. */
  x: number;
  z: number;
  /** Rotation about the vertical, radians. The front faces the road. */
  turn: number;
  /** Walls: along the road, and away from it. */
  width: number;
  depth: number;
  wallHeight: number;
  /** Roof height above the walls. */
  rise: number;
  storeys: 1 | 2;
  roof: RoofForm;
  roofing: 'tile' | 'tin';
  wallColour: string;
  roofColour: string;
  chimney: boolean;
  porch: boolean;
  /** Front door to road edge. */
  pathLength: number;
  /** Ground the house covers, eaves included. */
  lot: Rect;
}

type Design = Pick<House, 'width' | 'depth' | 'wallHeight' | 'rise' | 'storeys' | 'roof' | 'roofing' | 'wallColour' | 'roofColour' | 'chimney' | 'porch'>;

const DESIGNS: Design[] = [
  { roof: 'gable', width: 10.5, depth: 8, wallHeight: 3.1, rise: 2.6, storeys: 1, roofing: 'tile', wallColour: '#efe4cf', roofColour: '#a87460', chimney: true, porch: true },
  { roof: 'flat', width: 9.5, depth: 9, wallHeight: 5.8, rise: 0, storeys: 2, roofing: 'tile', wallColour: '#dfe3dc', roofColour: '#b9b6ac', chimney: false, porch: true },
  { roof: 'hip', width: 11, depth: 8.5, wallHeight: 3.1, rise: 2.4, storeys: 1, roofing: 'tile', wallColour: '#e9d9b8', roofColour: '#83604f', chimney: false, porch: true },
  { roof: 'gable', width: 9, depth: 7.5, wallHeight: 5, rise: 2, storeys: 2, roofing: 'tile', wallColour: '#b86f55', roofColour: '#555d63', chimney: true, porch: false },
  { roof: 'cross', width: 11, depth: 7, wallHeight: 3.1, rise: 2.5, storeys: 1, roofing: 'tile', wallColour: '#f1ede4', roofColour: '#5f6b62', chimney: false, porch: false },
  { roof: 'gable', width: 9.5, depth: 7, wallHeight: 2.9, rise: 2, storeys: 1, roofing: 'tin', wallColour: '#9fb8a4', roofColour: '#a9695a', chimney: false, porch: true },
  { roof: 'gambrel', width: 9.5, depth: 8, wallHeight: 3, rise: 3.6, storeys: 1, roofing: 'tile', wallColour: '#d6dde0', roofColour: '#6b4b3e', chimney: false, porch: false },
  { roof: 'flat', width: 10.5, depth: 8.5, wallHeight: 3.2, rise: 0, storeys: 1, roofing: 'tile', wallColour: '#e6c9a8', roofColour: '#b9b6ac', chimney: false, porch: true },
  { roof: 'shed', width: 10, depth: 7.5, wallHeight: 3, rise: 1.9, storeys: 1, roofing: 'tin', wallColour: '#c9b59a', roofColour: '#8c979c', chimney: false, porch: false },
  { roof: 'hip', width: 9.5, depth: 8.5, wallHeight: 5, rise: 1.9, storeys: 2, roofing: 'tile', wallColour: '#e4e0d6', roofColour: '#9c6e5c', chimney: true, porch: true },
];

/** How far the eaves reach past the walls (less on a barn roof), and an L-shaped house's front wing past its main wall. */
export const EAVES = 0.55;
export const BARN_FOOT = 0.3;
export const WING_REACH = 2.6;
/** Highest point of any house, chimneys included: below the lowest of the eight roofs (7.5 m). */
export const HOUSE_LIMIT = 7.35;
/** Flat houses: roof slab above the wall tops, and the low wall around it. */
export const FLAT_ROOF = { slab: 0.18, finish: 0.02, parapet: 0.55, thickness: 0.15 };

/** Wall to road edge behind the north and south rows, and the planted verge of the two avenues. */
const PLOT_DEPTH = 18.5;
const VERGE = 5.6;
/** Front garden of the outer rows; the plots of the centre block are shallower. */
const FRONT_GARDEN = 4.6;
const INNER_GARDEN = 3;
const GATE_WIDTH = 5;
/** Sample monthly use, from the planner's own presets: a townhouse and a family home. */
const MONTHLY_KWH = { 1: 650, 2: 950 } as const;

const { roads, sidewalks, trees: streetTrees } = buildStreetLayout(INITIAL_BUILDINGS);
const { minX: WEST, maxX: EAST, minZ: NORTH } = roads.north;
const { maxZ: SOUTH } = roads.south;

type Pair = [number, number];
/** `edge`: middle of the plot's road side. `out`: from the road into the plot. */
interface Plot { edge: Pair; out: Pair; front: SlopedRoof['front']; width: number; garden: number }

/** A plot's middle and width along its road. */
interface Stretch { at: number; width: number }

/** Equal plots filling a stretch of road from end to end. */
const row = (from: number, to: number, count: number): Stretch[] =>
  Array.from({ length: count }, (_, i) => ({ at: from + ((to - from) * (i + 0.5)) / count, width: Math.abs(to - from) / count }));

/** Plots on one side of a road that runs along `line`, lying `out` from it. Their houses face the road. */
const plotsOn = (line: number, out: Pair, garden: number) => ({ at, width }: Stretch): Plot => ({
  edge: out[0] ? [line, at] : [at, line],
  out,
  front: out[0] ? (out[0] > 0 ? 270 : 90) : out[1] > 0 ? 0 : 180,
  width,
  garden,
});

/** Middle of the gate to where the wall, the plots and the hedges beside it begin. */
const GATE_SIDE = GATE_WIDTH / 2 + 0.5;
/** Inner edges of the sidewalk round the centre block. */
const BLOCK = { west: sidewalks.west.maxX, east: sidewalks.east.minX, north: sidewalks.north.maxZ, south: sidewalks.south.minZ };
/** Room a house in the centre block takes back from the sidewalk, and leaves beside a larger building. */
const INNER_DEPTH = 12;
const APART = 2;
const named = (id: string): Rect => footprint(INITIAL_BUILDINGS.find((b) => b.id === id)!);
const [library, condos, clinic, townhomes] = ['bldg-5', 'bldg-6', 'bldg-7', 'bldg-8'].map(named);

const northRow = row(WEST, EAST, 6);
/** From the east, parted by the gate. */
const southRow = [...row(EAST, GATE_SIDE, 3), ...row(-GATE_SIDE, WEST, 3)];

/** Clockwise from the north-west corner, so the house numbers run on round the ring road. */
const PLOTS: Plot[] = [
  ...northRow.map(plotsOn(NORTH, [0, -1], FRONT_GARDEN)),
  // Centre block, east half: north side, east side, south side
  ...row(library.maxX + APART, BLOCK.east, 2).map(plotsOn(BLOCK.north, [0, 1], INNER_GARDEN)),
  ...row(townhomes.maxZ + APART, BLOCK.south, 2).map(plotsOn(BLOCK.east, [-1, 0], INNER_GARDEN)),
  ...row(BLOCK.east - INNER_DEPTH, condos.maxX + APART, 1).map(plotsOn(BLOCK.south, [0, -1], INNER_GARDEN)),
  ...southRow.map(plotsOn(SOUTH, [0, 1], FRONT_GARDEN)),
  // Centre block, west half: south side, west side, north side
  ...row(condos.minX - APART, BLOCK.west + INNER_DEPTH, 1).map(plotsOn(BLOCK.south, [0, -1], INNER_GARDEN)),
  ...row(BLOCK.south, clinic.maxZ + APART, 2).map(plotsOn(BLOCK.west, [1, 0], INNER_GARDEN)),
  ...row(BLOCK.west, library.minX - APART, 2).map(plotsOn(BLOCK.north, [0, 1], INNER_GARDEN)),
];

const TURN = { 180: 0, 270: -Math.PI / 2, 0: Math.PI, 90: Math.PI / 2 } as const;

function house({ edge, out, front, garden }: Plot, i: number): House {
  const design = DESIGNS[(i * 7) % DESIGNS.length];
  const { width: w, depth: d, wallHeight: h, rise, roof } = design;
  const wing = roof === 'cross' ? WING_REACH : 0;
  const overhang = roof === 'flat' ? 0 : roof === 'gambrel' ? BARN_FOOT : EAVES;
  const side = roof === 'flat' ? 0 : EAVES;
  const away = garden + EAVES + wing + d / 2;
  const x = edge[0] + out[0] * away;
  const z = edge[1] + out[1] * away;
  // The roof seen from above, wing included; its middle lies half a wing nearer the road
  const [across, deep] = [w + 2 * side, d + 2 * overhang + wing];
  const [width, length] = out[0] ? [deep, across] : [across, deep];
  const cx = x - (out[0] * wing) / 2;
  const cz = z - (out[1] * wing) / 2;
  const lot = { minX: cx - width / 2 - (EAVES - side), maxX: cx + width / 2 + (EAVES - side), minZ: cz - length / 2 - (EAVES - side), maxZ: cz + length / 2 + (EAVES - side) };

  const id = `house-${i + 1}`;
  const turn = TURN[front];
  /** Something on the roof, given from the house's own front. */
  const onRoof = (key: string, name: string, type: RoofObstacle['type'], u: number, v: number, size: [number, number, number]): RoofObstacle => {
    const [cos, sin] = [Math.round(Math.cos(turn)), Math.round(Math.sin(turn))];
    const [ow, ol] = out[0] ? [size[1], size[0]] : size;
    return { id: `${id}-${key}`, name, type, relX: x - cx + u * cos + v * sin, relZ: z - cz + v * cos - u * sin, width: ow, length: ol, height: size[2] };
  };
  const { finish } = FLAT_ROOF;
  const roofObstacles =
    roof === 'flat'
      ? [
          onRoof('stairs', design.storeys === 1 ? 'Stair room' : 'Roof platform', 'utility_room', -w / 4, -d / 5, [2.6, 2.8, (design.storeys === 1 ? 2.2 : 0.9) - finish]),
          onRoof('tank', 'Water tank', 'water_tank', w / 4, -d / 5, [1.2, 1.2, 1.05 - finish]),
        ]
      : design.chimney
      ? [onRoof('chimney', 'Chimney', 'chimney', w * 0.3, -d * 0.16, [0.8, 0.7, Math.min(h + rise + 0.4, HOUSE_LIMIT) - h])]
      : [];

  const building: Building = {
    id,
    name: `House ${i + 1}`,
    type: 'residential',
    position: [cx, 0, cz],
    width,
    length,
    height: roof === 'flat' ? h + FLAT_ROOF.slab + finish : h,
    roofType: roof,
    ...(roof !== 'flat' && { roof: { front, wallWidth: w, wallDepth: d, rise, eaves: EAVES, ...(wing && { wing }) } }),
    parapetHeight: roof === 'flat' ? FLAT_ROOF.parapet - finish : 0,
    parapetThickness: FLAT_ROOF.thickness,
    defaultMonthlyKWh: MONTHLY_KWH[design.storeys],
    color: design.wallColour,
    roofObstacles,
  };
  return { ...design, building, x, z, turn, pathLength: garden + EAVES, lot };
}

const plain = PLOTS.map(house);

/** The park between the eight buildings: a pond and a round lawn on one path. */
export const GREENS = [
  { x: 0, z: -6, pond: true },
  { x: 0, z: 15, pond: false },
];
export const GREEN_RADIUS = 7;

// ---- Grounds: boundary, gate, hedges and lamps. Low or thin, so they do not shade a roof.

const limits: Rect = { minX: WEST - VERGE, maxX: EAST + VERGE, minZ: NORTH - PLOT_DEPTH, maxZ: SOUTH + PLOT_DEPTH };
const strip = (minX: number, maxX: number, minZ: number, maxZ: number): Rect => ({ minX, maxX, minZ, maxZ });
const HEDGE = 0.5;
const WALL = 0.3;

export const GROUNDS = {
  limits,
  roads,
  sidewalks,
  gate: { x: 0, z: limits.maxZ, width: GATE_WIDTH },
  /** Through the park, from the library to the condos. */
  parkPath: strip(-1.1, 1.1, library.maxZ + 0.5, condos.minZ - 0.5),
  /** From the ring road out through the gate. */
  entry: strip(-GATE_WIDTH / 2, GATE_WIDTH / 2, SOUTH, limits.maxZ + 14),
  walls: [
    strip(limits.minX, limits.maxX, limits.minZ, limits.minZ + WALL),
    strip(limits.minX, limits.minX + WALL, limits.minZ, limits.maxZ),
    strip(limits.maxX - WALL, limits.maxX, limits.minZ, limits.maxZ),
    strip(limits.minX, -GATE_SIDE, limits.maxZ - WALL, limits.maxZ),
    strip(GATE_SIDE, limits.maxX, limits.maxZ - WALL, limits.maxZ),
  ],
  /** Along both sides of each plot and its front, open at the garden path. */
  hedges: PLOTS.flatMap(({ edge, out, width }, i): Rect[] => {
    const h = plain[i];
    const doorAlong = (h.roof === 'cross' ? h.width / 4 : 0) * (out[0] ? -out[0] : out[1] < 0 ? 1 : -1);
    const place = (from: number, to: number, near: number, far: number): Rect => {
      const a = [edge[0] + out[0] * near, edge[0] + out[0] * far].sort((p, q) => p - q);
      const b = [edge[1] + out[1] * near, edge[1] + out[1] * far].sort((p, q) => p - q);
      return out[0] ? strip(a[0], a[1], edge[1] + from, edge[1] + to) : strip(edge[0] + from, edge[0] + to, b[0], b[1]);
    };
    const half = width / 2 - 0.6;
    return [
      place(-half, doorAlong - 1, 0.5, 0.5 + HEDGE),
      place(doorAlong + 1, half, 0.5, 0.5 + HEDGE),
      place(-half, -half + HEDGE, 0.5, 9),
      place(half - HEDGE, half, 0.5, 9),
    ];
  }),
  /** Street lamps on the outer side of the road; toX and toZ point over the road. */
  lamps: [
    ...northRow.filter((_, i) => i % 2 === 0).map(({ at, width }) => ({ x: at + width / 2, z: NORTH - 0.25, toX: 0, toZ: 1 })),
    ...[southRow[0].at - southRow[0].width / 2, GATE_SIDE + 1, -GATE_SIDE - 1, southRow[5].at + southRow[5].width / 2].map((x) => ({ x, z: SOUTH + 0.25, toX: 0, toZ: -1 })),
    ...row(NORTH, SOUTH, 3).flatMap(({ at }) => [
      { x: WEST - 0.25, z: at, toX: 1, toZ: 0 },
      { x: EAST + 0.25, z: at, toX: -1, toZ: 0 },
    ]),
  ],
} as const;

// ---- Trees

const spot = ([x, z]: Pair, i: number): Tree => ({ x, z, variant: i % 3, scale: 0.95 + (i % 4) * 0.05, turn: i * 1.7 });

/** One line of trees along each avenue, between the road and the wall. */
const avenueTrees = row(NORTH, SOUTH, 13).flatMap(({ at }): Pair[] => [[WEST - VERGE / 2, at], [EAST + VERGE / 2, at]]);

/** The rest go where the ground is barest: between houses, in back gardens and in the park. */
/** A ceiling only: the room each tree needs ends the planting sooner. */
const MAX_GARDEN_TREES = 80;
const gardenTrees = gardenSpots(
  { ...limits, minX: limits.minX + WALL, maxX: limits.maxX - WALL },
  [
    ...Object.values(roads), ...Object.values(sidewalks), GROUNDS.entry, GROUNDS.parkPath,
    ...INITIAL_BUILDINGS.map(footprint),
    ...plain.map((h) => h.lot),
    ...GREENS.map(({ x, z }) => strip(x - GREEN_RADIUS + 1, x + GREEN_RADIUS - 1, z - GREEN_RADIUS + 1, z + GREEN_RADIUS - 1)),
  ],
  [...streetTrees.map((t): Pair => [t.x, t.z]), ...avenueTrees],
  MAX_GARDEN_TREES,
  GROUNDS.hedges,
);

/** All trees of the colony, as drawn. */
export const COLONY_TREES: Tree[] = [...streetTrees, ...[...avenueTrees, ...gardenTrees].map(spot)];

/** Lowest leaf of each tree model, as a share of its height (assets/blender/build_assets.py). */
const CROWN_BASE = { tree_street: 0.35, tree_tall: 0.24, tree_small: 0.4 } as const;

export function crownOf(tree: Tree): TreeCrown {
  const id = TREE_VARIANTS[tree.variant];
  const height = ASSETS[id].size[1] * tree.scale;
  const base = height * CROWN_BASE[id];
  return { x: tree.x, y: (height + base) / 2, z: tree.z, radius: ASSETS[id].canopyRadius * tree.scale, halfHeight: (height - base) / 2 };
}

/** Each tree belongs to the house nearest to it, so its shade reaches the figures of every roof once. */
export const COLONY_HOUSES: House[] = plain.map((h, i) => ({
  ...h,
  building: {
    ...h.building,
    trees: COLONY_TREES.filter((t) => plain.reduce((near, other, k) => (Math.hypot(other.x - t.x, other.z - t.z) < Math.hypot(plain[near].x - t.x, plain[near].z - t.z) ? k : near), 0) === i).map(crownOf),
  },
}));

/** Everything the planner knows: the eight buildings, then the houses by number. */
export const COLONY_BUILDINGS: readonly Building[] = Object.freeze([...INITIAL_BUILDINGS, ...COLONY_HOUSES.map((h) => deepFreeze(h.building))]);

function deepFreeze<T>(value: T): T {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) Object.values(Object.freeze(value)).forEach(deepFreeze);
  return value;
}

const houseNumber = (id: string) => /^house-(\d+)$/.exec(id)?.[1];
export const isColonyHouse = (building: Building): boolean => houseNumber(building.id) !== undefined;
/** The number on the door; undefined for the eight named buildings. */
export const getHouseNumber = (building: Building): number | undefined => (isColonyHouse(building) ? Number(houseNumber(building.id)) : undefined);
export const findBuilding = (id: string): Building | undefined => COLONY_BUILDINGS.find((b) => b.id === id);
