import { ReactNode, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import type { FocusEvent, PointerEvent } from 'react';

interface Tip {
  x: number;
  y: number;
  content: ReactNode;
}

const WIDTH = 220;

/** A card that follows the mouse, and opens on tap or keyboard focus. */
export function useTip() {
  const [tip, setTip] = useState<Tip | null>(null);

  useEffect(() => {
    if (!tip) return;
    const close = () => setTip(null);
    const outside = (e: Event) => {
      if (!(e.target as Element).closest?.('[data-tip]')) close();
    };
    const key = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('pointerdown', outside);
    window.addEventListener('scroll', close, true);
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('pointerdown', outside);
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('keydown', key);
    };
  }, [tip]);

  const bind = (content: ReactNode) => {
    const at = (e: PointerEvent) => setTip({ x: e.clientX, y: e.clientY, content });
    return {
      'data-tip': true,
      tabIndex: 0,
      onPointerMove: at,
      onPointerDown: at,
      onPointerLeave: (e: PointerEvent) => {
        if (e.pointerType === 'mouse') setTip(null);
      },
      onFocus: (e: FocusEvent) => {
        const r = e.currentTarget.getBoundingClientRect();
        setTip({ x: r.left + r.width / 2, y: r.top, content });
      },
      onBlur: () => setTip(null),
    };
  };

  const node =
    tip &&
    createPortal(
      <div
        role="tooltip"
        data-testid="chart-tip"
        className="fixed z-[100] pointer-events-none rounded-lg border border-strong bg-surface-2 px-3 py-2 text-xs text-primary shadow-xl whitespace-pre-line break-words"
        style={{
          width: 'max-content',
          maxWidth: WIDTH,
          left: Math.max(8, Math.min(tip.x - WIDTH / 2, window.innerWidth - WIDTH - 8)),
          ...(tip.y > 140 ? { bottom: window.innerHeight - tip.y + 14 } : { top: tip.y + 18 }),
        }}
      >
        {tip.content}
      </div>,
      document.body
    );

  return { bind, node };
}
