/**
 * D5 regression suite: hemisphere-aware panel orientation.
 *
 * The yield model (annual analysis POA) and the 3D view must use the SAME panel orientation:
 * equator-facing (South in the Northern Hemisphere, North in the Southern Hemisphere), with
 * the documented Equator policy. Expected values are derived from the sun-position and
 * clear-sky irradiance models, not hard-coded.
 */

import * as fs from 'fs';
import * as path from 'path';
import * as THREE from 'three';
import { INITIAL_BUILDINGS } from '../src/data/buildings';
import { SIMULATION_ASSUMPTIONS } from '../src/config/assumptions';
import { generateRoofGrid } from '../src/simulation/roofGrid';
import { calculateNOAASunPosition, getSunVector } from '../src/simulation/sunPosition';
import { calculateClearSkyIrradiance, getDayOfYear, getPanelSurfaceNormal } from '../src/simulation/clearSky';
import { runAnnualAnalysisSync, convertAnnualOutputToSolarAnalysisResult, clearAnnualAnalysisCache } from '../src/simulation/annualAnalysis';
import {
  getEquatorFacingAzimuthDeg,
  getPanelSceneNormal,
  getPanelSceneQuaternion,
  getPanelFacingZSign,
  rotateByQuaternion,
  Vec3,
} from '../src/simulation/panelOrientation';
import { createPanelYieldContext, estimatePanelYield } from '../src/calculations/yieldModel';
import { placeSolarPanels } from '../src/optimization/panelPlacement';
import { runOptimization } from '../src/optimization/optimizationEngine';
import { getPanelBounds } from '../src/optimization/manualPlacement';
import { useSolarStore, __setAnalysisWorkerForTests } from '../src/store/useSolarStore';
import { OptimizationMode, PlacedPanel } from '../src/types';

export async function runPanelOrientationTests() {
  console.log('🧭 Starting D5 Hemisphere-Aware Panel Orientation Test Suite...\n');

  let passed = 0;
  let failed = 0;
  function assert(condition: boolean, testName: string, detail?: string) {
    if (condition) {
      console.log(`  ✅ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${testName} ${detail ? `(${detail})` : ''}`);
      failed++;
    }
  }

  const TILT = SIMULATION_ASSUMPTIONS.installedPanelTiltDeg;
  const EPS = 1e-12; // floating-point round-off only
  const near = (a: Vec3, b: Vec3, eps = EPS) => a.every((v, i) => Math.abs(v - b[i]) <= eps);
  const fmt = (v: readonly number[]) => `[${v.map((x) => x.toFixed(4)).join(', ')}]`;

  /** Normal of a 3D object rotated by the shared quaternion, computed by Three.js itself. */
  function threeNormal(tilt: number, az: number, northOffset = 0): Vec3 {
    const [x, y, z, w] = getPanelSceneQuaternion(tilt, az, northOffset);
    const v = new THREE.Vector3(0, 1, 0).applyQuaternion(new THREE.Quaternion(x, y, z, w));
    return [v.x, v.y, v.z];
  }

  /** Annual clear-sky plane-of-array irradiation (kWh/m²) at a latitude for a given panel azimuth. */
  function annualPoa(latitude: number, azimuthDeg: number): number {
    let total = 0;
    const days = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    for (let m = 1; m <= 12; m++) {
      for (let t = 0.25; t < 24; t += 0.5) {
        const sun = calculateNOAASunPosition({ latitude, longitude: 0, date: { year: 2026, month: m, day: 15 }, time: t, timezone: 'UTC' });
        if (sun.elevationDeg <= 0.1) continue;
        const irr = calculateClearSkyIrradiance({
          solarElevationDeg: sun.elevationDeg,
          solarAzimuthDeg: sun.azimuthDeg,
          sunVector: sun.vectorToSun,
          dayOfYear: getDayOfYear(m, 15, 2026),
          panelTiltDeg: TILT,
          panelAzimuthDeg: azimuthDeg,
        });
        total += irr.planeOfArrayTotalUnshadedWPerM2 * 0.5 * 0.001 * days[m - 1];
      }
    }
    return total;
  }

  // ------------------------------------------------------------------------------------------
  // Defect reproduction: the pre-D5 3D rotation (Euler [-tilt, 0, 0]) versus the yield model
  // ------------------------------------------------------------------------------------------
  {
    const legacy = new THREE.Vector3(0, 1, 0).applyEuler(new THREE.Euler((-TILT * Math.PI) / 180, 0, 0));
    const yieldNormalDhaka = getPanelSurfaceNormal(TILT, getEquatorFacingAzimuthDeg(23.81));
    assert(
      legacy.z < 0 && yieldNormalDhaka[2] > 0,
      `Defect: old 3D rotation faces North (normal z=${legacy.z.toFixed(4)}) while the Dhaka yield model faces South (z=${yieldNormalDhaka[2].toFixed(4)})`
    );
  }

  // ------------------------------------------------------------------------------------------
  // 1-3. Hemisphere and Equator policy
  // ------------------------------------------------------------------------------------------
  for (const [label, lat] of [['Dhaka', 23.8103], ['London', 51.5074], ['Phoenix', 33.4484], ['San Francisco', 37.7749]] as const) {
    const az = getEquatorFacingAzimuthDeg(lat);
    const n = getPanelSceneNormal(TILT, az);
    assert(az === 180 && n[2] > 0 && Math.abs(n[0]) < EPS, `Northern Hemisphere: ${label} (${lat}°) faces South (azimuth ${az}°, normal ${fmt(n)})`);
  }
  for (const [label, lat] of [['Sydney', -33.8688], ['Cape Town', -33.9249], ['São Paulo', -23.5505], ['Hobart', -42.8821]] as const) {
    const az = getEquatorFacingAzimuthDeg(lat);
    const n = getPanelSceneNormal(TILT, az);
    assert(az === 0 && n[2] < 0 && Math.abs(n[0]) < EPS, `Southern Hemisphere: ${label} (${lat}°) faces North (azimuth ${az}°, normal ${fmt(n)})`);
  }
  assert(getEquatorFacingAzimuthDeg(0) === 180 && getEquatorFacingAzimuthDeg(-0) === 180, 'Equator: latitude 0 (and -0) follows the documented South-facing tie-break');
  assert(getEquatorFacingAzimuthDeg(1e-6) === 180 && getEquatorFacingAzimuthDeg(-1e-6) === 0, 'Equator: the orientation flips exactly at the Equator');
  {
    const s = annualPoa(0, 180);
    const n = annualPoa(0, 0);
    assert(Math.abs(s - n) / Math.max(s, n) < Math.abs(annualPoa(10, 180) - annualPoa(10, 0)) / annualPoa(10, 180),
      `Equator: South- vs North-facing annual POA at 0° (${s.toFixed(1)} vs ${n.toFixed(1)} kWh/m²) differ less than at 10° latitude, so the tie-break is immaterial`);
  }
  let threw = false;
  try { getEquatorFacingAzimuthDeg(Number.NaN); } catch { threw = true; }
  assert(threw, 'Invalid latitude (NaN) is rejected rather than silently given an orientation');

  // ------------------------------------------------------------------------------------------
  // 4. Different latitudes: the equator-facing choice is the physically better one
  // ------------------------------------------------------------------------------------------
  {
    const bad: string[] = [];
    for (const lat of [-60, -45, -33.87, -23.5, -10, 10, 23.81, 33.45, 45, 51.51, 60]) {
      const chosen = getEquatorFacingAzimuthDeg(lat);
      const other = chosen === 180 ? 0 : 180;
      const eChosen = annualPoa(lat, chosen);
      const eOther = annualPoa(lat, other);
      if (!(eChosen > eOther)) bad.push(`${lat}°: chosen ${eChosen.toFixed(1)} ≤ opposite ${eOther.toFixed(1)}`);
    }
    assert(bad.length === 0, 'Latitudes ±10°…±60°: the chosen equator-facing azimuth collects more annual POA than the pole-facing one', bad.join('; '));
  }

  // ------------------------------------------------------------------------------------------
  // 5. Azimuth and coordinate transformations
  // ------------------------------------------------------------------------------------------
  {
    // A panel facing azimuth A with tilt T has the same normal as the direction to a sun at
    // azimuth A, elevation 90° - T (shared convention: North = -Z, East = +X, Up = +Y).
    const bad: string[] = [];
    for (const az of [0, 45, 90, 135, 180, 225, 270, 315]) {
      for (const tilt of [10, 30, 60]) {
        for (const off of [0, 25]) {
          const n = getPanelSceneNormal(tilt, az, off);
          const sunLike = getSunVector(az, 90 - tilt, off) as Vec3;
          const q = threeNormal(tilt, az, off);
          const own = rotateByQuaternion([0, 1, 0], getPanelSceneQuaternion(tilt, az, off));
          if (!near(n, sunLike, 1e-9) || !near(q, n, 1e-9) || !near(own, n, 1e-9)) bad.push(`az ${az} tilt ${tilt} off ${off}`);
        }
      }
    }
    assert(bad.length === 0, 'Transformations: panel normal = sun direction at (azimuth, 90°−tilt), and the 3D quaternion maps +Y onto it (Three.js check), for 48 azimuth/tilt/offset combinations', bad.slice(0, 4).join('; '));
    const q0 = getPanelSceneQuaternion(0, 180);
    assert(q0.join() === [0, 0, 0, 1].join(), 'Transformations: zero tilt gives the identity rotation');
    const north = threeNormal(TILT, 0);
    const south = threeNormal(TILT, 180);
    assert(north[2] < 0 && south[2] > 0 && Math.abs(north[0]) < EPS && Math.abs(south[0]) < EPS, 'Transformations: N/S-facing rotations tilt only about the X axis (footprint stays roof-aligned)');
    assert(getPanelFacingZSign(TILT, 180) === 1 && getPanelFacingZSign(TILT, 0) === -1, 'Transformations: racking side sign follows the facing direction');
  }

  // ------------------------------------------------------------------------------------------
  // 6-8. Automatic and manual placement, 3D vs yield-model consistency (store, both hemispheres)
  // ------------------------------------------------------------------------------------------
  const st = () => useSolarStore.getState();
  const savedMode = st().optimizationMode;
  const savedConsumption = st().monthlyConsumptionKWh;
  const bldg = INITIAL_BUILDINGS[0];
  __setAnalysisWorkerForTests(null);
  st().selectBuilding(bldg.id);
  const places = [
    { label: 'Dhaka', loc: { city: 'Dhaka', country: 'Bangladesh', latitude: 23.8103, longitude: 90.4125, timezone: 'Asia/Dhaka' } },
    { label: 'Sydney', loc: { city: 'Sydney', country: 'Australia', latitude: -33.8688, longitude: 151.2093, timezone: 'Australia/Sydney' } },
    { label: 'Quito (Equator)', loc: { city: 'Quito', country: 'Ecuador', latitude: -0.1807, longitude: -78.4678, timezone: 'America/Guayaquil' } },
  ];
  for (const { label, loc } of places) {
    st().clearAllPanels();
    st().setLocation(loc);
    await st().runAnalysisForSelectedBuilding();
    const analysis = st().annualAnalysisResult!;
    const expectedAz = getEquatorFacingAzimuthDeg(loc.latitude);
    assert(analysis.panelAzimuthDeg === expectedAz && analysis.latitude === loc.latitude, `${label}: annual yield analysis runs at the canonical azimuth ${expectedAz}°`);

    st().setOptimizationMode('max_generation');
    await st().generateSolarLayout();
    const autoCount = st().placedPanels.length;
    st().suggestNextManualPanel();
    const panels: PlacedPanel[] = st().placedPanels;
    assert(autoCount > 0 && panels.length >= autoCount, `${label}: automatic layout (${autoCount}) and manual suggestion placed`);

    const ctx = st().getPanelYieldContext()!;
    const kwhOk = panels.every((p) => {
      const y = estimatePanelYield({ footprint: getPanelBounds(p.localX, p.localZ, p.width, p.length), ratedPowerW: p.wattage, tiltDeg: p.tiltDegrees }, ctx);
      return y !== null && y.annualKWh === p.annualKWh;
    });
    assert(kwhOk, `${label}: automatic and manual panel kWh come from the analysis at azimuth ${expectedAz}°`);

    // What the 3D view renders: the shared quaternion for the panel's tilt and the location
    const renderedOk = panels.every((p) => near(threeNormal(p.tiltDegrees, getEquatorFacingAzimuthDeg(st().location.latitude), st().location.northOffsetDeg), getPanelSurfaceNormal(p.tiltDegrees, analysis.panelAzimuthDeg), 1e-9));
    assert(renderedOk, `${label}: every rendered panel normal equals the plane-of-array normal used for its yield`);
  }

  // Source guard: every 3D panel component uses the shared orientation (no hard-coded Euler tilt)
  {
    const files = ['src/three/SolarPanelMesh.tsx', 'src/three/PanelGhost.tsx', 'src/three/BestSpotsOverlay.tsx'];
    const offenders = files.filter((f) => {
      const src = fs.readFileSync(path.resolve(process.cwd(), f), 'utf-8');
      return !src.includes('panelPose(') || /rotation=\{\[-tiltRad/.test(src) || /\(10 \* Math\.PI\) \/ 180/.test(src);
    });
    if (!fs.readFileSync(path.resolve(process.cwd(), 'src/three/panelPose.ts'), 'utf-8').includes('getPanelSceneQuaternion(')) offenders.push('src/three/panelPose.ts');
    assert(offenders.length === 0, '3D components (placed panels, ghost preview, best spots) render with the shared canonical orientation', offenders.join(', '));
  }

  // ------------------------------------------------------------------------------------------
  // 9. Shading behaviour unchanged: analysis default azimuth = canonical, identical outputs
  // ------------------------------------------------------------------------------------------
  {
    const grid = generateRoofGrid(bldg);
    const base = {
      targetBuilding: bldg,
      allBuildings: INITIAL_BUILDINGS,
      cells: grid.cells,
      longitude: 151.2093,
      timezone: 'Australia/Sydney',
      panelTiltDeg: TILT,
      year: 2025,
    };
    // Clear the memo cache between runs so both are real computations (same inputs, same key)
    clearAnnualAnalysisCache();
    const implicit = runAnnualAnalysisSync({ ...base, latitude: -33.8688 });
    clearAnnualAnalysisCache();
    const explicit = runAnnualAnalysisSync({ ...base, latitude: -33.8688, panelAzimuthDeg: 0 });
    assert(implicit !== explicit, 'Shading: both analyses were computed, not served from the cache');
    const sameCells = implicit.cells.length === explicit.cells.length &&
      implicit.cells.every((c, i) => c.annualExposureScore === explicit.cells[i].annualExposureScore && c.annualKWhPerM2 === explicit.cells[i].annualKWhPerM2 && c.monthlyKWhPerM2.join() === explicit.cells[i].monthlyKWhPerM2.join());
    assert(implicit.panelAzimuthDeg === 0, 'Shading: analysis default azimuth in the Southern Hemisphere is the canonical 0°');
    assert(sameCells, 'Shading: per-cell exposure score and monthly/annual received energy are identical to an explicit North-facing run');
  }

  // ------------------------------------------------------------------------------------------
  // 10. Optimization modes in the Southern Hemisphere
  // ------------------------------------------------------------------------------------------
  {
    const grid = generateRoofGrid(bldg);
    const out = runAnnualAnalysisSync({ targetBuilding: bldg, allBuildings: INITIAL_BUILDINGS, cells: grid.cells, latitude: -33.8688, longitude: 151.2093, timezone: 'Australia/Sydney', panelTiltDeg: TILT });
    const analysis = convertAnnualOutputToSolarAnalysisResult(out, bldg, grid.cols, grid.rows);
    const ctx = createPanelYieldContext(out, null)!;
    const panelType = st().getCurrentPanelType();
    const max = placeSolarPanels(bldg, analysis.cells, panelType, undefined, undefined, ctx).maxPossiblePanels;
    const results: Record<OptimizationMode, number> = { need: 0, max_generation: 0, lowest_cost: 0, balanced: 0 };
    for (const mode of Object.keys(results) as OptimizationMode[]) {
      const r = runOptimization(bldg, analysis, panelType, bldg.defaultMonthlyKWh, mode, ctx);
      results[mode] = r.placedPanels.length;
      const ref = placeSolarPanels(bldg, analysis.cells, panelType, r.targetPanelCount, undefined, ctx).panels;
      if (JSON.stringify(ref) !== JSON.stringify(r.placedPanels)) results[mode] = -1;
    }
    const need = runOptimization(bldg, analysis, panelType, bldg.defaultMonthlyKWh, 'need', ctx);
    const demand = bldg.defaultMonthlyKWh * 12;
    const sum = (ps: readonly PlacedPanel[]) => ps.reduce((s, p) => s + (p.annualKWh ?? 0), 0);
    const nMinus1 = need.placedPanels.length > 1 ? sum(placeSolarPanels(bldg, analysis.cells, panelType, need.placedPanels.length - 1, undefined, ctx).panels) : 0;
    assert(Object.values(results).every((n) => n > 0) && results.max_generation === max, `Optimization (Sydney): all modes place their layouts (${JSON.stringify(results)}, max ${max})`);
    assert(
      need.targetStatus === 'met' ? need.projectedAnnualKWh >= demand && nMinus1 < demand : need.placedPanels.length === max,
      `Optimization (Sydney): Meet My Need keeps the minimum-panel rule (${need.placedPanels.length} panels, ${need.targetStatus})`
    );
  }

  // Restore shared store for other suites
  st().clearAllPanels();
  st().setOptimizationMode(savedMode);
  st().setMonthlyConsumption(savedConsumption);
  st().setCityPreset('sf');

  console.log(`\n========================================`);
  console.log(`Panel Orientation Tests: ${passed} passed, ${failed} failed.`);
  console.log(`========================================\n`);
  return { passed, failed };
}
