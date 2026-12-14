/**
 * Per-cell sky-view factor for isotropic diffuse light (E4).
 * Pure TypeScript: no React / Three.js imports.
 *
 * SVF(c) = Σ_unblocked w_k / Σ w_k over a fixed ray set, w_k = cosθ_k × ΔΩ_k: the cosine of the
 * angle between ray k and the panel normal times the solid angle the ray stands for. Σ w_k
 * approximates ∫ cosθ dΩ over the sky the panel faces, which is what the isotropic
 * transposition factor (1 + cosβ)/2 integrates. Rays behind the panel plane (w ≤ 0) and below
 * the horizon (ground, not sky) are not in the set. An unobstructed cell therefore has SVF
 * exactly 1, and the isotropic diffuse it receives is D_h × (1 + cosβ)/2 × SVF.
 *
 * Ray set (deterministic, time-independent): 24 elevation bands of equal angle (3.75°) × 16
 * azimuth sectors (22.5°), one ray through each cell centre, ΔΩ ∝ cos(elevation); odd bands are
 * rotated by half a sector to avoid aligned gaps. At most 384 rays; rays behind the panel plane are
 * dropped (369 remain at a 10° tilt facing the equator). Resolution: against the analytic uniform-horizon cases
 * (horizon 3–60°, tilt 0°, 10° and 30°) the error is at most 0.017 SVF (tests/yieldAccuracyAudit);
 * the azimuth resolution of real, non-uniform horizons is one 22.5° sector. Each ray starts at the cell origin (already
 * lifted 0.08 m by the caller) and is tested against the same occluder boxes as the sun rays
 * (neighbouring buildings, rooftop obstacles, the building's own parapet walls) with the same
 * slab test and limits (0.05–500 m).
 *
 * Approximations: the sky is isotropic (no circumsolar or horizon brightening, no Hay–Davies),
 * occluders are boxes, and a ray at a cell centre stands for its whole solid-angle cell.
 */

import { intersectRayBox, OccluderBox } from './shadowRaycaster';
import { getPanelSurfaceNormal } from './clearSky';

export const SKY_VIEW_ELEVATION_BANDS = 24;
export const SKY_VIEW_AZIMUTH_SECTORS = 16;

export interface SkyViewRaySet {
  /** Unit direction vectors, flattened [x, y, z, ...] (Three.js axes: East +X, Up +Y, North −Z). */
  directions: Float64Array;
  /** Weight of each ray, cosθ × ΔΩ (all > 0). */
  weights: Float64Array;
  /** Σ weights. */
  totalWeight: number;
  count: number;
}

/** The fixed ray set for a panel plane (see header). */
export function buildSkyViewRaySet(panelTiltDeg: number, panelAzimuthDeg: number): SkyViewRaySet {
  const [nx, ny, nz] = getPanelSurfaceNormal(panelTiltDeg, panelAzimuthDeg);
  const dirs: number[] = [];
  const weights: number[] = [];
  for (let k = 0; k < SKY_VIEW_ELEVATION_BANDS; k++) {
    const el = ((k + 0.5) / SKY_VIEW_ELEVATION_BANDS) * (Math.PI / 2);
    const sinEl = Math.sin(el);
    const cosEl = Math.cos(el);
    const offset = k % 2 === 1 ? 0.5 : 0;
    for (let j = 0; j < SKY_VIEW_AZIMUTH_SECTORS; j++) {
      const az = ((j + 0.5 + offset) / SKY_VIEW_AZIMUTH_SECTORS) * 2 * Math.PI;
      const dx = Math.sin(az) * cosEl;
      const dy = sinEl;
      const dz = -Math.cos(az) * cosEl;
      const cosTheta = dx * nx + dy * ny + dz * nz;
      if (cosTheta <= 0) continue; // behind the panel plane
      dirs.push(dx, dy, dz);
      weights.push(cosTheta * cosEl); // solid angle of the cell ∝ cos(elevation)
    }
  }
  const weightArr = Float64Array.from(weights);
  let total = 0;
  for (let i = 0; i < weightArr.length; i++) total += weightArr[i];
  return { directions: Float64Array.from(dirs), weights: weightArr, totalWeight: total, count: weightArr.length };
}

/**
 * Sky-view factor of one point for a horizon given as a function of azimuth (radians from north,
 * clockwise): rays below the horizon elevation are blocked. Same ray set and weights as the raycast;
 * used to test the estimator against analytic uniform-horizon cases.
 */
export function skyViewFactorForHorizon(raySet: SkyViewRaySet, horizonElevationRad: (azimuthRad: number) => number): number {
  if (raySet.totalWeight <= 0) return 1;
  let open = 0;
  for (let r = 0; r < raySet.count; r++) {
    const dx = raySet.directions[r * 3], dy = raySet.directions[r * 3 + 1], dz = raySet.directions[r * 3 + 2];
    const el = Math.asin(Math.max(-1, Math.min(1, dy)));
    let az = Math.atan2(dx, -dz);
    if (az < 0) az += 2 * Math.PI;
    if (el >= horizonElevationRad(az)) open += raySet.weights[r];
  }
  return open / raySet.totalWeight;
}

/**
 * Sky-view factor of every cell. `origins` is flattened [x, y, z, ...] (already lifted), `skip`
 * marks obstacle cells (SVF 0, never used), `boxes` the occluders flattened as
 * [minX, minY, minZ, maxX, maxY, maxZ, ...].
 */
export function computeSkyViewFactors(
  origins: ArrayLike<number>,
  skip: ArrayLike<number>,
  boxes: ArrayLike<number>,
  raySet: SkyViewRaySet
): Float64Array {
  const numCells = skip.length;
  const numBoxes = Math.floor(boxes.length / 6);
  const out = new Float64Array(numCells);
  const inv = new Float64Array(raySet.count * 3);
  for (let r = 0; r < raySet.count; r++) {
    for (let a = 0; a < 3; a++) {
      const d = raySet.directions[r * 3 + a];
      inv[r * 3 + a] = Math.abs(d) > 1e-9 ? 1 / d : 1e9;
    }
  }
  // One reused box object, refilled from the flat buffer (no inner-loop allocation).
  const box: { -readonly [K in keyof OccluderBox]: OccluderBox[K] } = { id: '', name: '', minX: 0, minY: 0, minZ: 0, maxX: 0, maxY: 0, maxZ: 0 };
  for (let i = 0; i < numCells; i++) {
    if (skip[i] === 1) continue;
    if (numBoxes === 0 || raySet.totalWeight <= 0) {
      out[i] = 1;
      continue;
    }
    const ox = origins[i * 3], oy = origins[i * 3 + 1], oz = origins[i * 3 + 2];
    let blockedWeight = 0;
    for (let r = 0; r < raySet.count; r++) {
      const ix = inv[r * 3], iy = inv[r * 3 + 1], iz = inv[r * 3 + 2];
      for (let o = 0; o < numBoxes; o++) {
        const b = o * 6;
        box.minX = boxes[b]; box.minY = boxes[b + 1]; box.minZ = boxes[b + 2];
        box.maxX = boxes[b + 3]; box.maxY = boxes[b + 4]; box.maxZ = boxes[b + 5];
        if (intersectRayBox(ox, oy, oz, ix, iy, iz, box, 0.05, 500)) {
          blockedWeight += raySet.weights[r];
          break;
        }
      }
    }
    // Unblocked share; exactly 1 when nothing is hit.
    out[i] = blockedWeight === 0 ? 1 : Math.max(0, Math.min(1, (raySet.totalWeight - blockedWeight) / raySet.totalWeight));
  }
  return out;
}
