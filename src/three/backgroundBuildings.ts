/**
 * Three scenery buildings lining the far side of the ring road, drawn like the other eight. They are
 * not part of the solar model: they are placed and sized so that they would add shade only with the
 * sun a few degrees up, in every city the app offers (see the test).
 */
import type { Building, RoofObstacle } from '../types';

const equipment = (type: 'hvac' | 'utility_room', relX: number, relZ: number): RoofObstacle =>
  type === 'hvac'
    ? { id: `scenery-hvac-${relX}-${relZ}`, type, name: 'HVAC', relX, relZ, width: 2.2, length: 2, height: 1.5 }
    : { id: `scenery-room-${relX}-${relZ}`, type, name: 'Utility room', relX, relZ, width: 3.5, length: 4, height: 2.8 };

const scenery = (id: string, x: number, z: number, width: number, length: number, height: number, color: string, roofObstacles: RoofObstacle[]): Building =>
  ({ id, name: id, type: 'commercial', position: [x, 0, z], width, length, height, roofType: 'flat', defaultMonthlyKWh: 0, color, description: '', roofObstacles });

/** West, east, north. */
export const BACKGROUND_BUILDINGS: readonly Building[] = [
  scenery('scenery-west', -67, 4, 10, 20, 9, '#55667b', [equipment('utility_room', -1, -5), equipment('hvac', 1, 4)]),
  scenery('scenery-east', 66, -40, 10, 18, 11, '#4c5d73', [equipment('hvac', 1, -4), equipment('hvac', -1, 4)]),
  scenery('scenery-north', -8, -52.5, 26, 10, 9, '#5a6b80', [equipment('utility_room', 7, 0), equipment('hvac', -5, 1), equipment('hvac', -8.5, 1)]),
];
