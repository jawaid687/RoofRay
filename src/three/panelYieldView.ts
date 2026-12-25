/**
 * View state and colour scale for the per-panel yield overlay (visual only).
 *
 * The numbers shown come straight from the canonical yield model already stored on each placed
 * panel (annualKWh, unshadedAnnualKWh) and from the store's financial result. Nothing here
 * recomputes yield, shading or savings physics.
 */

import * as THREE from 'three';
import { create } from 'zustand';
import { PlacedPanel } from '../types';

interface PanelYieldViewState {
  enabled: boolean;
  hoveredPanelId: string | null;
  setEnabled: (enabled: boolean) => void;
  setHoveredPanelId: (id: string | null) => void;
}

export const usePanelYieldView = create<PanelYieldViewState>((set) => ({
  enabled: false,
  hoveredPanelId: null,
  setEnabled: (enabled) => set({ enabled, hoveredPanelId: null }),
  setHoveredPanelId: (hoveredPanelId) => set({ hoveredPanelId }),
}));

/** Panels below this share of the best panel's kWh get the full "low" colour (20%+ below the best). */
export const YIELD_SCALE_FLOOR = 0.8;

/** 0 (at or below the floor) .. 1 (the best panel on this roof). */
export function getRelativeYield(annualKWh: number | undefined, bestKWh: number): number {
  if (!annualKWh || !(bestKWh > 0)) return 0;
  const r = annualKWh / bestKWh;
  return Math.max(0, Math.min(1, (r - YIELD_SCALE_FLOOR) / (1 - YIELD_SCALE_FLOOR)));
}

/** One hue, pale (low) to deep (best), so it cannot be read as the sun map. Same stops as the legend. */
export const YIELD_COLOR_STOPS = ['#bae6fd', '#3b82f6', '#1e3a8a'] as const;

export function getYieldColor(t: number): THREE.Color {
  const stops = YIELD_COLOR_STOPS.map((c) => new THREE.Color(c));
  const x = Math.max(0, Math.min(1, t)) * (stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(x));
  return stops[i].clone().lerp(stops[i + 1], x - i);
}

/** Shading loss of one panel from the yield model's own shaded and unshaded kWh. */
export function getPanelShadingLossPct(panel: PlacedPanel): number | null {
  if (!panel.annualKWh || !panel.unshadedAnnualKWh || panel.unshadedAnnualKWh <= 0) return null;
  return Math.max(0, (1 - panel.annualKWh / panel.unshadedAnnualKWh) * 100);
}

/**
 * Shading loss for display, to whole percent. The yield model applies the clear-sky diffuse
 * share (about 10%) in cloudy months too, so a decimal place would claim precision it lacks.
 */
export function formatShadingLossPct(loss: number | null): string {
  return loss === null || !Number.isFinite(loss) ? '—' : `${Math.round(loss)}%`;
}

export function getBestPanelKWh(panels: readonly PlacedPanel[]): number {
  let best = 0;
  for (const p of panels) if ((p.annualKWh ?? 0) > best) best = p.annualKWh ?? 0;
  return best;
}

export function getWorstPanelKWh(panels: readonly PlacedPanel[]): number {
  let worst = Infinity;
  for (const p of panels) if (p.annualKWh !== undefined && p.annualKWh < worst) worst = p.annualKWh;
  return Number.isFinite(worst) ? worst : 0;
}

// Ten shared overlay materials (one per colour step) so any number of panels adds no new shaders.
const YIELD_STEPS = 10;
const overlayMaterials: THREE.MeshBasicMaterial[] = [];

export function getYieldOverlayMaterial(t: number): THREE.MeshBasicMaterial {
  const step = Math.round(Math.max(0, Math.min(1, t)) * (YIELD_STEPS - 1));
  if (!overlayMaterials[step]) {
    overlayMaterials[step] = new THREE.MeshBasicMaterial({
      color: getYieldColor(step / (YIELD_STEPS - 1)),
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
    });
  }
  return overlayMaterials[step];
}

// ----------------------------------------------------------------------------------------------
// Hover-card placement (screen space, pixels inside the 3D viewport)
// ----------------------------------------------------------------------------------------------

export interface CardPlacement {
  left: number;
  top: number;
  side: 'above' | 'below' | 'right' | 'left';
}

/**
 * Places a card of size `card` next to the anchor point so that it stays fully inside the
 * viewport and does not sit on top of the anchor. Tries above, below, right, then left; the free
 * axis is clamped to the viewport. If nothing fits (viewport smaller than the card) it clamps the
 * "above" placement so the card is at least on screen.
 */
export function placeHoverCard(
  anchor: { x: number; y: number },
  card: { width: number; height: number },
  viewport: { width: number; height: number },
  gap = 14,
  margin = 8
): CardPlacement {
  const { x, y } = anchor;
  const { width: w, height: h } = card;
  const maxLeft = Math.max(margin, viewport.width - margin - w);
  const maxTop = Math.max(margin, viewport.height - margin - h);
  const clampX = (v: number) => Math.min(maxLeft, Math.max(margin, v));
  const clampY = (v: number) => Math.min(maxTop, Math.max(margin, v));

  const aboveTop = y - gap - h;
  if (aboveTop >= margin) return { left: clampX(x - w / 2), top: aboveTop, side: 'above' };
  const belowTop = y + gap;
  if (belowTop + h <= viewport.height - margin) return { left: clampX(x - w / 2), top: belowTop, side: 'below' };
  const rightLeft = x + gap;
  if (rightLeft + w <= viewport.width - margin) return { left: rightLeft, top: clampY(y - h / 2), side: 'right' };
  const leftLeft = x - gap - w;
  if (leftLeft >= margin) return { left: leftLeft, top: clampY(y - h / 2), side: 'left' };
  return { left: clampX(x - w / 2), top: clampY(aboveTop), side: 'above' };
}
