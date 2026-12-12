/**
 * Roof-edge parapet geometry: the single source of truth for both the 3D view (BuildingMesh)
 * and the shading raycaster. Pure TypeScript (no Three.js / React).
 *
 * A parapet is a closed ring of four walls standing on the roof plane at the roof edge:
 *   North/South walls span the full roof width; East/West walls fill the length between them.
 * Coordinates are roof-local (origin at the roof centre, North = -Z, East = +X); heights are
 * measured from the roof plane.
 */

import { Building } from '../types';
import { SIMULATION_ASSUMPTIONS } from '../config/assumptions';

export interface ParapetWall {
  readonly side: 'north' | 'south' | 'west' | 'east';
  readonly centerX: number;
  readonly centerZ: number;
  readonly sizeX: number;
  readonly sizeY: number;
  readonly sizeZ: number;
}

const valid = (v: number) => Number.isFinite(v) && v > 0;

/** Parapet height (m) of a building; 0 when it has none or the value is invalid. */
export function getParapetHeight(building: Building): number {
  const h = building.parapetHeight ?? SIMULATION_ASSUMPTIONS.parapetHeightM;
  return valid(h) ? h : 0;
}

/** Parapet thickness (m), limited so opposite walls never overlap; 0 when invalid. */
export function getParapetThickness(building: Building): number {
  const t = building.parapetThickness ?? SIMULATION_ASSUMPTIONS.parapetThicknessM;
  if (!valid(t)) return 0;
  return Math.min(t, building.width / 2, building.length / 2);
}

/** The four walls of the building's parapet (empty when it has no parapet). */
export function getParapetWalls(building: Building): ParapetWall[] {
  const h = getParapetHeight(building);
  const t = getParapetThickness(building);
  if (h === 0 || t === 0) return [];
  const { width: w, length: l } = building;
  return [
    { side: 'north', centerX: 0, centerZ: -l / 2 + t / 2, sizeX: w, sizeY: h, sizeZ: t },
    { side: 'south', centerX: 0, centerZ: l / 2 - t / 2, sizeX: w, sizeY: h, sizeZ: t },
    { side: 'west', centerX: -w / 2 + t / 2, centerZ: 0, sizeX: t, sizeY: h, sizeZ: l - 2 * t },
    { side: 'east', centerX: w / 2 - t / 2, centerZ: 0, sizeX: t, sizeY: h, sizeZ: l - 2 * t },
  ];
}
