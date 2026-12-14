import { useLayoutEffect } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useSheetViewShift } from '../components/layout/useWorkspaceLayout';

/**
 * U4: the phone bottom sheet overlays the canvas, so the canvas is never resized while it moves.
 * When the sheet settles, the camera's view offset moves the picture up by half the covered height,
 * keeping the scene centre in the visible part. Pointer picking uses the same projection, so taps
 * still land on what is drawn under the finger.
 */
export function SheetViewOffset() {
  const shiftPx = useSheetViewShift((s) => s.shiftPx);
  const camera = useThree((s) => s.camera);
  const width = useThree((s) => s.size.width);
  const height = useThree((s) => s.size.height);
  const invalidate = useThree((s) => s.invalidate);

  useLayoutEffect(() => {
    if (!(camera instanceof THREE.PerspectiveCamera) || width <= 0 || height <= 0) return;
    if (shiftPx > 0) camera.setViewOffset(width, height, 0, shiftPx, width, height);
    else camera.clearViewOffset();
    invalidate();
  }, [camera, shiftPx, width, height, invalidate]);

  return null;
}
