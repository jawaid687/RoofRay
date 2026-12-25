/**
 * Camera framing and fly-to maths for inspecting a rooftop layout (visual only).
 * Pure geometry: it reads building and panel positions and never changes simulation results.
 */

import { SIMULATION_ASSUMPTIONS } from '../config/assumptions';
import { getRoofTop, roofHeightAt } from '../simulation/roofShape';
import { Building, PlacedPanel } from '../types';

export type Vec3 = [number, number, number];

export interface CameraView {
  position: Vec3;
  target: Vec3;
}

export interface RoofFocusInput {
  building: Building;
  /** All buildings in the scene, used to find a view that neighbours do not block. */
  buildings: readonly Building[];
  panels: readonly PlacedPanel[];
  /** Current view, so the move keeps the user's compass direction where it can. */
  current: CameraView;
  /** Vertical field of view in degrees. */
  fovDeg: number;
  /** Viewport width / height. */
  aspect: number;
}

interface Box {
  min: Vec3;
  max: Vec3;
}

/** Share of the half-frustum the roof may fill; the rest is surrounding context. */
export const ROOF_FILL = 0.62;
export const MIN_FOCUS_DISTANCE = 24;
export const MAX_FOCUS_DISTANCE = 150;
export const MIN_FOCUS_ELEVATION_DEG = 48;
export const MAX_FOCUS_ELEVATION_DEG = 60;
const RAISED_ELEVATIONS_DEG = [60, 72];
const AZIMUTH_STEP_DEG = 15;
/** Panels are drawn about this far above the roof slab. */
const PANEL_HEIGHT_ABOVE_ROOF = 0.3;
const DEG = Math.PI / 180;

const parapetHeightOf = (b: Building) => b.parapetHeight ?? SIMULATION_ASSUMPTIONS.parapetHeightM;
const parapetThicknessOf = (b: Building) => b.parapetThickness ?? SIMULATION_ASSUMPTIONS.parapetThicknessM;

/** The whole roof, including parapet and rooftop plant: everything that must stay in frame. */
export function getRoofBounds(building: Building): Box {
  const [x, y, z] = building.position;
  const roofY = y + building.height;
  const top = Math.max(1, getRoofTop(building) - building.height, parapetHeightOf(building), ...building.roofObstacles.map((o) => o.height));
  return {
    min: [x - building.width / 2, roofY, z - building.length / 2],
    max: [x + building.width / 2, roofY + top, z + building.length / 2],
  };
}

function getPanelSamples(building: Building, panels: readonly PlacedPanel[]): Vec3[] {
  const [x, y, z] = building.position;
  return panels.flatMap((p) => {
    const cx = x + p.localX;
    const cz = z + p.localZ;
    const sy = y + roofHeightAt(building, p.localX, p.localZ) + PANEL_HEIGHT_ABOVE_ROOF;
    const hw = p.width * 0.45;
    const hl = p.length * 0.45;
    return [
      [cx, sy, cz],
      [cx - hw, sy, cz - hl],
      [cx + hw, sy, cz - hl],
      [cx - hw, sy, cz + hl],
      [cx + hw, sy, cz + hl],
    ] as Vec3[];
  });
}

/** A grid of points over the open roof surface, so the roof itself stays in view, not only the panels. */
function getRoofSamples(building: Building): Vec3[] {
  const [x, y, z] = building.position;
  const inset = parapetThicknessOf(building) + 0.2;
  const points: Vec3[] = [];
  for (let i = 0; i <= 4; i++) {
    for (let j = 0; j <= 4; j++) {
      const relX = (i / 4 - 0.5) * (building.width - 2 * inset);
      const relZ = (j / 4 - 0.5) * (building.length - 2 * inset);
      const underPlant = building.roofObstacles.some(
        (o) => Math.abs(relX - o.relX) <= o.width / 2 && Math.abs(relZ - o.relZ) <= o.length / 2
      );
      if (!underPlant) points.push([x + relX, y + roofHeightAt(building, relX, relZ) + PANEL_HEIGHT_ABOVE_ROOF, z + relZ]);
    }
  }
  return points;
}

/** Solid boxes that can hide a panel: neighbouring buildings, rooftop plant and parapets. */
function getOccluders(target: Building, buildings: readonly Building[]): Box[] {
  const boxes: Box[] = [];
  const add = (cx: number, y0: number, cz: number, w: number, h: number, l: number) => {
    if (h > 0) boxes.push({ min: [cx - w / 2, y0, cz - l / 2], max: [cx + w / 2, y0 + h, cz + l / 2] });
  };
  for (const b of buildings) {
    const [x, y, z] = b.position;
    const roofY = y + b.height;
    if (b.id !== target.id) add(x, y, z, b.width, getRoofTop(b), b.length);
    for (const o of b.roofObstacles) add(x + o.relX, roofY, z + o.relZ, o.width, o.height, o.length);
    const ph = parapetHeightOf(b);
    const pt = parapetThicknessOf(b);
    add(x, roofY, z - b.length / 2 + pt / 2, b.width, ph, pt);
    add(x, roofY, z + b.length / 2 - pt / 2, b.width, ph, pt);
    add(x - b.width / 2 + pt / 2, roofY, z, pt, ph, b.length);
    add(x + b.width / 2 - pt / 2, roofY, z, pt, ph, b.length);
  }
  return boxes;
}

/** Does the straight segment from `a` to `b` pass through the box? (slab test) */
function segmentHitsBox(a: Vec3, b: Vec3, box: Box): boolean {
  let tMin = 0;
  let tMax = 1;
  for (let i = 0; i < 3; i++) {
    const d = b[i] - a[i];
    if (Math.abs(d) < 1e-9) {
      if (a[i] < box.min[i] || a[i] > box.max[i]) return false;
      continue;
    }
    const t1 = (box.min[i] - a[i]) / d;
    const t2 = (box.max[i] - a[i]) / d;
    tMin = Math.max(tMin, Math.min(t1, t2));
    tMax = Math.min(tMax, Math.max(t1, t2));
    if (tMin > tMax) return false;
  }
  return true;
}

const countHidden = (eye: Vec3, samples: readonly Vec3[], boxes: readonly Box[]) =>
  samples.filter((s) => boxes.some((box) => segmentHitsBox(eye, s, box))).length;

export function countHiddenPanelPoints(input: Pick<RoofFocusInput, 'building' | 'buildings' | 'panels'>, eye: Vec3): number {
  return countHidden(eye, getPanelSamples(input.building, input.panels), getOccluders(input.building, input.buildings));
}

export function countHiddenRoofPoints(input: Pick<RoofFocusInput, 'building' | 'buildings'>, eye: Vec3): number {
  return countHidden(eye, getRoofSamples(input.building), getOccluders(input.building, input.buildings));
}

/** Turn the startup or selection view for Apex just far enough to see past its neighbours. */
export function getApexCameraPosition(building: Building, buildings: readonly Building[], preferred: CameraView): Vec3 {
  if (building.id !== 'bldg-3') return preferred.position; // Apex Lofts

  const boxes = getOccluders(building, buildings.filter((other) => other.id !== building.id));
  const samples = getRoofSamples(building);
  const { min, max } = getRoofBounds(building);
  for (const x of [min[0], max[0]]) {
    for (const z of [min[2], max[2]]) samples.push([x, min[1], z]);
  }
  if (countHidden(preferred.position, samples, boxes) === 0) return preferred.position;

  const [x, y, z] = preferred.position;
  const [targetX, , targetZ] = preferred.target;
  const dx = x - targetX;
  const dz = z - targetZ;
  // Preserve the target, height and distance. Try the smallest turns in either direction first.
  for (let turn = AZIMUTH_STEP_DEG; turn <= 180; turn += AZIMUTH_STEP_DEG) {
    for (const direction of [-1, 1]) {
      const angle = direction * turn * DEG;
      const sin = Math.sin(angle);
      const cos = Math.cos(angle);
      const eye: Vec3 = [targetX + dx * cos + dz * sin, y, targetZ + dz * cos - dx * sin];
      if (countHidden(eye, samples, boxes) === 0) return eye;
    }
  }
  return preferred.position;
}

/** Closest camera position along (azimuth, elevation) at which every roof corner fits the frame. */
function fitView(bounds: Box, azimuth: number, elevation: number, fovDeg: number, aspect: number): CameraView {
  const target: Vec3 = [0, 1, 2].map((i) => (bounds.min[i] + bounds.max[i]) / 2) as Vec3;
  // Unit vectors: from target to camera, camera right, camera up.
  const back: Vec3 = [Math.cos(elevation) * Math.sin(azimuth), Math.sin(elevation), Math.cos(elevation) * Math.cos(azimuth)];
  const right: Vec3 = [Math.cos(azimuth), 0, -Math.sin(azimuth)];
  const up: Vec3 = [-Math.sin(elevation) * Math.sin(azimuth), Math.cos(elevation), -Math.sin(elevation) * Math.cos(azimuth)];
  const tanV = Math.tan((fovDeg * DEG) / 2) * ROOF_FILL;
  const tanH = tanV * Math.max(aspect, 0.1);
  const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

  let distance = MIN_FOCUS_DISTANCE;
  for (const x of [bounds.min[0], bounds.max[0]]) {
    for (const y of [bounds.min[1], bounds.max[1]]) {
      for (const z of [bounds.min[2], bounds.max[2]]) {
        const p: Vec3 = [x - target[0], y - target[1], z - target[2]];
        const towardCamera = dot(p, back);
        distance = Math.max(distance, towardCamera + Math.abs(dot(p, right)) / tanH, towardCamera + Math.abs(dot(p, up)) / tanV);
      }
    }
  }
  distance = Math.min(distance, MAX_FOCUS_DISTANCE);
  return { target, position: [0, 1, 2].map((i) => target[i] + back[i] * distance) as Vec3 };
}

/**
 * The view used to inspect a generated layout: the whole roof framed, turned as little as possible
 * from the current compass direction, raised or rotated only when something would hide a panel.
 * Null when there is nothing to show.
 */
export function computeRoofFocus(input: RoofFocusInput): CameraView | null {
  const { building, panels, current, fovDeg, aspect } = input;
  if (panels.length === 0 || !(building.width > 0) || !(building.length > 0)) return null;

  const dx = current.position[0] - current.target[0];
  const dy = current.position[1] - current.target[1];
  const dz = current.position[2] - current.target[2];
  const horizontal = Math.hypot(dx, dz);
  const azimuth = horizontal > 1e-3 ? Math.atan2(dx, dz) : Math.atan2(-54, 57);
  const elevationDeg = Math.min(MAX_FOCUS_ELEVATION_DEG, Math.max(MIN_FOCUS_ELEVATION_DEG, Math.atan2(dy, horizontal) / DEG));

  const bounds = getRoofBounds(building);
  const boxes = getOccluders(building, input.buildings);
  const panelSamples = getPanelSamples(building, panels);
  const roofSamples = getRoofSamples(building);

  let best: { view: CameraView; cost: number } | null = null;
  for (const elevation of [elevationDeg, ...RAISED_ELEVATIONS_DEG.filter((e) => e > elevationDeg)]) {
    for (let step = 0; step <= 180 / AZIMUTH_STEP_DEG; step++) {
      for (const side of step === 0 || step * AZIMUTH_STEP_DEG === 180 ? [1] : [1, -1]) {
        const turn = side * step * AZIMUTH_STEP_DEG;
        const view = fitView(bounds, azimuth + turn * DEG, elevation * DEG, fovDeg, aspect);
        // Hidden panels matter most, then hidden roof; then the least movement (raising counts
        // a little more than turning).
        const cost =
          countHidden(view.position, panelSamples, boxes) * 100000 +
          countHidden(view.position, roofSamples, boxes) * 200 +
          Math.abs(turn) +
          (elevation - elevationDeg) * 1.5;
        if (!best || cost < best.cost) best = { view, cost };
      }
    }
  }
  return best ? best.view : null;
}

// ----------------------------------------------------------------------------------------------
// Fly-to
// ----------------------------------------------------------------------------------------------

export const CAMERA_FLIGHT_SECONDS = 1.2;

/** 0..1 progress of a fly-to. With reduced motion the camera goes straight to the end. */
export const getFlightProgress = (elapsedSeconds: number, reducedMotion: boolean) =>
  reducedMotion ? 1 : Math.min(1, elapsedSeconds / CAMERA_FLIGHT_SECONDS);

export const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/**
 * View at progress `t` (0..1) between two views. The camera orbits and dollies around a moving
 * target (shortest way round) instead of cutting a straight line through buildings.
 */
export function interpolateView(from: CameraView, to: CameraView, t: number): CameraView {
  if (t >= 1) return to;
  const k = easeInOutCubic(Math.max(0, t));
  const mix = (a: number, b: number) => a + (b - a) * k;
  const spherical = (v: CameraView) => {
    const x = v.position[0] - v.target[0];
    const y = v.position[1] - v.target[1];
    const z = v.position[2] - v.target[2];
    const radius = Math.hypot(x, y, z);
    return { radius, theta: Math.atan2(x, z), phi: radius > 0 ? Math.acos(y / radius) : 0 };
  };
  const a = spherical(from);
  const b = spherical(to);
  const turn = Math.atan2(Math.sin(b.theta - a.theta), Math.cos(b.theta - a.theta));
  const radius = mix(a.radius, b.radius);
  const theta = a.theta + turn * k;
  const phi = mix(a.phi, b.phi);
  const target = [mix(from.target[0], to.target[0]), mix(from.target[1], to.target[1]), mix(from.target[2], to.target[2])] as Vec3;
  return {
    target,
    position: [
      target[0] + radius * Math.sin(phi) * Math.sin(theta),
      target[1] + radius * Math.cos(phi),
      target[2] + radius * Math.sin(phi) * Math.cos(theta),
    ],
  };
}
