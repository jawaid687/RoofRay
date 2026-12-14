/**
 * The Blender-made models. Rebuild with assets/blender/build_assets.py.
 * Convention: metres, Y up, East +X, North -Z, origin at the centre of the base.
 * Visual only: shading keeps using the boxes built from building data.
 */
import type { ObstacleType } from '../../types';

export interface AssetSpec {
  readonly version: number;
  readonly url: string;
  /** Width (x), height (y), length (z) in metres. The model fills this box exactly. */
  readonly size: readonly [number, number, number];
  readonly maxTriangles: number;
  /** Trees only: furthest the canopy reaches from the trunk. */
  readonly canopyRadius?: number;
  readonly licence: string;
  readonly source: string;
}

const own = { version: 1, licence: 'Original work, same licence as this repository', source: 'assets/blender/build_assets.py' } as const;

export const ASSETS = {
  bldg_context_midrise: { ...own, url: '/models/bldg_context_midrise.glb', size: [12, 10, 10], maxTriangles: 1200 },
  tree_street: { ...own, url: '/models/tree_street.glb', size: [3, 4.75, 2.87], maxTriangles: 200, canopyRadius: 1.51 },
  tree_tall: { ...own, url: '/models/tree_tall.glb', size: [1.96, 5.85, 1.98], maxTriangles: 200, canopyRadius: 1 },
  tree_small: { ...own, url: '/models/tree_small.glb', size: [2.3, 3.15, 2.22], maxTriangles: 200, canopyRadius: 1.19 },
  roof_hvac: { ...own, url: '/models/roof_hvac.glb', size: [2.2, 1.5, 2.0], maxTriangles: 400 },
  roof_water_tank: { ...own, url: '/models/roof_water_tank.glb', size: [1.8, 2.2, 1.8], maxTriangles: 500 },
  roof_utility_room: { ...own, url: '/models/roof_utility_room.glb', size: [3.5, 2.8, 4], maxTriangles: 200 },
} as const satisfies Record<string, AssetSpec>;

export type AssetId = keyof typeof ASSETS;

/** Tree shapes, in the order the street layout numbers them. */
export const TREE_VARIANTS = ['tree_street', 'tree_tall', 'tree_small'] as const satisfies readonly AssetId[];

/** Model drawn for each kind of rooftop obstacle. Kinds without one keep the built-in shape. */
export const OBSTACLE_ASSETS: Partial<Record<ObstacleType, AssetId>> = {
  hvac: 'roof_hvac',
  water_tank: 'roof_water_tank',
  utility_room: 'roof_utility_room',
};

/** Scale that makes a model fill a box of the given size. */
export const fitScale = (size: AssetSpec['size'], target: { width: number; height: number; length: number }): [number, number, number] => [
  target.width / size[0],
  target.height / size[1],
  target.length / size[2],
];

/** Where and how large to draw a rooftop model so it fills the obstacle's shading box. */
export const placeOnRoof = (
  building: { position: readonly [number, number, number]; height: number },
  obstacle: { relX: number; relZ: number; width: number; height: number; length: number },
  id: AssetId,
): { position: [number, number, number]; scale: [number, number, number] } => ({
  position: [building.position[0] + obstacle.relX, building.position[1] + building.height, building.position[2] + obstacle.relZ],
  scale: fitScale(ASSETS[id].size, obstacle),
});
