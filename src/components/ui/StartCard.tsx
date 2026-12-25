import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Building2, Check, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Sun, X, Zap } from 'lucide-react';
import { useGuidanceStore, START_CARD_STEP_COUNT } from '../../store/useGuidanceStore';
import { PLANNER_STEPS, showPlannerStep, usePlannerStore } from '../../store/usePlannerStore';
import { useSolarStore } from '../../store/useSolarStore';
import { useLanguage } from '../../i18n/useLanguage';
import { useWideScreen } from './useWideScreen';

// Each page of the introduction belongs to one Planner step, in the same order.
const PAGES = [
  { key: 'building', plannerStep: 'location', Icon: Building2 },
  { key: 'energy', plannerStep: 'energy', Icon: Zap },
  { key: 'solar', plannerStep: 'energy', Icon: Sun },
] as const;

const SECONDARY =
  'rounded-lg border border-control bg-surface-2 text-primary hover:border-accent transition-colors';
const PRIMARY =
  'px-3.5 py-2 rounded-lg bg-accent hover:bg-amber-300 text-slate-950 text-xs font-bold flex items-center gap-1 transition-colors';

/**
 * The one first-run introduction. It is not a dialog: nothing behind it is covered by a backdrop
 * and nothing has to be answered. It floats over the 3D view, so it takes no height from the view or
 * the Planner. On narrow screens it is a two-row strip and the explanations open on request.
 * In the U4 phone and portrait-tablet layout (placement "sheet") the strip sits at the top of the
 * bottom sheet, so it never covers the roof.
 */
export function StartCard({ viewport = null, placement = 'canvas' }: { viewport?: HTMLElement | null; placement?: 'canvas' | 'sheet' }) {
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

  const showPage = isExpanded;

  const copy = t.onboarding;
  const { key, plannerStep: plannerKey, Icon } = PAGES[index];
  const page = copy.steps[key];
  const isLast = index === START_CARD_STEP_COUNT - 1;
  const onStep = activeTab === 'planner' && plannerStep === PLANNER_STEPS[plannerKey];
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

  const pager = (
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
  );

  const reopenHint = <p className="text-xs text-muted">{copy.reopenHint}</p>;

  const card = (
    <section
      id="start-card"
      aria-labelledby="start-card-title"
      tabIndex={-1}
      onKeyDown={(e) => {
        if (e.key === 'Escape') close('dismissed');
      }}
      className={
        placement === 'sheet'
          ? 'start-card-enter relative shrink-0 mb-2 flex flex-col bg-surface-2/60 border border-strong rounded-xl max-h-[min(45dvh,22rem)]'
          : 'start-card-enter absolute flex flex-col bg-surface-1 border-strong max-lg:top-2 max-lg:left-2 max-lg:right-2 max-lg:z-20 max-lg:max-w-md max-lg:max-h-[calc(100%-4rem)] max-lg:rounded-xl max-lg:border max-lg:shadow-2xl lg:right-4 lg:top-14 lg:z-20 lg:w-[min(380px,calc(100%-18.5rem))] lg:max-h-[calc(100%-4.5rem)] lg:rounded-2xl lg:border lg:shadow-2xl'
      }
    >
      <div className="shrink-0 flex items-start justify-between gap-3 px-4 pt-3 max-lg:items-center max-lg:px-3 max-lg:pt-1 lg:px-5 lg:pt-4">
        <div>
          <h2 id="start-card-title" className="text-base max-lg:text-sm font-bold text-white">
            {copy.title}
          </h2>
          <p className="text-xs text-muted mt-0.5 max-lg:hidden">{showPage ? stepOf : copy.welcome}</p>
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

      {/* Narrow screens scroll the explanations inside the bounded card; wide ones keep the old flow */}
      {showPage && (
      <div id="start-card-body" className="min-h-0 overflow-y-auto lg:contents">
      <ol className="grid grid-cols-3 gap-2 px-4 pt-2 max-lg:px-3 lg:px-5 max-[359px]:hidden">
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

      <div id="start-card-page" className="min-h-0 overflow-y-auto px-4 py-3 max-lg:px-3 max-lg:py-2 lg:px-5 space-y-2.5" aria-live="polite">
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

      {!isWide && (
        <div className="px-3 pb-2 space-y-2">
          {pager}
          {reopenHint}
        </div>
      )}
      </div>
      )}

      <div className="shrink-0 border-t border-default px-4 py-2.5 max-lg:px-3 max-lg:py-1.5 lg:px-5 space-y-2">
        {isWide && showPage && pager}
        {(!isWide || !showPage) && (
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
        {isWide && showPage && reopenHint}
      </div>
    </section>
  );

  if (placement === 'sheet') return card;
  return viewport ? createPortal(card, viewport) : null;
}
