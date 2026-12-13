import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Building2, Check, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Sun, X, Zap } from 'lucide-react';
import { useGuidanceStore, START_CARD_STEP_COUNT } from '../../store/useGuidanceStore';
import { showPlannerStep, usePlannerStore } from '../../store/usePlannerStore';
import { useSolarStore } from '../../store/useSolarStore';
import { useLanguage } from '../../i18n/useLanguage';

// Each page of the introduction belongs to one Planner step, in the same order.
const PAGES = [
  { key: 'building', plannerStep: 'location', Icon: Building2 },
  { key: 'energy', plannerStep: 'energy', Icon: Zap },
  { key: 'solar', plannerStep: 'review', Icon: Sun },
] as const;

const SECONDARY =
  'rounded-lg border border-control bg-surface-2 text-primary hover:border-accent transition-colors';
const PRIMARY =
  'px-3.5 py-2 rounded-lg bg-accent hover:bg-amber-300 text-slate-950 text-xs font-bold flex items-center gap-1 transition-colors';

// The same breakpoint at which the workspace shows the 3D view beside the panel (Tailwind `lg`).
const WIDE_QUERY = '(min-width: 1024px)';

function useWideScreen() {
  const [isWide, setIsWide] = useState(() => window.matchMedia(WIDE_QUERY).matches);
  useEffect(() => {
    const query = window.matchMedia(WIDE_QUERY);
    const update = () => setIsWide(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return isWide;
}

/**
 * The one first-run introduction. It is not a dialog: nothing behind it is covered by a backdrop
 * and nothing has to be answered. On wide screens it sits in the top corner of the 3D view; on
 * narrow ones, where that view has no room, it takes a short strip under the header and the
 * explanations open on request.
 */
export function StartCard({ viewport }: { viewport: HTMLElement | null }) {
  const isWide = useWideScreen();
  const isOpen = useGuidanceStore((s) => s.isStartCardOpen);
  const index = useGuidanceStore((s) => s.startCardStep);
  const setIndex = useGuidanceStore((s) => s.setStartCardStep);
  const close = useGuidanceStore((s) => s.closeStartCard);
  const activeTab = useGuidanceStore((s) => s.activeSectionTab);
  const plannerStep = usePlannerStore((s) => s.step);
  // The demo and its closing banner have the screen to themselves.
  const isDemoShowing = useSolarStore((s) => s.isDemoPlaying || s.demoStep !== 0);
  const { t } = useLanguage();
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    if (!isOpen) setIsExpanded(false);
  }, [isOpen]);

  if (!isOpen || isDemoShowing) return null;

  const showPage = isWide || isExpanded;

  const copy = t.onboarding;
  const { key, plannerStep: plannerKey, Icon } = PAGES[index];
  const page = copy.steps[key];
  const isLast = index === START_CARD_STEP_COUNT - 1;
  const onStep = activeTab === 'planner' && plannerStep === index;
  const fill = (text: string) =>
    text
      .replace('{generate}', t.optimization.runOptimization)
      .replace('{yieldColours}', t.panelYield.title);
  const stepOf = t.planner.stepOf
    .replace('{current}', String(index + 1))
    .replace('{total}', String(START_CARD_STEP_COUNT));

  const startPlanning = () => {
    useGuidanceStore.getState().notifyTabChange('planner');
    close('completed');
  };

  const startButton = (
    <button type="button" id="start-card-start" onClick={startPlanning} className={PRIMARY}>
      {copy.start}
      <ChevronRight className="w-3.5 h-3.5" />
    </button>
  );

  const card = (
    <section
      id="start-card"
      aria-labelledby="start-card-title"
      tabIndex={-1}
      onKeyDown={(e) => {
        if (e.key === 'Escape') close('dismissed');
      }}
      className="start-card-enter shrink-0 flex flex-col max-h-[60vh] bg-surface-1 border-b border-strong lg:absolute lg:right-4 lg:top-14 lg:z-20 lg:w-[min(380px,calc(100%-18.5rem))] lg:max-h-[calc(100%-4.5rem)] lg:rounded-2xl lg:border lg:shadow-2xl"
    >
      <div className="flex items-start justify-between gap-3 px-4 pt-3 lg:px-5 lg:pt-4">
        <div>
          <h2 id="start-card-title" className="text-base font-bold text-white">
            {copy.title}
          </h2>
          <p className="text-xs text-muted mt-0.5">{showPage ? stepOf : copy.welcome}</p>
        </div>
        <button
          type="button"
          onClick={() => close('dismissed')}
          className="-mr-1 p-2 rounded-lg text-secondary hover:text-white hover:bg-surface-2 transition-colors"
          aria-label={copy.close}
          title={copy.close}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <ol className="grid grid-cols-3 gap-2 px-4 pt-2 lg:px-5">
        {PAGES.map((p, i) => (
          <li key={p.key}>
            <button
              type="button"
              onClick={() => {
                setIndex(i);
                setIsExpanded(true);
              }}
              aria-current={i === index ? 'step' : undefined}
              className={`w-full text-left text-xs py-1 ${
                i === index ? 'text-white font-semibold' : 'text-secondary hover:text-primary'
              }`}
            >
              <span className={`block h-1 rounded-full mb-1.5 ${i <= index ? 'bg-accent' : 'bg-surface-2'}`} />
              {i + 1}. {copy.steps[p.key].short}
            </button>
          </li>
        ))}
      </ol>

      {showPage && (
      <div id="start-card-page" className="min-h-0 overflow-y-auto px-4 py-3 lg:px-5 space-y-2.5" aria-live="polite">
        <h3 className="flex items-center gap-2 text-sm font-bold text-primary">
          <Icon className="w-4 h-4 text-accent shrink-0" />
          {page.title}
        </h3>
        <ul className="space-y-1.5 text-sm leading-relaxed text-secondary">
          {[page.choose, page.understand, page.result].map((line) => (
            <li key={line} className="flex gap-2">
              <span aria-hidden="true" className="mt-2 w-1 h-1 rounded-full bg-accent shrink-0" />
              <span>{fill(line)}</span>
            </li>
          ))}
        </ul>
        <button
          type="button"
          id="start-card-show-step"
          onClick={() => {
            showPlannerStep(index);
            // On a narrow screen, fold away so the step just opened can be seen.
            setIsExpanded(false);
          }}
          aria-disabled={onStep}
          className={`w-full px-3 py-2 text-xs font-semibold flex items-center justify-center gap-1.5 ${
            onStep ? 'rounded-lg border border-default text-success cursor-default' : SECONDARY
          }`}
        >
          {onStep && <Check className="w-3.5 h-3.5 shrink-0" />}
          <span>{onStep ? copy.onStep : copy.openStep.replace('{step}', t.planner.steps[plannerKey].title)}</span>
        </button>
      </div>
      )}

      <div className="shrink-0 border-t border-default px-4 py-2.5 lg:px-5 space-y-2">
        {showPage && (
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              id="start-card-skip"
              onClick={() => close('dismissed')}
              className="py-2 text-xs text-secondary hover:text-white underline underline-offset-4"
            >
              {copy.skip}
            </button>
            <div className="flex items-center gap-2">
              {index > 0 && (
                <button
                  type="button"
                  id="start-card-back"
                  onClick={() => setIndex(index - 1)}
                  className={`px-3 py-2 text-xs font-semibold flex items-center gap-1 ${SECONDARY}`}
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  {t.planner.back}
                </button>
              )}
              {!isLast && (
                <button
                  type="button"
                  id="start-card-next"
                  onClick={() => setIndex(index + 1)}
                  className={isWide ? PRIMARY : `px-3 py-2 text-xs font-semibold flex items-center gap-1 ${SECONDARY}`}
                >
                  {t.tourUI.next}
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              )}
              {isWide && isLast && startButton}
            </div>
          </div>
        )}
        {!isWide && (
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              id="start-card-toggle"
              onClick={() => setIsExpanded(!isExpanded)}
              aria-expanded={isExpanded}
              aria-controls={isExpanded ? 'start-card-page' : undefined}
              className={`px-3 py-2 text-xs font-semibold flex items-center gap-1 ${SECONDARY}`}
            >
              {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              {isExpanded ? copy.hideSteps : copy.showSteps}
            </button>
            {startButton}
          </div>
        )}
        {showPage && <p className="text-xs text-muted">{copy.reopenHint}</p>}
      </div>
    </section>
  );

  return isWide && viewport ? createPortal(card, viewport) : card;
}
