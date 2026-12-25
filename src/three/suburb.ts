/**
 * The ordinary houses across the ring road: which house stands where.
 * Visual only. Every house is lower than the lowest solar roof, so it could not shade one, and the
 * figures are right to leave it out (tests/houses.test.ts holds this).
 */
import type { Building } from '../types';
import { buildStreetLayout, type Rect, type Tree } from './streetLayout';

export const ROOF_FORMS = ['gable', 'hip', 'flat', 'cross', 'gambrel', 'shed'] as const;
export type RoofForm = (typeof ROOF_FORMS)[number];

export interface House {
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
  /** Ground the house may use, eaves included. */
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

/** How far the eaves reach past the walls, and an L-shaped house's front wing past its main wall. */
export const EAVES = 0.55;
export const WING_REACH = 2.6;

const PITCH = 17;
const FRONT_GARDEN = 4;

/** Evenly spaced lot centres on a stretch of road, as many as fit. */
function along(from: number, to: number): number[] {
  const count = Math.floor((to - from) / PITCH);
  const first = (from + to) / 2 - ((count - 1) * PITCH) / 2;
  return Array.from({ length: count }, (_, i) => first + i * PITCH);
}

export function buildSuburb(buildings: readonly Building[]): { houses: House[]; trees: Tree[] } {
  const { roads } = buildStreetLayout(buildings);
  const { minX, maxX, minZ } = roads.north;
  const { maxZ } = roads.south;

  // [point on the road's outer edge, direction away from the road, rotation that faces the road]
  const plots: { edge: [number, number]; out: [number, number]; turn: number }[] = [
    // An even number each side of x = 0 leaves the compass letters in a gap
    ...[-2.5, -1.5, -0.5, 0.5, 1.5, 2.5].map((i) => ({ edge: [i * PITCH, minZ] as [number, number], out: [0, -1] as [number, number], turn: 0 })),
    ...along(minZ, maxZ).map((z) => ({ edge: [maxX, z] as [number, number], out: [1, 0] as [number, number], turn: -Math.PI / 2 })),
    ...[2.5, 1.5, 0.5, -0.5, -1.5, -2.5].map((i) => ({ edge: [i * PITCH, maxZ] as [number, number], out: [0, 1] as [number, number], turn: Math.PI })),
    ...along(minZ, maxZ).map((z) => ({ edge: [minX, z] as [number, number], out: [-1, 0] as [number, number], turn: Math.PI / 2 })),
  ];

  const houses = plots.map(({ edge, out, turn }, i): House => {
    const design = DESIGNS[(i * 7) % DESIGNS.length];
    const front = design.depth / 2 + (design.roof === 'cross' ? WING_REACH : 0) + EAVES;
    const back = design.depth / 2 + EAVES;
    const side = design.width / 2 + EAVES;
    // Not a ruled line of fronts: each house sits a little nearer or further
    const garden = FRONT_GARDEN + (i % 3) * 0.8;
    const x = edge[0] + out[0] * (garden + front);
    const z = edge[1] + out[1] * (garden + front);
    const lot = out[0]
      ? { minX: x - (out[0] > 0 ? front : back), maxX: x + (out[0] > 0 ? back : front), minZ: z - side, maxZ: z + side }
      : { minX: x - side, maxX: x + side, minZ: z - (out[1] > 0 ? front : back), maxZ: z + (out[1] > 0 ? back : front) };
    return { ...design, x, z, turn, pathLength: garden + EAVES, lot };
  });

  // One tree at the back corner of every other house, in the gap to the next lot
  const trees = plots.flatMap(({ edge, out }, i): Tree[] =>
    i % 2 ? [] : [{
      x: edge[0] + out[0] * 11 + (out[0] ? 0 : PITCH / 2),
      z: edge[1] + out[1] * 11 + (out[0] ? PITCH / 2 : 0),
      variant: (i / 2) % 3,
      scale: 0.95 + ((i / 2) % 4) * 0.08,
      turn: i * 1.7,
      kind: 'garden',
    }],
  );
  return { houses, trees };
}
