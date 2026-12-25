/** Where the tour card and the spotlight go. Pure geometry, unit-tested in tests/tour.test.ts. */
import type { Placement } from './tourSteps';

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}
export interface Size {
  width: number;
  height: number;
}

export const EDGE = 12;
const GAP = 12;
const PAD = 6;
/** Narrower than this, the card spans the screen and only sits above or below. */
const COMPACT_BELOW = 640;

const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), Math.max(min, max));
const OPPOSITE: Record<Placement, Placement> = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' };

/** The padded highlight, cut to what is on screen. */
function toSpot(target: Box, viewport: Size): Box {
  const left = Math.max(0, target.left - PAD);
  const top = Math.max(0, target.top - PAD);
  return {
    left,
    top,
    width: Math.max(0, Math.min(viewport.width, target.left + target.width + PAD) - left),
    height: Math.max(0, Math.min(viewport.height, target.top + target.height + PAD) - top),
  };
}

export function placeTour(target: Box | null, size: Size, viewport: Size, preferred: Placement): { card: Box; spot: Box | null; docked: 'top' | 'bottom' | null } {
  const compact = viewport.width < COMPACT_BELOW;
  const width = compact ? viewport.width - 2 * EDGE : Math.min(size.width, viewport.width - 2 * EDGE);
  const height = Math.min(size.height, viewport.height - 2 * EDGE);
  const at = (left: number, top: number): Box => ({
    left: clamp(left, EDGE, viewport.width - width - EDGE),
    top: clamp(top, EDGE, viewport.height - height - EDGE),
    width,
    height,
  });
  const centre = at((viewport.width - width) / 2, (viewport.height - height) / 2);
  if (!target) return { card: centre, spot: null, docked: null };

  const spot = toSpot(target, viewport);
  const right = spot.left + spot.width;
  const bottom = spot.top + spot.height;
  const alongside = spot.left + (spot.width - width) / 2;
  const level = spot.top + (spot.height - height) / 2;
  const sides: Record<Placement, { fits: boolean; card: Box }> = {
    top: { fits: spot.top >= height + GAP + EDGE, card: at(alongside, spot.top - GAP - height) },
    bottom: { fits: viewport.height - bottom >= height + GAP + EDGE, card: at(alongside, bottom + GAP) },
    left: { fits: !compact && spot.left >= width + GAP + EDGE, card: at(spot.left - GAP - width, level) },
    right: { fits: !compact && viewport.width - right >= width + GAP + EDGE, card: at(right + GAP, level) },
  };
  const order: Placement[] = [preferred, OPPOSITE[preferred], 'bottom', 'top', 'left', 'right'];
  const side = order.find((s) => sides[s].fits);
  if (side) return { card: sides[side].card, spot, docked: null };

  // No side has room: hold the card against the edge farther from the target and trim the highlight.
  const docked = spot.top + spot.height / 2 < viewport.height / 2 ? 'bottom' : 'top';
  const card = at(centre.left, docked === 'bottom' ? viewport.height : 0);
  const top = docked === 'top' ? Math.max(spot.top, card.top + card.height + GAP) : spot.top;
  const end = docked === 'bottom' ? Math.min(bottom, card.top - GAP) : bottom;
  return { card, spot: { ...spot, top, height: Math.max(0, end - top) }, docked };
}
