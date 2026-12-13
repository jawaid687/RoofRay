/**
 * Tells a finger tap apart from an orbit, pan or pinch. Pure state: no DOM and no three.js, so the
 * rules can be tested directly. Camera movement itself stays with OrbitControls.
 */

/** How far a finger may wander and still count as a tap, in CSS pixels. */
export const TAP_SLOP_PX = 10;
/** A finger held longer than this is a press, not a tap. */
export const TAP_MAX_MS = 600;

export interface TapTracker {
  down(id: number, pointerType: string, x: number, y: number, timeMs: number): void;
  move(id: number, x: number, y: number): void;
  /** True when this release ends a clean one-finger tap. */
  up(id: number, timeMs: number): boolean;
  cancel(id: number): void;
  /** Whether the latest pointer was a finger or a pen rather than a mouse. */
  isTouch(): boolean;
  /** Whether the latest finger gesture to end was a tap. */
  wasTap(): boolean;
  activeCount(): number;
}

export function createTapTracker(): TapTracker {
  const pointers = new Map<number, { x: number; y: number; time: number; moved: boolean }>();
  // Set once a second finger lands, and held until every finger has lifted.
  let multi = false;
  let touch = false;
  let tap = false;

  const release = (id: number) => {
    pointers.delete(id);
    if (pointers.size === 0) multi = false;
  };

  return {
    down(id, pointerType, x, y, timeMs) {
      touch = pointerType !== 'mouse';
      if (!touch) return;
      pointers.set(id, { x, y, time: timeMs, moved: false });
      if (pointers.size > 1) multi = true;
      tap = false;
    },
    move(id, x, y) {
      const p = pointers.get(id);
      // Measured from the start, and remembered: a drag that returns to its origin is still a drag.
      if (p && Math.hypot(x - p.x, y - p.y) > TAP_SLOP_PX) p.moved = true;
    },
    up(id, timeMs) {
      const p = pointers.get(id);
      if (!p) return false;
      tap = !multi && !p.moved && timeMs - p.time <= TAP_MAX_MS;
      release(id);
      return tap;
    },
    cancel(id) {
      tap = false;
      release(id);
    },
    isTouch: () => touch,
    wasTap: () => tap,
    activeCount: () => pointers.size,
  };
}

/** The one tracker fed by the 3D view and read by the click handlers inside it. */
export const viewGesture = createTapTracker();

/** A click that ends a drag must not select or place anything. Mouse rules are unchanged. */
export function isDragRelease(clickDeltaPx: number, mouseSlopPx: number, gesture: TapTracker = viewGesture): boolean {
  return gesture.isTouch() ? !gesture.wasTap() : clickDeltaPx > mouseSlopPx;
}
