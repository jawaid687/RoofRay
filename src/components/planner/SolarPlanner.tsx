import { useEffect, useRef } from 'react';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { useSolarStore } from '../../store/useSolarStore';
import {
  getConsumptionText,
  getStepError,
  PLANNER_STEP_COUNT,
  PLANNER_STEPS,
  usePlannerStore,
} from '../../store/usePlannerStore';
import { useLanguage } from '../../i18n/useLanguage';
import { Disclosure } from '../ui/Disclosure';
import { useWideScreen } from '../ui/useWideScreen';
import { LocationPicker, SunSettings } from '../panels/LocationTimeCard';
import { BuildingDetails, BuildingPicker } from '../panels/BuildingInspector';
import { SolarAnalysisCard } from '../panels/SolarAnalysisCard';
import { EnergyDemandCard } from '../panels/EnergyDemandCard';
import { ArrayStatus, PanelConfigCard } from '../panels/PanelConfigCard';
import { GenerateButton, LayoutFeedback, OptimizationCard } from '../panels/OptimizationCard';
import { PlanSummary } from './PlanSummary';
import { usePreferencesStore } from '../../store/usePreferencesStore';

/** The planning inputs as three steps. All steps stay in the page so nothing typed is lost. */
export function SolarPlanner() {
  const { t } = useLanguage();
  const step = usePlannerStore((s) => s.step);
  const furthestStep = usePlannerStore((s) => s.furthestStep);
  const attemptedStep = usePlannerStore((s) => s.attemptedStep);
  const open = usePlannerStore((s) => s.open);
  const toggle = usePlannerStore((s) => s.toggle);
  const next = usePlannerStore((s) => s.next);
  const back = usePlannerStore((s) => s.back);
  const goTo = usePlannerStore((s) => s.goTo);
  const draft = usePlannerStore((s) => s.consumptionDraft);
  const hasBuilding = useSolarStore((s) => s.buildings.some((b) => b.id === s.selectedBuildingId));
  const monthly = useSolarStore((s) => s.monthlyConsumptionKWh);
  const layoutStatus = useSolarStore((s) => s.layoutStatus);
  const layoutError = useSolarStore((s) => s.layoutErrorMessage);
  const isWide = useWideScreen();
  const isSimple = usePreferencesStore((s) => s.uiMode === 'simple');

  const scrollRef = useRef<HTMLDivElement>(null);
  const headingRefs = useRef<(HTMLHeadingElement | null)[]>([]);
  const shownStep = useRef(step);

  // On a step change, start the new step at its top and move focus to its title
  useEffect(() => {
    if (shownStep.current === step) return;
    shownStep.current = step;
    scrollRef.current?.scrollTo({ top: 0 });
    headingRefs.current[step]?.focus({ preventScroll: true });
  }, [step]);

  // On narrow screens the result sits at the top of the step, so bring it into view when it changes
  useEffect(() => {
    if (!isWide && (layoutStatus === 'generated' || layoutError)) scrollRef.current?.scrollTo({ top: 0 });
  }, [layoutStatus, layoutError, isWide]);

  const steps = [t.planner.steps.location, t.planner.steps.energy, t.planner.steps.review];
  const consumptionText = getConsumptionText(draft, monthly);
  const buildingError =
    attemptedStep === PLANNER_STEPS.location && !hasBuilding ? t.planner.errors.building : null;

  const content = [
    <>
      <LocationPicker />
      <div className="border-t border-default pt-4">
        <BuildingPicker error={buildingError} />
      </div>
      {hasBuilding && (
        <div className="border-t border-default pt-4 space-y-2">
          <h3 className="text-xs font-semibold text-secondary">{t.planner.analysisTitle}</h3>
          <p className="text-xs text-muted">{t.planner.analysisHelp}</p>
          <SolarAnalysisCard />
        </div>
      )}
      {/* Hidden, not unmounted, in Simple view: values typed in Advanced stay */}
      <div hidden={isSimple}>
      <Disclosure
        title={t.planner.advancedSettings}
        open={open.location}
        onToggle={() => toggle('location')}
        keepMounted
      >
        <div className="space-y-4 pt-3">
          <p className="text-xs text-secondary">{t.planner.advancedLocationHint}</p>
          <SunSettings />
          <BuildingDetails />
        </div>
      </Disclosure>
      </div>
    </>,
    <EnergyDemandCard />,
    <>
      <PlanSummary />
      <PanelConfigCard />
      <OptimizationCard />
      <ArrayStatus />
    </>,
  ];

  return (
    <div data-testid="solar-planner" className="flex-1 min-h-0 flex flex-col">
      <nav aria-label={t.app.plannerTab} className="planner-nav shrink-0 px-4 pt-3 pb-2 border-b border-default">
        <p className="text-xs text-muted mb-2">
          {t.planner.stepOf.replace('{current}', String(step + 1)).replace('{total}', String(PLANNER_STEP_COUNT))}
        </p>
        <ol className="grid grid-cols-3 gap-2">
          {steps.map((meta, i) => {
            const current = i === step;
            const completed = !current && i < furthestStep && !getStepError(i, hasBuilding, consumptionText);
            return (
              <li key={i} className={`min-w-0 ${current ? 'is-current' : ''}`}>
                <button
                  type="button"
                  onClick={() => goTo(i)}
                  disabled={i > furthestStep}
                  aria-current={current ? 'step' : undefined}
                  className="w-full h-full flex flex-col gap-1.5 text-left disabled:cursor-default"
                >
                  <span
                    className={`block h-1 w-full rounded-full transition-colors ${
                      current ? 'bg-accent' : completed ? 'bg-success' : 'bg-surface-2'
                    }`}
                  />
                  <span
                    className={`flex items-start gap-1 text-xs leading-4 ${
                      current ? 'text-primary font-semibold' : 'text-muted'
                    }`}
                  >
                    {completed ? (
                      <>
                        <Check className="w-3.5 h-3.5 shrink-0 text-success" aria-hidden="true" />
                        <span className="sr-only">{t.planner.completed}: </span>
                      </>
                    ) : (
                      <span className="font-mono">{i + 1}.</span>
                    )}
                    <span className="planner-step-title min-w-0 break-words">{meta.title}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden p-4">
        {/* Narrow screens: the result scrolls with the step, so the pinned footer stays one row high */}
        {!isWide && step === PLANNER_STEPS.review && (
          <div className="[&>div]:mb-4">
            <LayoutFeedback />
          </div>
        )}
        {steps.map((meta, i) => (
          <section key={i} hidden={i !== step} data-step={i} aria-labelledby={`planner-step-${i}`}>
            <h2
              id={`planner-step-${i}`}
              ref={(el) => {
                headingRefs.current[i] = el;
              }}
              tabIndex={-1}
              className="text-base font-bold text-white focus:outline-none"
            >
              {meta.title}
            </h2>
            <p className="text-xs text-secondary mt-1 mb-4">{meta.description}</p>
            <div className="space-y-4">{content[i]}</div>
          </section>
        ))}
      </div>

      <div className="shrink-0 border-t border-default bg-bg p-3 max-lg:py-2 space-y-2.5">
        {isWide && step === PLANNER_STEPS.review && <LayoutFeedback />}
        <div className="flex gap-2">
          {step > 0 && (
            <button
              type="button"
              data-testid="planner-back"
              onClick={back}
              className="min-h-11 min-w-11 justify-center py-3 px-4 max-[359px]:px-3 rounded-xl border border-control text-sm font-semibold text-secondary hover:text-primary hover:bg-surface-1 transition-colors flex items-center gap-1.5"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span className="max-[359px]:sr-only">{t.planner.back}</span>
            </button>
          )}
          {step < PLANNER_STEPS.review ? (
            <button
              type="button"
              data-testid="planner-continue"
              onClick={next}
              className="flex-1 py-3 px-4 rounded-xl bg-accent hover:bg-amber-300 text-slate-950 text-sm font-bold flex items-center justify-center gap-2 transition-colors"
            >
              {t.planner.continue}
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          ) : (
            <GenerateButton />
          )}
        </div>
      </div>
    </div>
  );
}
