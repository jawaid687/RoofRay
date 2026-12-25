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

/** A panel's yearly output as a share (0..1) of the best panel on this roof. */
export function getYieldShare(annualKWh: number | undefined, bestKWh: number): number {
  if (!annualKWh || !(bestKWh > 0)) return 0;
  return Math.min(1, annualKWh / bestKWh);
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

// One material per colour, so panels with the same colour share it.
const overlayMaterials = new Map<string, THREE.MeshBasicMaterial>();

export function getYieldOverlayMaterial(colour: string): THREE.MeshBasicMaterial {
  let material = overlayMaterials.get(colour);
  if (!material) {
    material = new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity: 0.88, depthWrite: false, toneMapped: false });
    overlayMaterials.set(colour, material);
  }
  return material;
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
