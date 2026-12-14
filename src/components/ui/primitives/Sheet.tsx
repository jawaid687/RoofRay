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
  /** Optional row pinned under the body, above the safe area (e.g. the step's primary button). */
  footer?: React.ReactNode;
  /** Height of the app header in px; the full snap stops below it. Defaults to --header-height (56 px). */
  headerHeight?: number;
  id?: string;
  className?: string;
}

/** Movement (px) after which a press on the handle counts as a drag, not a click. */
const DRAG_SLOP_PX = 6;

function useViewportHeight() {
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
 * ArrowUp / ArrowDown step them. Not mounted yet: the mobile layout (U4) places it.
 */
export function Sheet({
  snap,
  onSnapChange,
  title,
  titleId,
  handleLabel,
  children,
  footer,
  headerHeight = 56,
  id,
  className = '',
}: SheetProps) {
  const heights = getSheetHeights(useViewportHeight(), headerHeight);
  const [dragHeight, setDragHeight] = useState<number | null>(null);
  const drag = useRef<{ pointerId: number; startY: number; lastY: number; lastT: number; velocity: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    suppressClick.current = false;
    drag.current = { pointerId: e.pointerId, startY: e.clientY, lastY: e.clientY, lastT: e.timeStamp, velocity: 0, moved: false };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const delta = d.startY - e.clientY; // up = positive
    if (!d.moved && Math.abs(delta) < DRAG_SLOP_PX) return;
    if (!d.moved) {
      d.moved = true;
      // Capture only once it is a drag, so a plain tap still reaches the handle button as a click
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    const dt = e.timeStamp - d.lastT;
    if (dt > 0) d.velocity = (d.lastY - e.clientY) / dt;
    d.lastY = e.clientY;
    d.lastT = e.timeStamp;
    setDragHeight(clampSheetHeight(heights, heights[snap] + delta));
  };

  const endDrag = (e: React.PointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const d = drag.current;
    if (!d || d.pointerId !== e.pointerId) return;
    drag.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    setDragHeight(null);
    if (!d.moved) return;
    suppressClick.current = true;
    // A pause before release is not a flick
    const velocity = e.timeStamp - d.lastT > 100 ? 0 : d.velocity;
    const next = cancelled ? snap : settleSheet(heights, snap, d.startY - e.clientY, velocity);
    if (next !== snap) onSnapChange(next);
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

  return (
    <section
      id={id}
      aria-labelledby={titleId}
      data-snap={snap}
      style={{ height }}
      className={`fixed inset-x-0 bottom-0 z-40 flex flex-col rounded-t-2xl border-t border-default bg-surface-1 shadow-2xl ${
        dragHeight === null ? 'motion-safe:transition-[height] motion-safe:duration-200 motion-safe:ease-out' : ''
      } ${className}`}
    >
      {/* Drag area: handle and title row. touch-action none keeps the browser from scrolling the page. */}
      <div
        className="shrink-0 touch-none select-none px-4 pb-2"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(e) => endDrag(e, false)}
        onPointerCancel={(e) => endDrag(e, true)}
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
        <div id={titleId} className="text-sm font-semibold text-primary">
          {title}
        </div>
      </div>

      <div id={id ? `${id}-body` : undefined} data-sheet-body className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4">
        {children}
      </div>

      <div className="shrink-0 px-4 pt-2" style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}>
        {footer}
      </div>
    </section>
  );
}
