/**
 * Pure snap logic for the phone bottom sheet. Heights are the visible height of the sheet in CSS
 * pixels, measured up from the bottom of the screen. No DOM access, so it is unit-tested directly.
 */

export type SheetSnap = 'peek' | 'half' | 'full';

/** Lowest to highest. */
export const SHEET_SNAPS: readonly SheetSnap[] = ['peek', 'half', 'full'];

export type SheetHeights = Record<SheetSnap, number>;

/** Peek shows the step title, one figure and the primary button (about 140 px, UX report B). */
export const SHEET_PEEK_PX = 140;

/** A release faster than this (px per ms, about a quick flick) moves one snap in its direction. */
export const SHEET_FLICK_VELOCITY = 0.5;

/** Snap heights for a screen: peek fixed, half the screen, full up to the bottom of the header. */
export function getSheetHeights(viewportHeight: number, headerHeight: number, peek = SHEET_PEEK_PX): SheetHeights {
  const full = Math.max(0, Math.round(viewportHeight - headerHeight));
  const peekH = Math.min(peek, full);
  const half = Math.min(full, Math.max(peekH, Math.round(viewportHeight / 2)));
  return { peek: peekH, half, full };
}

/** While dragging, the sheet follows the finger but never goes below peek or above full. */
export function clampSheetHeight(heights: SheetHeights, height: number): number {
  return Math.min(heights.full, Math.max(heights.peek, height));
}

/**
 * Where the sheet settles after a drag from `start`.
 * `dragDelta` is how far it was dragged (px, positive = up, taller); `velocity` is the release
 * speed (px per ms, positive = up). A flick goes to the first snap beyond the current height in the
 * flick's direction; a slow release goes to the nearest snap.
 */
export function settleSheet(heights: SheetHeights, start: SheetSnap, dragDelta: number, velocity: number): SheetSnap {
  const height = clampSheetHeight(heights, heights[start] + dragDelta);
  if (Math.abs(velocity) >= SHEET_FLICK_VELOCITY) {
    if (velocity > 0) return SHEET_SNAPS.find((s) => heights[s] > height) ?? 'full';
    return [...SHEET_SNAPS].reverse().find((s) => heights[s] < height) ?? 'peek';
  }
  let best: SheetSnap = 'peek';
  for (const s of SHEET_SNAPS) {
    if (Math.abs(heights[s] - height) < Math.abs(heights[best] - height)) best = s;
  }
  return best;
}

/** The handle as a button: each press goes one size up, and from full back to peek. */
export function cycleSheetSnap(snap: SheetSnap): SheetSnap {
  return SHEET_SNAPS[(SHEET_SNAPS.indexOf(snap) + 1) % SHEET_SNAPS.length];
}

/** Arrow keys on the handle: one snap up (+1) or down (-1), stopping at the ends. */
export function stepSheetSnap(snap: SheetSnap, direction: 1 | -1): SheetSnap {
  const i = Math.min(SHEET_SNAPS.length - 1, Math.max(0, SHEET_SNAPS.indexOf(snap) + direction));
  return SHEET_SNAPS[i];
}
