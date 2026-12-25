/** Finding what a tour step points at. */
import type { TourStep } from './tourSteps';
import type { Box } from './tourPosition';

/** The first element matching the selector that is actually drawn (not display:none or hidden). */
export function findVisible(selector: string): HTMLElement | null {
  for (const el of document.querySelectorAll<HTMLElement>(selector)) {
    if (el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden') return el;
  }
  return null;
}

/** The step's own target, else its fallback. `pending` says the real target is not there yet. */
export function resolveTarget(step: TourStep): { element: HTMLElement | null; pending: boolean } {
  const own = findVisible(step.target);
  if (own) return { element: own, pending: false };
  return { element: step.fallback ? findVisible(step.fallback) : null, pending: true };
}

/** The part of the element a person can see: inside its scrolling ancestors and above whatever covers it. */
export function visibleBox(element: Element, coveredBy?: string): Box {
  let { left, top, right, bottom } = element.getBoundingClientRect();
  for (let parent = element.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
    if (!/auto|scroll|hidden/.test(getComputedStyle(parent).overflowY)) continue;
    const clip = parent.getBoundingClientRect();
    left = Math.max(left, clip.left);
    right = Math.min(right, clip.right);
    top = Math.max(top, clip.top);
    bottom = Math.min(bottom, clip.bottom);
  }
  const cover = coveredBy ? findVisible(coveredBy)?.getBoundingClientRect() : undefined;
  if (cover && cover.top > top && cover.left < right && cover.right > left) bottom = Math.min(bottom, cover.top);
  return { left, top, width: Math.max(0, right - left), height: Math.max(0, bottom - top) };
}
