/**
 * What each solar building is made of. Visual only: footprint, height and the flat roof come from
 * the building data, and nothing here rises above that roof.
 */
import type { Building } from '../types';

export type Facade = 'plaster' | 'glass' | 'concrete' | 'panel' | 'stone' | 'brick' | 'clinic' | 'terrace';

export interface BuildingStyle {
  facade: Facade;
  /** Real size of one drawn texture tile, metres. */
  tileWidth: number;
  storey: number;
  roughness: number;
  metalness: number;
}

/** A decorative block in building coordinates (centre), metres. */
export interface TrimBox {
  x: number;
  y: number;
  z: number;
  width: number;
  height: number;
  length: number;
  colour: string;
}

const matt = { roughness: 0.8, metalness: 0.02 };
const STYLES: Record<string, BuildingStyle> = {
  'bldg-1': { facade: 'concrete', tileWidth: 3, storey: 3.2, ...matt },
  'bldg-2': { facade: 'glass', tileWidth: 3, storey: 3.25, roughness: 0.22, metalness: 0.35 },
  'bldg-3': { facade: 'plaster', tileWidth: 3, storey: 3.3, ...matt },
  'bldg-4': { facade: 'panel', tileWidth: 4, storey: 3.25, roughness: 0.5, metalness: 0.2 },
  'bldg-5': { facade: 'stone', tileWidth: 2.8, storey: 8, ...matt },
  'bldg-6': { facade: 'brick', tileWidth: 3, storey: 3, ...matt },
  'bldg-7': { facade: 'clinic', tileWidth: 3.2, storey: 3, ...matt },
  'bldg-8': { facade: 'terrace', tileWidth: 15, storey: 7.5, ...matt },
};

export const buildingStyle = (building: Building): BuildingStyle => STYLES[building.id] ?? STYLES['bldg-1'];

/** Furthest any trim reaches past the walls. */
const REACH = 0.9;

export function facadeTrim(building: Building): TrimBox[] {
  const { width: w, length: l, height: h } = building;
  const { facade, storey, tileWidth } = buildingStyle(building);
  const storeys = Math.max(1, Math.round(h / storey));
  const floor = h / storeys;
  const trim: TrimBox[] = [];
  const add = (x: number, y: number, z: number, width: number, height: number, length: number, colour: string) =>
    trim.push({ x, y, z, width, height, length, colour });

  /** Balconies on both X walls: a slab and a rail for every other bay, from the first floor up. */
  const balconies = (slab: string, rail: string) => {
    const bays = Math.max(1, Math.round(l / tileWidth));
    const bay = l / bays;
    for (let f = 1; f < storeys; f++)
      for (let b = 0; b < bays; b += 2)
        for (const s of [1, -1]) {
          const z = -l / 2 + bay * (b + 0.5);
          const y = f * floor + 0.08;
          add(s * (w / 2 + REACH / 2), y, z, REACH, 0.16, bay * 0.9, slab);
          add(s * (w / 2 + REACH - 0.04), y + 0.55, z, 0.06, 0.95, bay * 0.9, rail);
          for (const e of [1, -1]) add(s * (w / 2 + REACH / 2), y + 0.55, z + e * bay * 0.44, REACH, 0.95, 0.06, rail);
        }
  };
  /** A canopy over the entrance in the middle of both Z walls. */
  const canopies = (span: number, colour: string) => {
    for (const s of [1, -1]) {
      add(0, 2.95, s * (l / 2 + REACH / 2), span, 0.2, REACH, colour);
      add(0, 1.3, s * (l / 2 + 0.05), span * 0.6, 2.6, 0.1, '#33464c');
    }
  };

  switch (facade) {
    case 'plaster':
      balconies('#f3ede0', '#8b6f52');
      break;
    case 'brick':
      balconies('#4a4d50', '#2f3335');
      break;
    case 'concrete':
      canopies(5, '#e9e6dd');
      break;
    case 'clinic':
      canopies(4, '#3f8f88');
      break;
    case 'glass':
      // Slim fins the full height of the tower
      for (const s of [1, -1]) {
        for (let x = -w / 2; x <= w / 2 + 0.01; x += w / 5) add(x, h / 2 - 0.1, s * (l / 2 + 0.12), 0.14, h - 0.3, 0.24, '#d5dcde');
        for (let z = -l / 2; z <= l / 2 + 0.01; z += l / 5) add(s * (w / 2 + 0.12), h / 2 - 0.1, z, 0.24, h - 0.3, 0.14, '#d5dcde');
      }
      canopies(4, '#d5dcde');
      break;
    case 'panel':
      // Sun shelves over every row of windows
      for (let f = 0; f < storeys; f++) {
        const y = (f + 0.86) * floor;
        for (const s of [1, -1]) {
          add(0, y, s * (l / 2 + 0.3), w + 0.1, 0.1, 0.6, '#b98a55');
          add(s * (w / 2 + 0.3), y, 0, 0.6, 0.1, l + 0.1, '#b98a55');
        }
      }
      break;
    case 'stone':
      // Colonnade on both Z walls under a stone beam
      for (const s of [1, -1]) {
        const z = s * (l / 2 + 0.5);
        for (let i = 0; i <= 6; i++) add(-w / 2 + 0.5 + (i * (w - 1)) / 6, h / 2 - 0.35, z, 0.6, h - 1.4, 0.6, '#efe6d2');
        add(0, h - 0.65, s * (l / 2 + 0.45), w, 0.8, 0.9, '#e6dbc3');
        add(0, 0.17, s * (l / 2 + 0.45), w, 0.34, 0.9, '#cfc5ae');
      }
      break;
    case 'terrace':
      // Three homes: a wall between each, and a hood over each door
      for (const s of [1, -1]) {
        for (const e of [-1, 1]) add(s * (w / 2 + 0.08), h / 2 - 0.1, (e * l) / 6, 0.16, h - 0.3, 0.3, '#f4f1ea');
        for (const home of [-1, 0, 1]) add(s * (w / 2 + 0.4), 2.75, (home * l) / 3 - s * 1.35, 0.8, 0.14, 1.7, '#5d4a3c');
      }
      break;
  }
  return trim;
}
