/**
 * U4 workspace layout decisions. Pure functions (no DOM), unit-tested in tests/workspaceLayout.test.ts.
 *
 * - Portrait screens below 1024px (phones, and tablets 640–1023 in portrait): the 3D view fills the
 *   screen under the header and one bottom sheet holds the control panel.
 * - Landscape screens below 1024px and every screen from 1024px: the side panel, as before.
 */
import type { SheetHeights, SheetSnap } from '../ui/primitives/sheetSnap';

export type WorkspaceLayout = 'sheet' | 'side';

/** Tailwind `lg`: the desktop layout starts here. */
export const WIDE_MIN_WIDTH = 1024;
/** Tailwind `sm`: below it the header folds its actions into a menu. */
export const COMPACT_HEADER_BELOW = 640;

/** Landscape means wider than tall, as CSS `orientation: landscape` (a square counts as portrait). */
export function getWorkspaceLayout(width: number, height: number): WorkspaceLayout {
  if (width >= WIDE_MIN_WIDTH) return 'side';
  return width > height ? 'side' : 'sheet';
}

export function isCompactHeader(width: number): boolean {
  return width < COMPACT_HEADER_BELOW;
}

/**
 * Peek height of the workspace sheet: handle (44) + title row with the 44 px sun button + 8 gap,
 * then a tapped panel's one-row card (about 57) and its margin. Report B's "about 140" did not
 * include a 44 px control in the title row.
 */
export const WORKSPACE_SHEET_PEEK_PX = 168;

export interface SheetContext {
  /** A panel was tapped and its figures are shown in the sheet. */
  panelInspected: boolean;
  /** The demo (or its closing banner) is showing. */
  demoShowing: boolean;
}

/** Half by default (Report B: Advanced Studio opens at half); peek when the roof itself is the point. */
export function getInitialSheetSnap(ctx: SheetContext): SheetSnap {
  if (ctx.panelInspected || ctx.demoShowing) return 'peek';
  return 'half';
}

/** A tapped panel's figures sit at the top of the sheet, so the sheet settles at peek and the roof shows. */
export function sheetSnapAfterInspect(_current: SheetSnap): SheetSnap {
  return 'peek';
}

/** The sun controls need room: opening them lifts a peeking sheet to half. */
export function sheetSnapForSunControls(current: SheetSnap): SheetSnap {
  return current === 'peek' ? 'half' : current;
}

export type OverlaySpot = 'canvas' | 'sheet';

export interface OverlayPlan {
  /** 'chip': one key chip on the roof opening a popover; 'floating': today's legends in the corners. */
  legend: 'chip' | 'floating';
  /** 'chip': a camera reset chip on the roof; 'header': the header button only. */
  cameraReset: 'chip' | 'header';
  sunControls: OverlaySpot;
  startCard: OverlaySpot;
  panelInspect: OverlaySpot;
  demoBanner: OverlaySpot;
  mouseHint: boolean;
}

export function getOverlayPlan(layout: WorkspaceLayout): OverlayPlan {
  if (layout === 'sheet') {
    return {
      legend: 'chip',
      cameraReset: 'chip',
      sunControls: 'sheet',
      startCard: 'sheet',
      panelInspect: 'sheet',
      demoBanner: 'sheet',
      mouseHint: false,
    };
  }
  return {
    legend: 'floating',
    cameraReset: 'header',
    sunControls: 'canvas',
    startCard: 'canvas',
    panelInspect: 'canvas',
    demoBanner: 'canvas',
    mouseHint: true,
  };
}

/** How many chips sit on the roof in the sheet layout (Report B: at most two). */
export function countRoofChips(plan: OverlayPlan): number {
  return (plan.legend === 'chip' ? 1 : 0) + (plan.cameraReset === 'chip' ? 1 : 0);
}

/**
 * The sheet overlays the canvas and never resizes it. Instead the 3D picture is shifted up by half
 * the height the sheet covers at its resting (half) snap, so the scene centre sits in the middle of
 * the part left visible. The shift is the same at every snap: moving the sheet (or tapping a panel,
 * which settles it at peek) never slides the picture under the finger.
 */
export function sheetViewShiftPx(heights: SheetHeights): number {
  return Math.round(Math.max(0, heights.half) / 2);
}

/**
 * The part of the canvas a shifted picture is framed for: the canvas minus twice the shift, centred
 * on the shifted scene centre. Returns the vertical field of view and aspect ratio of that part, so a
 * roof framed with them fits above a half-height sheet. Without a shift it is the camera's own.
 */
export function visibleFrame(fovDeg: number, width: number, height: number, shiftPx: number): { fovDeg: number; aspect: number } {
  const visible = Math.max(1, height - 2 * Math.max(0, shiftPx));
  if (shiftPx <= 0 || height <= 0) return { fovDeg, aspect: width / Math.max(1, height) };
  const half = Math.atan(Math.tan((fovDeg * Math.PI) / 360) * (visible / height));
  return { fovDeg: (half * 360) / Math.PI, aspect: width / visible };
}

export type MenuKeyAction = { type: 'none' } | { type: 'close' } | { type: 'focus'; index: number };

/** Keyboard behaviour of the header menu: Escape closes, arrows move and wrap, Home and End jump. */
export function headerMenuKeyAction(key: string, current: number, count: number): MenuKeyAction {
  if (key === 'Escape') return { type: 'close' };
  if (count <= 0) return { type: 'none' };
  switch (key) {
    case 'ArrowDown':
      return { type: 'focus', index: current < 0 ? 0 : (current + 1) % count };
    case 'ArrowUp':
      return { type: 'focus', index: current < 0 ? count - 1 : (current - 1 + count) % count };
    case 'Home':
      return { type: 'focus', index: 0 };
    case 'End':
      return { type: 'focus', index: count - 1 };
    default:
      return { type: 'none' };
  }
}

/** A guide points at controls inside the sheet or above it, so a peeking sheet lifts to half. */
export function sheetSnapForGuide(current: SheetSnap): SheetSnap {
  return current === 'peek' ? 'half' : current;
}

/** Guide steps whose target only exists while the sheet's sun controls are open. */
export function guideNeedsSunControls(targetSelector: string | undefined): boolean {
  return !!targetSelector && /sun-simulation|viz-controls/.test(targetSelector);
}
