/**
 * P2.2: after a successful "Generate Solar Layout" the camera frames the rooftop and the panel
 * yield colours switch on. Framing is checked by projecting through a real three.js camera.
 */
import * as THREE from 'three';
import { INITIAL_BUILDINGS } from '../src/data/buildings';
import {
  CAMERA_FLIGHT_SECONDS,
  CameraView,
  computeRoofFocus,
  countHiddenPanelPoints,
  countHiddenRoofPoints,
  easeInOutCubic,
  getFlightProgress,
  getRoofBounds,
  interpolateView,
  MIN_FOCUS_DISTANCE,
  MIN_FOCUS_ELEVATION_DEG,
} from '../src/three/cameraFraming';
import { usePanelYieldView } from '../src/three/panelYieldView';
import { useSolarStore, __setAnalysisWorkerForTests } from '../src/store/useSolarStore';
import { Building, PlacedPanel } from '../src/types';

export async function runCameraFocusTests() {
  console.log('🎥 Starting P2.2 Camera Focus Tests...\n');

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

  const overview: CameraView = { position: [-54, 48, 62], target: [0, 8, 5] };
  const FOV = 42;
  const panelAt = (localX: number, localZ: number) => ({ localX, localZ, width: 1.1, length: 1.8 }) as PlacedPanel;

  /** Largest |x| or |y| of the roof corners in normalised device coordinates (1 = screen edge). */
  function roofExtentOnScreen(building: Building, view: CameraView, aspect: number): number {
    const camera = new THREE.PerspectiveCamera(FOV, aspect, 0.5, 600);
    camera.position.set(...view.position);
    camera.lookAt(...view.target);
    camera.updateMatrixWorld();
    const { min, max } = getRoofBounds(building);
    let extent = 0;
    for (const x of [min[0], max[0]])
      for (const y of [min[1], max[1]])
        for (const z of [min[2], max[2]]) {
          const p = new THREE.Vector3(x, y, z).project(camera);
          extent = Math.max(extent, Math.abs(p.x), Math.abs(p.y), Math.abs(p.z) > 1 ? 9 : 0);
        }
    return extent;
  }
  const distanceOf = (v: CameraView) => Math.hypot(...v.position.map((c, i) => c - v.target[i]));
  const elevationOf = (v: CameraView) => (Math.asin((v.position[1] - v.target[1]) / distanceOf(v)) * 180) / Math.PI;

  const base = INITIAL_BUILDINGS[0];
  const lone = (width: number, length: number): Building => ({ ...base, id: 'test', position: [10, 0, -5], width, length, height: 10, roofObstacles: [] });

  // Targeting and framing on small and large roofs, wide and narrow viewports
  const small = lone(8, 6);
  const large = lone(30, 26);
  for (const aspect of [1.6, 0.6]) {
    for (const [name, b] of [['small', small], ['large', large]] as const) {
      const view = computeRoofFocus({ building: b, buildings: [b], panels: [panelAt(0, 0)], current: overview, fovDeg: FOV, aspect })!;
      const extent = roofExtentOnScreen(b, view, aspect);
      assert(view.target[0] === 10 && view.target[2] === -5 && view.target[1] > 10, `${name} roof (aspect ${aspect}): camera targets the roof centre`);
      assert(extent < 0.75, `${name} roof (aspect ${aspect}): whole roof is inside the frame with margin`, `extent ${extent.toFixed(2)}`);
      assert(elevationOf(view) >= MIN_FOCUS_ELEVATION_DEG - 0.01, `${name} roof (aspect ${aspect}): looks down on the panels`);
    }
  }
  const dSmall = distanceOf(computeRoofFocus({ building: small, buildings: [small], panels: [panelAt(0, 0)], current: overview, fovDeg: FOV, aspect: 1.6 })!);
  const dLarge = distanceOf(computeRoofFocus({ building: large, buildings: [large], panels: [panelAt(0, 0)], current: overview, fovDeg: FOV, aspect: 1.6 })!);
  assert(dSmall >= MIN_FOCUS_DISTANCE - 0.01 && dLarge > dSmall * 1.5, 'Distance scales with roof size and keeps context around small roofs', `${dSmall.toFixed(1)} vs ${dLarge.toFixed(1)}`);

  {
    const huge = lone(60, 50);
    const view = computeRoofFocus({ building: huge, buildings: [huge], panels: [panelAt(0, 0)], current: overview, fovDeg: FOV, aspect: 0.6 })!;
    assert(distanceOf(view) <= 160, 'Oversized roof: distance stays within the orbit limit of the controls');
  }

  // Compass direction is kept when nothing blocks it
  {
    const b = lone(15, 12);
    const view = computeRoofFocus({ building: b, buildings: [b], panels: [panelAt(0, 0)], current: overview, fovDeg: FOV, aspect: 1.6 })!;
    const azimuth = (v: CameraView) => Math.atan2(v.position[0] - v.target[0], v.position[2] - v.target[2]);
    assert(Math.abs(azimuth(view) - azimuth(overview)) < 1e-6, 'No unnecessary rotation: the current compass direction is kept');
  }

  // A tall neighbour in the line of sight makes the camera go around or above it
  {
    const b = lone(12, 12);
    const tower: Building = { ...base, id: 'tower', position: [-6, 0, 11], width: 14, length: 10, height: 45, roofObstacles: [] };
    const panels = [panelAt(-4, 4), panelAt(0, 0), panelAt(4, -4)];
    const input = { building: b, buildings: [b, tower], panels };
    const view = computeRoofFocus({ ...input, current: overview, fovDeg: FOV, aspect: 1.6 })!;
    const unturned = computeRoofFocus({ ...input, buildings: [b], current: overview, fovDeg: FOV, aspect: 1.6 })!;
    assert(countHiddenPanelPoints(input, unturned.position) > 0, 'Setup: the tower hides panels from the unturned view');
    assert(countHiddenPanelPoints(input, view.position) === 0, 'Occlusion: the chosen view sees every panel');
    assert(countHiddenRoofPoints(input, view.position) === 0, 'Occlusion: the chosen view sees the whole roof');
  }

  // Missing geometry
  assert(computeRoofFocus({ building: small, buildings: [small], panels: [], current: overview, fovDeg: FOV, aspect: 1.6 }) === null, 'Empty layout: no camera move');
  assert(computeRoofFocus({ building: lone(0, 6), buildings: [], panels: [panelAt(0, 0)], current: overview, fovDeg: FOV, aspect: 1.6 }) === null, 'Missing roof geometry: no camera move');

  // Fly-to path
  {
    const to: CameraView = { position: [30, 40, -10], target: [10, 11, -5] };
    const start = interpolateView(overview, to, 0);
    assert(start.position.every((c, i) => Math.abs(c - overview.position[i]) < 1e-6), 'Flight starts at the current view');
    assert(interpolateView(overview, to, 1) === to, 'Flight ends exactly on the requested view');
    let lowest = Infinity;
    for (let t = 0; t <= 1; t += 0.05) lowest = Math.min(lowest, interpolateView(overview, to, t).position[1]);
    assert(lowest >= Math.min(overview.position[1], to.position[1]) - 1e-6, 'Flight never dips below its endpoints');
    assert(easeInOutCubic(0.1) < 0.1 && easeInOutCubic(0.9) > 0.9 && easeInOutCubic(0.5) === 0.5, 'Easing starts and ends gently');
    assert(getFlightProgress(0, true) === 1, 'Reduced motion: the camera moves at once');
    assert(getFlightProgress(CAMERA_FLIGHT_SECONDS / 2, false) === 0.5 && CAMERA_FLIGHT_SECONDS <= 1.5, 'Normal motion: short, timed flight');
  }

  // Store behaviour: what triggers the focus and the yield colours
  const st = () => useSolarStore.getState();
  const yieldOn = () => usePanelYieldView.getState().enabled;
  __setAnalysisWorkerForTests(null);
  const apex = INITIAL_BUILDINGS.find((b) => b.id === 'bldg-3')!;
  const meridian = INITIAL_BUILDINGS.find((b) => b.id === 'bldg-2')!;
  const towerOcclusion = { building: apex, buildings: [meridian] };

  const initial = useSolarStore.getInitialState();
  assert(initial.selectedBuildingId === apex.id && initial.cameraPositionTarget !== null &&
    countHiddenRoofPoints(towerOcclusion, initial.cameraPositionTarget) === 0,
  'M2: the initial camera sees the selected Apex roof past Meridian');

  st().selectBuilding(apex.id);
  const selectedView = { position: st().cameraPositionTarget!, target: st().cameraFocusTarget! };
  assert(countHiddenRoofPoints(towerOcclusion, selectedView.position) === 0,
    'M2: selecting Apex frames its roof past Meridian before any layout is generated');
  assert(roofExtentOnScreen(apex, selectedView, 1.2) < 1,
    'M2: the selected Apex roof fits inside the desktop camera frame');

  for (const preset of ['dhaka', 'syd']) {
    st().selectBuilding(apex.id);
    st().setCityPreset(preset);
    st().setShowHeatmap(true);
    useSolarStore.setState({ analysisStatus: 'stale' }); // generation refuses without a current analysis
    await st().generateSolarLayout();
    assert(st().roofFocusRequest === null && !yieldOn() && st().showHeatmap, `${preset}: a failed generation moves nothing and changes no colours`);
    await st().runAnalysisForSelectedBuilding();
    assert(st().roofFocusRequest === null, `${preset}: analysis alone does not move the camera`);

    const first = st().generateSolarLayout();
    const second = st().generateSolarLayout(); // ignored while generating
    await Promise.all([first, second]);
    const request = st().roofFocusRequest;
    const panels = st().placedPanels;
    assert(panels.length > 0 && request?.buildingId === apex.id, `${preset}: success requests a focus on the building that holds the layout`);
    assert(yieldOn() && !st().showHeatmap, `${preset}: success turns panel yield colours on and hides the roof heatmap`);
    const facing = st().location.latitude >= 0 ? 'South' : 'North';
    const snapshot = JSON.stringify([panels, st().energyProfile, st().financialResult]);

    const view = computeRoofFocus({ building: apex, buildings: st().buildings, panels, current: overview, fovDeg: FOV, aspect: 1.2 })!;
    assert(countHiddenPanelPoints({ building: apex, buildings: st().buildings, panels }, view.position) === 0, `${preset} (${facing}-facing): no panel is hidden from the chosen view`);
    assert(roofExtentOnScreen(apex, view, 1.2) < 0.75, `${preset}: the roof and every panel are in frame`);
    assert(JSON.stringify([panels, st().energyProfile, st().financialResult]) === snapshot, `${preset}: framing leaves simulation results untouched`);

    st().clearRoofFocusRequest();
    st().setTimeOfDay(9);
    st().setDate(2026, 3, 20);
    st().setSelectedMonth(2);
    st().setShowShadows(false);
    st().setShowShadows(true);
    assert(st().roofFocusRequest === null, `${preset}: date, time and view toggles never request another move`);

    st().setHeatmapMode('monthly');
    assert(st().showHeatmap && !yieldOn(), `${preset}: asking for a heatmap view brings it back and turns panel colours off`);

    await st().generateSolarLayout();
    assert(st().roofFocusRequest !== null && st().roofFocusRequest!.requestId !== request!.requestId && yieldOn(), `${preset}: generating again is a new request`);
    st().selectBuilding('bldg-2');
    assert(st().roofFocusRequest === null && !yieldOn() && st().showHeatmap, `${preset}: leaving the building clears the request and restores the heatmap`);
  }

  // A heatmap the user hid stays hidden after leaving the building
  st().selectBuilding(apex.id);
  await st().runAnalysisForSelectedBuilding();
  st().setShowHeatmap(false);
  await st().generateSolarLayout();
  st().selectBuilding('bldg-2');
  assert(!st().showHeatmap, 'A heatmap the user turned off stays off');
  st().setShowHeatmap(true);

  console.log(`\n========================================`);
  console.log(`Camera Focus Tests: ${passed} passed, ${failed} failed.`);
  console.log(`========================================\n`);
  return { passed, failed };
}
