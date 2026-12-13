import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { viewGesture } from './touchGesture';

/**
 * Watches fingers on the 3D view. OrbitControls still does the orbiting and pinching; this only
 * decides what was a tap, undoes the hair of camera movement a tap causes, and marks the spot.
 * The listeners run in the capture phase so the answer is ready before any click handler.
 */
export function TouchGestureLayer() {
  const get = useThree((s) => s.get);
  const element = useThree((s) => (s.events.connected ?? s.gl.domElement) as HTMLElement);

  useEffect(() => {
    let saved: { position: THREE.Vector3; target: THREE.Vector3 } | null = null;

    const down = (e: PointerEvent) => {
      viewGesture.down(e.pointerId, e.pointerType, e.clientX, e.clientY, e.timeStamp);
      const controls = get().controls as OrbitControlsImpl | null;
      if (e.pointerType !== 'mouse' && viewGesture.activeCount() === 1 && controls) {
        saved = { position: get().camera.position.clone(), target: controls.target.clone() };
      }
    };
    const move = (e: PointerEvent) => viewGesture.move(e.pointerId, e.clientX, e.clientY);
    const cancel = (e: PointerEvent) => viewGesture.cancel(e.pointerId);
    const up = (e: PointerEvent) => {
      if (!viewGesture.up(e.pointerId, e.timeStamp)) return;
      const controls = get().controls as OrbitControlsImpl | null;
      if (controls && saved) {
        // Flush any damped motion first, or it would carry on after the view is put back.
        const damping = controls.enableDamping;
        controls.enableDamping = false;
        controls.update();
        get().camera.position.copy(saved.position);
        controls.target.copy(saved.target);
        controls.update();
        // The raycaster reads matrixWorld, which update() leaves one rotation behind until a frame renders
        get().camera.updateMatrixWorld();
        controls.enableDamping = damping;
      }

      const box = element.getBoundingClientRect();
      const ripple = document.createElement('span');
      ripple.className = 'touch-ripple';
      ripple.style.left = `${e.clientX - box.left}px`;
      ripple.style.top = `${e.clientY - box.top}px`;
      ripple.addEventListener('animationend', () => ripple.remove());
      element.appendChild(ripple);
    };

    const events = [
      ['pointerdown', down],
      ['pointermove', move],
      ['pointerup', up],
      ['pointercancel', cancel],
    ] as const;
    events.forEach(([name, fn]) => element.addEventListener(name, fn, true));
    return () => events.forEach(([name, fn]) => element.removeEventListener(name, fn, true));
  }, [element, get]);

  return null;
}
