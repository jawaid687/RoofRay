/**
 * Draws the houses of data/colony.ts as four merged shapes, one per material, so a whole neighbourhood
 * costs four draw calls. Colour is per vertex; roof texture coordinates are in metres.
 */
import * as THREE from 'three';
import { EAVES, FLAT_ROOF, HOUSE_LIMIT, WING_REACH, type House } from '../data/colony';

export type HousePart = 'plain' | 'tile' | 'tin' | 'glass';
type P = [number, number, number];

const TRIM = '#f4f1ea';
const CONCRETE = '#bdbab0';
const DOORS = ['#6d3b2c', '#2f5a55', '#7a5a34'];
const ROOF_THICKNESS = 0.14;

/** Collects flat faces in a house's own coordinates: front +Z, ground y = 0. */
class Faces {
  positions: number[] = [];
  normals: number[] = [];
  colours: number[] = [];
  uvs: number[] = [];

  /** Corners anticlockwise seen from outside. */
  face(house: House, corners: P[], colour: string) {
    const c = new THREE.Color(colour);
    const [a, b, d] = [corners[0], corners[1], corners[corners.length - 1]].map((p) => new THREE.Vector3(...p));
    const across = b.clone().sub(a).normalize();
    const normal = across.clone().cross(d.clone().sub(a)).normalize();
    const up = normal.clone().cross(across);
    const cos = Math.cos(house.turn);
    const sin = Math.sin(house.turn);
    const n: P = [normal.x * cos + normal.z * sin, normal.y, normal.z * cos - normal.x * sin];
    for (let i = 1; i < corners.length - 1; i++) {
      for (const [x, y, z] of [corners[0], corners[i], corners[i + 1]]) {
        this.positions.push(house.x + x * cos + z * sin, y, house.z + z * cos - x * sin);
        this.normals.push(...n);
        this.colours.push(c.r, c.g, c.b);
        const offset = new THREE.Vector3(x, y, z).sub(a);
        this.uvs.push(offset.dot(across), offset.dot(up));
      }
    }
  }

  /** Upright box centred on x/z, standing on y. */
  box(house: House, x: number, y: number, z: number, w: number, h: number, d: number, colour: string) {
    const [x0, x1, y0, y1, z0, z1] = [x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2];
    this.face(house, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], colour);
    this.face(house, [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], colour);
    this.face(house, [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], colour);
    this.face(house, [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], colour);
    this.face(house, [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], colour);
  }

  geometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.normals, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.colours, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uvs, 2));
    return g;
  }
}

export function buildHouseGeometry(houses: readonly House[]): Record<HousePart, THREE.BufferGeometry> {
  const parts: Record<HousePart, Faces> = { plain: new Faces(), tile: new Faces(), tin: new Faces(), glass: new Faces() };
  houses.forEach((house, i) => buildHouse(parts, house, DOORS[i % DOORS.length]));
  return { plain: parts.plain.geometry(), tile: parts.tile.geometry(), tin: parts.tin.geometry(), glass: parts.glass.geometry() };
}

function buildHouse(parts: Record<HousePart, Faces>, house: House, doorColour: string) {
  const { width: w, depth: d, wallHeight: h, rise, roof, wallColour } = house;
  const { plain, glass } = parts;
  const covering = parts[house.roofing];
  const face = (corners: P[], colour = wallColour) => plain.face(house, corners, colour);
  const box = (x: number, y: number, z: number, bw: number, bh: number, bd: number, colour: string) => plain.box(house, x, y, z, bw, bh, bd, colour);

  /** One roof plane with a visible thickness; corners anticlockwise from above, eaves first. */
  const plane = (corners: P[]) => {
    covering.face(house, corners, house.roofColour);
    const under = corners.map(([x, y, z]): P => [x, y - ROOF_THICKNESS, z]);
    face([...under].reverse(), TRIM);
    corners.forEach((a, i) => {
      const j = (i + 1) % corners.length;
      face([under[i], under[j], corners[j], a], TRIM);
    });
  };

  /** Window on a wall: `side` is the wall's outward direction, `at` the position along it. */
  const window = (side: 'front' | 'back' | 'left' | 'right', at: number, y: number, ww: number, wh: number, wall: number) => {
    const along = side === 'front' || side === 'back';
    const s = side === 'front' || side === 'right' ? 1 : -1;
    const [x, z] = along ? [at, s * wall] : [s * wall, at];
    const thick = 0.12;
    box(x, y - 0.1, z, along ? ww + 0.24 : thick, wh + 0.2, along ? thick : ww + 0.24, TRIM);
    const o = wall + thick / 2 + 0.01;
    const pane = (from: number, to: number) => {
      const c: P[] = along
        ? [[at + s * from, y, s * o], [at + s * to, y, s * o], [at + s * to, y + wh, s * o], [at + s * from, y + wh, s * o]]
        : [[s * o, y, at - s * from], [s * o, y, at - s * to], [s * o, y + wh, at - s * to], [s * o, y + wh, at - s * from]];
      glass.face(house, c, '#ffffff');
    };
    pane(-ww / 2, -0.04);
    pane(0.04, ww / 2);
  };

  // Walls
  box(0, 0, 0, w, h, d, wallColour);
  box(0, 0, 0, w + 0.1, 0.35, d + 0.1, CONCRETE);

  // Roof
  const X = w / 2 + EAVES;
  const Z = d / 2 + EAVES;
  const top = h + rise;
  const drop = (rise / (d / 2)) * EAVES; // eaves carry the slope on past the wall
  const lift = 0.06; // roof planes sit just above the wall tops
  switch (roof) {
    case 'cross':
    case 'gable': {
      const eave = h - drop + lift;
      plane([[-X, eave, Z], [X, eave, Z], [X, top + lift, 0], [-X, top + lift, 0]]);
      plane([[X, eave, -Z], [-X, eave, -Z], [-X, top + lift, 0], [X, top + lift, 0]]);
      face([[w / 2, h, d / 2], [w / 2, h, -d / 2], [w / 2, top, 0]]);
      face([[-w / 2, h, -d / 2], [-w / 2, h, d / 2], [-w / 2, top, 0]]);
      if (roof === 'cross') {
        // Front wing, its gable facing the road and its ridge running back into the main roof
        const cx = -w / 4;
        const half = w / 4;
        const front = d / 2 + WING_REACH;
        const wingRise = rise * 0.88;
        const wx = half + EAVES * 0.8;
        const wingEave = h - (wingRise / half) * EAVES * 0.8 + lift;
        const wingTop = h + wingRise + lift;
        box(cx, 0, d / 2 + WING_REACH / 2, half * 2, h, WING_REACH, wallColour);
        face([[cx - half, h, front], [cx + half, h, front], [cx, h + wingRise, front]]);
        const f = front + EAVES;
        plane([[cx + wx, wingEave, f], [cx + wx, wingEave, 0.5], [cx, wingTop, 0.5], [cx, wingTop, f]]);
        plane([[cx - wx, wingEave, 0.5], [cx - wx, wingEave, f], [cx, wingTop, f], [cx, wingTop, 0.5]]);
      }
      break;
    }
    case 'hip': {
      const eave = h - drop + lift;
      const ridge = Math.max(0, w / 2 - d / 2);
      plane([[-X, eave, Z], [X, eave, Z], [ridge, top + lift, 0], [-ridge, top + lift, 0]]);
      plane([[X, eave, -Z], [-X, eave, -Z], [-ridge, top + lift, 0], [ridge, top + lift, 0]]);
      plane([[X, eave, Z], [X, eave, -Z], [ridge, top + lift, 0]]);
      plane([[-X, eave, -Z], [-X, eave, Z], [-ridge, top + lift, 0]]);
      break;
    }
    case 'gambrel': {
      // Barn roof: steep below the knee, shallow above it
      const kneeZ = d * 0.33;
      const kneeY = h + rise * 0.68;
      const foot = 0.3;
      const eave = h - ((kneeY - h) / (d / 2 - kneeZ)) * foot * 0.5 + lift;
      for (const s of [1, -1]) {
        plane([[-s * X, eave, s * (d / 2 + foot)], [s * X, eave, s * (d / 2 + foot)], [s * X, kneeY + lift, s * kneeZ], [-s * X, kneeY + lift, s * kneeZ]]);
        plane([[-s * X, kneeY + lift, s * kneeZ], [s * X, kneeY + lift, s * kneeZ], [s * X, top + lift, 0], [-s * X, top + lift, 0]]);
        face([[(s * w) / 2, h, (s * d) / 2], [(s * w) / 2, h, (-s * d) / 2], [(s * w) / 2, kneeY, -s * kneeZ], [(s * w) / 2, top, 0], [(s * w) / 2, kneeY, s * kneeZ]]);
        window(s > 0 ? 'right' : 'left', 0, h + 0.4, 1.3, 1.2, w / 2);
      }
      break;
    }
    case 'shed': {
      // Lean-to: one plane, high at the front
      const slope = rise / d;
      plane([[X, h - slope * EAVES + lift, -Z], [-X, h - slope * EAVES + lift, -Z], [-X, top + slope * EAVES + lift, Z], [X, top + slope * EAVES + lift, Z]]);
      face([[-w / 2, h, d / 2], [w / 2, h, d / 2], [w / 2, top, d / 2], [-w / 2, top, d / 2]]);
      face([[w / 2, h, d / 2], [w / 2, h, -d / 2], [w / 2, top, d / 2]]);
      face([[-w / 2, h, -d / 2], [-w / 2, h, d / 2], [-w / 2, top, d / 2]]);
      for (const at of [-w / 3, 0, w / 3]) window('front', at, h + 0.45, 2, 0.75, d / 2);
      break;
    }
    case 'flat': {
      // The common concrete house: parapet, stair room and water tank
      const { parapet } = FLAT_ROOF;
      box(0, h, 0, w + 0.5, 0.18, d + 0.5, TRIM);
      box(0, h + 0.18, 0, w - 0.3, 0.02, d - 0.3, house.roofColour);
      for (const s of [1, -1]) {
        box(0, h + 0.18, (s * (d - 0.15)) / 2, w, parapet, 0.15, wallColour);
        box((s * (w - 0.15)) / 2, h + 0.18, 0, 0.15, parapet, d - 0.3, wallColour);
      }
      if (house.storeys === 1) box(-w / 4, h + 0.18, -d / 5, 2.6, 2.2, 2.8, wallColour);
      else box(-w / 4, h + 0.18, -d / 5, 2.6, 0.9, 2.8, CONCRETE);
      box(w / 4, h + 0.18, -d / 5, 1.2, 1.05, 1.2, '#2c3033');
      break;
    }
  }

  // Doors and windows
  const doorWall = d / 2;
  const doorX = roof === 'cross' ? w / 4 : 0;
  box(doorX, 0, doorWall, 1.3, 2.3, 0.14, TRIM);
  box(doorX, 0.02, doorWall + 0.03, 1.02, 2.12, 0.16, doorColour);
  for (let storey = 0; storey < house.storeys; storey++) {
    const y = Math.min(1 + storey * 2.6, h - 1.75); // frames stay under the eaves
    const sides = roof === 'cross' ? [] : [-w * 0.31, w * 0.31];
    for (const at of sides) window('front', at, y, 1.7, 1.35, d / 2);
    if (storey > 0) window('front', 0, y, 1.3, 1.35, d / 2);
    for (const at of [-w * 0.3, w * 0.3]) window('back', at, y, 1.5, 1.35, d / 2);
    for (const side of ['left', 'right'] as const) window(side, storey ? 0 : -d * 0.1, y, 1.5, 1.35, w / 2);
  }
  if (roof === 'cross') window('front', -w / 4, 1, 2.4, 1.45, d / 2 + WING_REACH);

  if (house.porch) {
    // Flat canopy on two posts, no further out than the eaves
    box(doorX, 2.45, d / 2 + EAVES / 2, 2.6, 0.12, EAVES, TRIM);
    for (const s of [-1.15, 1.15]) box(doorX + s, 0, d / 2 + EAVES - 0.1, 0.12, 2.45, 0.12, TRIM);
  }
  if (house.chimney) {
    const base = h + rise * 0.3;
    box(w * 0.3, base, -d * 0.16, 0.8, Math.min(top + 0.4, HOUSE_LIMIT) - base, 0.7, '#8a4b3a');
  }

  // Front path to the road
  const start = d / 2;
  const end = start + house.pathLength + (roof === 'cross' ? WING_REACH : 0);
  face([[doorX - 0.7, 0.02, end], [doorX + 0.7, 0.02, end], [doorX + 0.7, 0.02, start], [doorX - 0.7, 0.02, start]], CONCRETE);
}
