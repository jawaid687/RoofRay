import React, { useEffect, useRef, useState } from 'react';
import {
  SheetSnap,
  clampSheetHeight,
  cycleSheetSnap,
  getSheetHeights,
  settleSheet,
  stepSheetSnap,
} from './sheetSnap';

interface SheetProps {
  snap: SheetSnap;
  onSnapChange: (snap: SheetSnap) => void;
  /** The title row, part of the drag area. */
  title: React.ReactNode;
  /** Id given to the title, which names the sheet. */
  titleId: string;
  /** Accessible name of the handle button, already translated (e.g. "Resize panel"). */
  handleLabel: string;
  children: React.ReactNode;
  /** Optional control beside the title, inside the drag row (a tap still reaches it as a click). */
  titleAction?: React.ReactNode;
  /** Title read but not shown; the action shares the handle's row, leaving the body more room. */
  compactTitle?: boolean;
  /** Optional row pinned under the body, above the safe area (e.g. the step's primary button). */
  footer?: React.ReactNode;
  /** false: the body does not scroll itself; its children (a flex column) manage their own scrolling. */
  scrollBody?: boolean;
  /** Height of the app header in px; the full snap stops below it. Defaults to --header-height (56 px). */
  headerHeight?: number;
  /** Peek height in px (default SHEET_PEEK_PX). */
  peekHeight?: number;
  /**
   * 'inline': no sheet at all. The wrapper and body become display: contents, so the children lay out
   * in the parent as if the sheet were not there, while staying at the same place in the React tree
   * (switching mode never remounts them). Used for the side layout (U4).
   */
  mode?: 'sheet' | 'inline';
  id?: string;
  className?: string;
}

/** Movement (px) after which a press on the handle counts as a drag, not a click. */
const DRAG_SLOP_PX = 6;

export function useViewportHeight() {
  const [height, setHeight] = useState(() => (typeof window === 'undefined' ? 844 : window.innerHeight));
  useEffect(() => {
    const onResize = () => setHeight(window.innerHeight);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return height;
}

/**
 * Phone bottom sheet with three heights: peek, half and full. Only the handle and the title row
 * drag it (pointer events, so mouse, pen and touch behave alike); the body scrolls normally and
 * the 3D view behind never moves it. The handle is also a button: a press cycles the heights and
 * ArrowUp / ArrowDown step them. The phone and portrait-tablet workspace (U4) mounts it.
 */
export function Sheet({
  snap,
  onSnapChange,
  title,
  titleId,
  titleAction,
  compactTitle = false,
  handleLabel,
  children,
  footer,
  scrollBody = true,
  headerHeight = 56,
  peekHeight,
  mode = 'sheet',
  id,
  className = '',
}: SheetProps) {
  const heights = getSheetHeights(useViewportHeight(), headerHeight, peekHeight);
  const [dragHeight, setDragHeight] = useState<number | null>(null);
  const drag = useRef<{ pointerId: number; startY: number; lastY: number; lastT: number; velocity: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
  const areaRef = useRef<HTMLDivElement>(null);
  const stopListening = useRef<(() => void) | null>(null);
  // Window listeners read the current snap and heights, not the ones of the render that started the drag
  const latest = useRef({ heights, snap, onSnapChange });
  latest.current = { heights, snap, onSnapChange };

  useEffect(() => () => stopListening.current?.(), []);

  const onMove = (e: PointerEvent) => {
    const d = drag.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const delta = d.startY - e.clientY; // up = positive
    if (!d.moved && Math.abs(delta) < DRAG_SLOP_PX) return;
    if (!d.moved) {
      d.moved = true;
      // Capture only once it is a drag, so a plain tap still reaches the handle button as a click
      try {
        areaRef.current?.setPointerCapture(e.pointerId);
      } catch {
        // the pointer may already be gone
      }
    }
    const dt = e.timeStamp - d.lastT;
    if (dt > 0) d.velocity = (d.lastY - e.clientY) / dt;
    d.lastY = e.clientY;
    d.lastT = e.timeStamp;
    const { heights: h, snap: s } = latest.current;
    setDragHeight(clampSheetHeight(h, h[s] + delta));
  };

  const endDrag = (e: PointerEvent, cancelled: boolean) => {
    const d = drag.current;
    if (!d || d.pointerId !== e.pointerId) return;
    drag.current = null;
    stopListening.current?.();
    const area = areaRef.current;
    if (area?.hasPointerCapture(e.pointerId)) area.releasePointerCapture(e.pointerId);
    setDragHeight(null);
    if (!d.moved) return;
    suppressClick.current = true;
    // A pause before release is not a flick
    const velocity = e.timeStamp - d.lastT > 100 ? 0 : d.velocity;
    const { heights: h, snap: s, onSnapChange: change } = latest.current;
    const next = cancelled ? s : settleSheet(h, s, d.startY - e.clientY, velocity);
    if (next !== s) change(next);
  };

  // Moves are followed on the window, so a quick mouse drag that leaves the handle row before the
  // slop is reached still drags (touch pointers stay with their target anyway).
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!e.isPrimary) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    suppressClick.current = false;
    stopListening.current?.();
    drag.current = { pointerId: e.pointerId, startY: e.clientY, lastY: e.clientY, lastT: e.timeStamp, velocity: 0, moved: false };
    const up = (ev: PointerEvent) => endDrag(ev, false);
    const cancel = (ev: PointerEvent) => endDrag(ev, true);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
    stopListening.current = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
      stopListening.current = null;
    };
  };

  const onHandleClick = () => {
    if (suppressClick.current) {
      suppressClick.current = false;
      return;
    }
    onSnapChange(cycleSheetSnap(snap));
  };

  const onHandleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    onSnapChange(stepSheetSnap(snap, e.key === 'ArrowUp' ? 1 : -1));
  };

  const height = dragHeight ?? heights[snap];
  const inline = mode === 'inline';

  return (
    <section
      id={inline ? undefined : id}
      aria-labelledby={inline ? undefined : titleId}
      data-snap={inline ? undefined : snap}
      style={inline ? undefined : {
        // Peek adds the home-indicator inset, which the spacer below would otherwise take from the content
        height: snap === 'peek' && dragHeight === null ? `calc(${height}px + env(safe-area-inset-bottom))` : height,
      }}
      className={
        inline
          ? 'contents'
          : `fixed inset-x-0 bottom-0 z-40 flex flex-col rounded-t-2xl border-t border-default bg-surface-1 shadow-2xl ${
              dragHeight === null ? 'motion-safe:transition-[height] motion-safe:duration-200 motion-safe:ease-out' : ''
            } ${className}`
      }
    >
      {/* Drag area: handle and title row. touch-action none keeps the browser from scrolling the page. */}
      {!inline && (
      <div
        ref={areaRef}
        className="relative shrink-0 touch-none select-none px-4 pb-2"
        onPointerDown={onPointerDown}
      >
        <button
          type="button"
          aria-label={handleLabel}
          aria-expanded={snap !== 'peek'}
          aria-controls={id ? `${id}-body` : undefined}
          onClick={onHandleClick}
          onKeyDown={onHandleKeyDown}
          className="mx-auto flex h-6 w-16 min-h-[2.75rem] items-center justify-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
        >
          <span aria-hidden="true" className="block h-1.5 w-10 rounded-full bg-surface-2 border border-strong" />
        </button>
        <div className={compactTitle ? 'absolute right-3 top-0' : 'flex items-center justify-between gap-2'}>
          <div id={titleId} className={compactTitle ? 'sr-only' : 'min-w-0 flex-1 text-sm font-semibold text-primary'}>
            {title}
          </div>
          {titleAction}
        </div>
      </div>
      )}

      <div
        id={id && !inline ? `${id}-body` : undefined}
        data-sheet-body
        className={
          inline ? 'contents' : scrollBody ? 'flex-1 min-h-0 overflow-y-auto overscroll-contain px-4' : 'flex-1 min-h-0 flex flex-col overflow-hidden'
        }
      >
        {children}
      </div>

      {inline ? null : footer ? (
        <div className="shrink-0 px-4 pt-2" style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}>
          {footer}
        </div>
      ) : (
        <div aria-hidden="true" className="shrink-0" style={{ height: 'env(safe-area-inset-bottom)' }} />
      )}
    </section>
  );
}
