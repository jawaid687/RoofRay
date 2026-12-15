import { useEffect, useRef, useState } from 'react';
import { ThreeEvent, useThree } from '@react-three/fiber';
import { Plane, Raycaster, Vector2, Vector3 } from 'three';
import type { OrbitControls } from 'three-stdlib';
import { usePreferencesStore } from '../store/usePreferencesStore';
import { useSolarStore } from '../store/useSolarStore';
import { manualEditingEnabled } from '../store/uiMode';
import { PlacedPanel } from '../types';

type MovePreview = ReturnType<ReturnType<typeof useSolarStore.getState>['previewPanelMove']>;
type MoveFeedback =
  | { kind: 'moving'; preview: MovePreview }
  | { kind: 'rejected'; preview: MovePreview }
  | { kind: 'cancelled' };

const DRAG_THRESHOLD_PX = 4;
const FEEDBACK_DURATION_MS = 4000;

export function usePanelMove(panel: PlacedPanel, roofHeight: number, buildingPosition: readonly [number, number, number]) {
  const camera = useThree((state) => state.camera);
  const canvas = useThree((state) => state.gl.domElement);
  const controls = useThree((state) => state.controls) as OrbitControls | null;
  const [feedback, setFeedback] = useState<MoveFeedback | null>(null);
  const finishGesture = useRef<(() => void) | null>(null);
  const feedbackTimeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => {
    finishGesture.current?.();
    clearTimeout(feedbackTimeout.current);
  }, []);

  const showFeedback = (next: MoveFeedback | null) => {
    clearTimeout(feedbackTimeout.current);
    setFeedback(next);
    if (next && next.kind !== 'moving') {
      feedbackTimeout.current = setTimeout(() => setFeedback(null), FEEDBACK_DURATION_MS);
    }
  };

  const startMove = (event: ThreeEvent<PointerEvent>) => {
    if (finishGesture.current || event.pointerType !== 'mouse' || event.button !== 0 ||
      event.shiftKey || event.ctrlKey || event.metaKey || event.altKey ||
      !manualEditingEnabled(usePreferencesStore.getState().uiMode)) return;

    const [buildingX, buildingY, buildingZ] = buildingPosition;
    const roof = new Plane(new Vector3(0, 1, 0), -(buildingY + roofHeight));
    const intersection = new Vector3();
    if (!event.ray.intersectPlane(roof, intersection)) return;
    const grabOffsetX = panel.localX - (intersection.x - buildingX);
    const grabOffsetZ = panel.localZ - (intersection.z - buildingZ);
    const { pointerId, clientX, clientY } = event.nativeEvent;
    const { selectedBuildingId } = useSolarStore.getState();
    const raycaster = new Raycaster();
    const ndc = new Vector2();
    let dragging = false;
    let cancelled = false;
    let previousPreview: MovePreview | undefined;
    const previousCursor = canvas.style.cursor;
    const controlsEnabled = controls?.enabled;
    if (controls) {
      controls.enabled = false;
      // A panel grab takes over from any active camera flight, like an orbit would.
      controls.dispatchEvent({ type: 'start', target: controls });
    }
    showFeedback(null);

    const canMove = () => {
      const state = useSolarStore.getState();
      const current = state.placedPanels.find((item) => item.id === panel.id);
      return state.selectedBuildingId === selectedBuildingId && state.placementMode === 'select' &&
        state.selectedPanelIds.includes(panel.id) && manualEditingEnabled(usePreferencesStore.getState().uiMode) &&
        current?.localX === panel.localX && current.localZ === panel.localZ &&
        current.width === panel.width && current.length === panel.length &&
        current.orientation === panel.orientation && current.tiltDegrees === panel.tiltDegrees &&
        current.wattage === panel.wattage;
    };

    const destinationAt = (pointer: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = (pointer.clientX - rect.left) / rect.width;
      const y = (pointer.clientY - rect.top) / rect.height;
      if (!(x >= 0 && x <= 1 && y >= 0 && y <= 1)) return null;
      raycaster.setFromCamera(ndc.set(x * 2 - 1, 1 - y * 2), camera);
      if (!raycaster.ray.intersectPlane(roof, intersection)) return null;
      return useSolarStore.getState().previewPanelMove(
        panel.id,
        intersection.x - buildingX + grabOffsetX,
        intersection.z - buildingZ + grabOffsetZ,
      );
    };

    const cancel = () => {
      cancelled = true;
      if (dragging) showFeedback({ kind: 'cancelled' });
    };

    const update = (pointer: PointerEvent) => {
      if (pointer.pointerId !== pointerId) return;
      if (!(pointer.buttons & 1)) {
        abandon();
        return;
      }
      if (cancelled) return;
      if (!canMove()) {
        cancel();
        return;
      }
      if (!dragging && Math.hypot(pointer.clientX - clientX, pointer.clientY - clientY) < DRAG_THRESHOLD_PX) return;
      dragging = true;
      canvas.style.cursor = 'grabbing';
      const preview = destinationAt(pointer);
      if (preview === previousPreview || (preview && previousPreview &&
        preview.localX === previousPreview.localX && preview.localZ === previousPreview.localZ &&
        preview.validation.rejectionReason === previousPreview.validation.rejectionReason)) return;
      previousPreview = preview;
      setFeedback({ kind: 'moving', preview });
    };

    const finish = () => {
      finishGesture.current = null;
      window.removeEventListener('pointermove', update);
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', cancelPointer);
      window.removeEventListener('blur', abandon);
      window.removeEventListener('keydown', escape, true);
      window.removeEventListener('pointerout', leaveWindow);
      canvas.style.cursor = previousCursor;
      if (controls && controlsEnabled !== undefined) controls.enabled = controlsEnabled;
    };

    const release = (pointer: PointerEvent) => {
      if (pointer.pointerId !== pointerId || pointer.button !== 0) return;
      finish();
      if (cancelled || !dragging) return;
      if (!canMove()) {
        cancel();
        return;
      }
      const preview = destinationAt(pointer);
      if (!preview?.isOrigin && !preview?.validation.isValid) {
        showFeedback({ kind: 'rejected', preview });
        return;
      }
      if (!preview.isOrigin) useSolarStore.getState().movePanel(panel.id, preview.localX, preview.localZ);
      showFeedback(null);
    };

    const abandon = () => {
      if (!cancelled) cancel();
      finish();
    };

    const cancelPointer = (pointer: PointerEvent) => {
      if (pointer.pointerId === pointerId) abandon();
    };

    const leaveWindow = (pointer: PointerEvent) => {
      if (pointer.pointerId === pointerId && pointer.relatedTarget === null) abandon();
    };

    const escape = (key: KeyboardEvent) => {
      if (key.key !== 'Escape' || !dragging || cancelled) return;
      key.preventDefault();
      key.stopImmediatePropagation();
      cancel(); // Hold the camera lock until this mouse press ends.
    };

    finishGesture.current = finish;
    window.addEventListener('pointermove', update);
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', cancelPointer);
    window.addEventListener('blur', abandon);
    window.addEventListener('keydown', escape, true);
    window.addEventListener('pointerout', leaveWindow);
  };

  return { feedback, startMove };
}
