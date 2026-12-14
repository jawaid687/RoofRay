import { useRef, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { useSolarStore } from '../store/useSolarStore';
import { CameraView, computeRoofFocus, getFlightProgress, interpolateView } from './cameraFraming';
import { visibleFrame } from '../components/layout/workspaceLayout';
import { useSheetViewShift } from '../components/layout/useWorkspaceLayout';

interface CameraControllerProps {
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
}

interface Flight {
  to: CameraView;
  from: CameraView | null;
  elapsed: number;
}

const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

export function CameraController({ controlsRef }: CameraControllerProps) {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  const cameraFocusTarget = useSolarStore((s) => s.cameraFocusTarget);
  const cameraPositionTarget = useSolarStore((s) => s.cameraPositionTarget);
  const cameraResetTrigger = useSolarStore((s) => s.cameraResetTrigger);
  const roofFocusRequest = useSolarStore((s) => s.roofFocusRequest);

  const flight = useRef<Flight | null>(null);

  useEffect(() => {
    if (cameraPositionTarget && cameraFocusTarget) {
      flight.current = { to: { position: cameraPositionTarget, target: cameraFocusTarget }, from: null, elapsed: 0 };
    }
  }, [cameraPositionTarget, cameraFocusTarget, cameraResetTrigger]);

  // A generated layout asks to be inspected. Consumed at once, so it never replays on re-render.
  useEffect(() => {
    if (!roofFocusRequest) return;
    const state = useSolarStore.getState();
    const building = state.buildings.find((b) => b.id === roofFocusRequest.buildingId);
    const controls = controlsRef.current;
    if (building && controls) {
      const view = computeRoofFocus({
        building,
        buildings: state.buildings,
        panels: state.placedPanels,
        current: { position: camera.position.toArray(), target: controls.target.toArray() },
        // U4: above a phone sheet, frame the roof for the part of the view the sheet leaves visible
        ...visibleFrame((camera as THREE.PerspectiveCamera).fov, size.width, size.height, useSheetViewShift.getState().shiftPx),
      });
      if (view) flight.current = { to: view, from: null, elapsed: 0 };
    }
    state.clearRoofFocusRequest();
    // `size` is read once per request: resizing the window must not move the camera.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roofFocusRequest, camera, controlsRef]);

  // Hand control back to the user the moment they grab the view: a running fly-to no longer
  // fights a drag, zoom or pan.
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    const stop = () => {
      flight.current = null;
    };
    controls.addEventListener('start', stop);
    return () => controls.removeEventListener('start', stop);
  }, [controlsRef]);

  useFrame((_, delta) => {
    const active = flight.current;
    const controls = controlsRef.current;
    if (!active || !controls) return;

    active.from ??= { position: camera.position.toArray(), target: controls.target.toArray() };
    // Cap the step so a stalled frame (e.g. right after layout generation) does not skip the move.
    active.elapsed += Math.min(delta, 1 / 20);
    const progress = getFlightProgress(active.elapsed, prefersReducedMotion());
    const view = interpolateView(active.from, active.to, progress);

    camera.position.set(...view.position);
    controls.target.set(...view.target);
    controls.update();

    if (progress >= 1) flight.current = null;
  });

  return null;
}
