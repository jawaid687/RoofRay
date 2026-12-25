import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { X } from 'lucide-react';
import { useLanguage } from '../i18n/useLanguage';
import { FOCUSABLE_SELECTOR, nextTrapIndex } from '../hooks/dialogFocus';
import { Button, IconButton } from '../components/ui/primitives/Button';
import { useSolarStore } from '../store/useSolarStore';
import { useReportStore } from '../store/useReportStore';
import { useBuildingSwitch } from '../store/useBuildingSwitch';
import { useTourStore } from './tourStore';
import { TOURS } from './tourSteps';
import { findVisible, resolveTarget, visibleBox } from './tourTarget';
import { EDGE, placeTour } from './tourPosition';

const CARD_WIDTH = 340;
/** The one bounded wait: long enough for a lazy panel to appear before the card settles without it. */
const SETTLE_MS = 600;

const viewportSize = () => ({
  width: document.documentElement.clientWidth,
  height: window.visualViewport?.height ?? window.innerHeight,
});

/**
 * The spotlight and its card. It never presses anything: it only points, and lets the person use the
 * highlighted element on steps marked interactive. Steps aside while a real dialog is open.
 */
export default function TourOverlay() {
  const tourId = useTourStore((s) => s.tour);
  const index = useTourStore((s) => s.index);
  const reportOpen = useReportStore((s) => s.isReportOpen);
  const switchPending = useBuildingSwitch((s) => s.pending !== null);
  const demoShowing = useSolarStore((s) => s.isDemoPlaying || s.demoStep !== 0);
  const { t } = useLanguage();

  const step = tourId ? TOURS[tourId][index] : null;
  const total = tourId ? TOURS[tourId].length : 0;
  const paused = reportOpen || switchPending;

  const cardRef = useRef<HTMLDivElement>(null);
  const primaryRef = useRef<HTMLButtonElement>(null);
  const [view, setView] = useState<{ stepId: string; place: ReturnType<typeof placeTour>; pending: boolean } | null>(null);
  const ready = !!step && view?.stepId === step.id;

  // The demo takes the screen over.
  useEffect(() => {
    if (demoShowing) useTourStore.getState().interrupt();
  }, [demoShowing]);

  // Focus returns to whatever opened the tour, or to Help when that has gone (the invitation).
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    return () => {
      const back = opener && opener !== document.body && opener.isConnected ? opener : findVisible('[data-tour="help"]');
      back?.focus({ preventScroll: true });
    };
  }, []);

  useLayoutEffect(() => (paused ? undefined : step?.prepare?.()), [step, paused]);

  // Measure on entry, then only when something moves: no polling.
  useEffect(() => {
    if (!step || paused) return;
    let frame = 0;
    let scrolled: Element | null = null;
    let settled = false;
    const sizes = new ResizeObserver(() => schedule());
    const measure = () => {
      frame = 0;
      const { element, pending } = resolveTarget(step);
      if (pending && !settled) return;
      if (element && element !== scrolled) {
        scrolled = element;
        sizes.observe(element);
        element.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
      const height = cardRef.current?.offsetHeight || 200;
      const place = placeTour(element ? visibleBox(element, step.coveredBy) : null, { width: CARD_WIDTH, height }, viewportSize(), step.placement);
      setView((old) => {
        const next = { stepId: step.id, place, pending };
        return old && JSON.stringify(old) === JSON.stringify(next) ? old : next;
      });
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    const timer = setTimeout(() => {
      settled = true;
      schedule();
    }, SETTLE_MS);

    const changes = new MutationObserver((records) => {
      if (records.some((r) => !(r.target as Element).closest?.('#tour-layer'))) schedule();
    });
    changes.observe(document.body, { childList: true, subtree: true });
    if (cardRef.current) sizes.observe(cardRef.current);
    const events: [EventTarget, string][] = [
      [window, 'resize'],
      [window, 'scroll'],
      [document, 'transitionend'],
    ];
    if (window.visualViewport) events.push([window.visualViewport, 'resize']);
    events.forEach(([on, name]) => on.addEventListener(name, schedule, true));
    schedule();

    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      changes.disconnect();
      sizes.disconnect();
      events.forEach(([on, name]) => on.removeEventListener(name, schedule, true));
    };
  }, [step, paused]);

  // Keyboard: focus starts on the main action, Tab stays in the tour, Escape leaves it.
  useEffect(() => {
    if (!step || paused || !ready) return;
    const card = cardRef.current;
    if (card && !card.contains(document.activeElement)) primaryRef.current?.focus({ preventScroll: true });
  }, [step, paused, ready]);

  const onKeyDown = useCallback(
    (e: KeyboardEvent) => {
      const card = cardRef.current;
      if (!card || !step) return;
      const { skip, next, previous } = useTourStore.getState();
      const inCard = card.contains(document.activeElement);
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        skip();
      } else if (inCard && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
        e.preventDefault();
        if (e.key === 'ArrowRight') next(total);
        else previous();
      } else if (e.key === 'Tab') {
        const target = step.interactive ? resolveTarget(step).element : null;
        const items = [card, target].flatMap((root) =>
          root ? Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter((el) => el.getClientRects().length > 0) : [],
        );
        const current = items.indexOf(document.activeElement as HTMLElement);
        const to = nextTrapIndex(items.length, current, e.shiftKey) ?? current + (e.shiftKey ? -1 : 1);
        e.preventDefault();
        items[to]?.focus();
      }
    },
    [step, total],
  );
  useEffect(() => {
    if (!step || paused) return;
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [step, paused, onKeyDown]);

  if (!step || paused) return null;

  const copy = t.tour.steps[step.id];
  const touch = window.matchMedia('(pointer: coarse)').matches;
  const body = (ready && view!.pending && copy.pendingBody) || (touch && copy.touchBody) || copy.body;
  const last = index === total - 1;
  // While the next step is being measured the card and highlight stay put, so they can glide across.
  const placed = view?.place ?? null;
  const spot = placed?.spot ?? null;
  const viewport = viewportSize();

  const cardStyle: CSSProperties = placed
    ? {
        left: placed.card.left,
        width: placed.card.width,
        maxHeight: viewport.height - 2 * EDGE,
        ...(placed.docked === 'bottom'
          ? { bottom: `calc(${EDGE}px + env(safe-area-inset-bottom))` }
          : placed.docked === 'top'
            ? { top: `calc(${EDGE}px + env(safe-area-inset-top))` }
            : { top: placed.card.top }),
      }
    : { left: EDGE, top: EDGE, width: Math.min(CARD_WIDTH, viewport.width - 2 * EDGE), visibility: 'hidden' };

  // Four panes catch the pointer around the highlight; a fifth covers it unless the step is interactive.
  const panes: CSSProperties[] = !spot
    ? [{ inset: 0 }]
    : [
        { left: 0, right: 0, top: 0, height: spot.top },
        { left: 0, right: 0, top: spot.top + spot.height, bottom: 0 },
        { left: 0, width: spot.left, top: spot.top, height: spot.height },
        { left: spot.left + spot.width, right: 0, top: spot.top, height: spot.height },
        ...(step.interactive ? [] : [{ left: spot.left, top: spot.top, width: spot.width, height: spot.height }]),
      ];
  const motion = 'transition-[left,top,width,height] duration-200 ease-out motion-reduce:transition-none';

  return (
    <div id="tour-layer" className="fixed inset-0 z-[48] pointer-events-none">
      {panes.map((style, i) => (
        <div key={i} aria-hidden="true" className="fixed pointer-events-auto" style={style} />
      ))}
      <div
        id="tour-spotlight"
        aria-hidden="true"
        className={`fixed rounded-xl ${motion}`}
        style={{
          ...(spot ?? { left: viewport.width / 2, top: viewport.height / 2, width: 0, height: 0 }),
          boxShadow: '0 0 0 200vmax var(--spotlight-scrim)',
        }}
      />
      <div
        id="tour-card"
        ref={cardRef}
        role="dialog"
        aria-modal={step.interactive ? undefined : true}
        aria-labelledby="tour-title"
        aria-describedby="tour-body"
        style={cardStyle}
        className={`fixed flex flex-col overflow-y-auto pointer-events-auto rounded-xl border border-default bg-surface-1 p-4 shadow-2xl ${motion}`}
      >
        <div className="flex items-start justify-between gap-3">
          <div aria-live="polite" aria-atomic="true" className="min-w-0 space-y-1.5">
            <h2 id="tour-title" className="text-base font-semibold text-primary">
              {copy.title}
            </h2>
            <p id="tour-body" className="text-sm leading-relaxed text-secondary">
              {body}
            </p>
            <p id="tour-progress" className="text-xs text-muted tabular-nums">
              {t.tour.progress.replace('{current}', String(index + 1)).replace('{total}', String(total))}
            </p>
          </div>
          <IconButton
            id="tour-close"
            label={t.tour.close}
            icon={<X className="w-4 h-4" aria-hidden="true" />}
            onClick={() => useTourStore.getState().skip()}
            className="-mr-1.5 -mt-1.5 shrink-0"
          />
        </div>
        <div className="mt-3 flex items-center justify-between gap-2">
          {last ? (
            <span />
          ) : (
            <Button id="tour-skip" variant="ghost" size="md" onClick={() => useTourStore.getState().skip()} className="-ml-2 !font-medium">
              {t.tour.skip}
            </Button>
          )}
          <div className="flex items-center gap-2">
            {index > 0 && (
              <Button id="tour-previous" onClick={() => useTourStore.getState().previous()}>
                {t.tour.previous}
              </Button>
            )}
            <Button id="tour-next" ref={primaryRef} variant="primary" onClick={() => useTourStore.getState().next(total)}>
              {last ? t.tour.finish : t.tour.next}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
