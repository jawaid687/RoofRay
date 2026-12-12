/**
 * Canonical panel orientation (single source of truth for the yield model AND the 3D view).
 *
 * Conventions (shared with sunPosition.getSunVector and clearSky.getPanelSurfaceNormal):
 *   Scene axes: North = -Z, East = +X, Up = +Y.
 *   Azimuth: compass bearing clockwise from true North (0° = N, 90° = E, 180° = S, 270° = W).
 *   Panel azimuth = the compass direction the panel surface FACES (direction of its normal's
 *   horizontal component). Tilt = angle between the panel surface and the horizontal.
 *
 * Hemisphere policy (fixed-tilt, equator-facing arrays):
 *   latitude > 0  (Northern Hemisphere): face South, azimuth 180°.
 *   latitude < 0  (Southern Hemisphere): face North, azimuth 0°.
 *   latitude = 0  (on the Equator): face South, azimuth 180°. At the equator the sun spends
 *     about half the year on each side, so neither direction is preferred physically; the
 *     shallow installed tilt is kept for drainage/self-cleaning and the tie is broken toward
 *     South so the choice is deterministic and continuous with the Northern Hemisphere rule.
 */

import { getPanelSurfaceNormal } from './clearSky';

export type Vec3 = [number, number, number];
/** Quaternion as [x, y, z, w] (Three.js order). */
export type Quat = [number, number, number, number];

/** Compass azimuth (deg) an installed, equator-facing panel faces at the given latitude. */
export function getEquatorFacingAzimuthDeg(latitude: number): number {
  if (!Number.isFinite(latitude)) {
    throw new Error(`Invalid latitude: ${latitude}`);
  }
  // `>= 0` also maps -0 to the Equator rule.
  return latitude >= 0 ? 180 : 0;
}

/** Rotates a scene vector clockwise about +Y by northOffsetDeg (same transform as getSunVector). */
function applyNorthOffset(v: Vec3, northOffsetDeg: number): Vec3 {
  if (!northOffsetDeg) return v;
  const r = (northOffsetDeg * Math.PI) / 180;
  const c = Math.cos(r);
  const s = Math.sin(r);
  return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c];
}

/** Unit normal of a panel surface in scene coordinates. */
export function getPanelSceneNormal(tiltDeg: number, azimuthDeg: number, northOffsetDeg: number = 0): Vec3 {
  return applyNorthOffset(getPanelSurfaceNormal(tiltDeg, azimuthDeg), northOffsetDeg);
}

/**
 * Rotation for a 3D panel object modelled flat in the XZ plane with its face along +Y:
 * the shortest rotation taking +Y onto the panel normal. The tilt axis is horizontal, so the
 * panel's footprint edges stay aligned with the roof axes for equator-facing (N/S) azimuths.
 */
export function getPanelSceneQuaternion(tiltDeg: number, azimuthDeg: number, northOffsetDeg: number = 0): Quat {
  const [nx, ny, nz] = getPanelSceneNormal(tiltDeg, azimuthDeg, northOffsetDeg);
  // axis = Y × n = (nz, 0, -nx); angle = acos(ny)
  const axisLen = Math.hypot(nz, nx);
  if (axisLen < 1e-12) return [0, 0, 0, 1];
  const angle = Math.acos(Math.max(-1, Math.min(1, ny)));
  const s = Math.sin(angle / 2);
  return [(nz / axisLen) * s, 0, (-nx / axisLen) * s, Math.cos(angle / 2)];
}

/** Rotates a vector by a quaternion [x, y, z, w]. */
export function rotateByQuaternion(v: Vec3, q: Quat): Vec3 {
  const [x, y, z, w] = q;
  // t = 2 * (q.xyz × v); v' = v + w t + q.xyz × t
  const tx = 2 * (y * v[2] - z * v[1]);
  const ty = 2 * (z * v[0] - x * v[2]);
  const tz = 2 * (x * v[1] - y * v[0]);
  return [
    v[0] + w * tx + (y * tz - z * ty),
    v[1] + w * ty + (z * tx - x * tz),
    v[2] + w * tz + (x * ty - y * tx),
  ];
}

/**
 * Sign of the scene Z direction the panel faces: +1 when it faces +Z (South with no north
 * offset), -1 when it faces -Z. Used to put the taller racking legs under the raised edge.
 */
export function getPanelFacingZSign(tiltDeg: number, azimuthDeg: number, northOffsetDeg: number = 0): 1 | -1 {
  return getPanelSceneNormal(tiltDeg, azimuthDeg, northOffsetDeg)[2] >= 0 ? 1 : -1;
}
