import { useEffect, useRef } from 'react';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { useSolarStore } from '../../store/useSolarStore';
import { useChosen } from '../../store/usePlanChoices';
import {
  getConsumptionText,
  getStepError,
  PLANNER_STEPS,
  usePlannerStore,
} from '../../store/usePlannerStore';
import { useLanguage } from '../../i18n/useLanguage';
import { Disclosure } from '../ui/Disclosure';
import { useWideScreen } from '../ui/useWideScreen';
import { CustomCoordinates, LocationPicker } from '../panels/LocationTimeCard';
import { BuildingPicker } from '../panels/BuildingInspector';
import { RoofCheck } from './RoofCheck';
import { EnergyDemandCard } from '../panels/EnergyDemandCard';
import { GenerateButton, LayoutFeedback, OptimizationCard } from '../panels/OptimizationCard';

/** The planning inputs as two steps. All steps stay in the page so nothing typed is lost. */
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
  const chosen = useChosen();
  const hasBuilding = useSolarStore((s) => s.buildings.some((b) => b.id === s.selectedBuildingId)) && chosen.ready;
  const monthly = useSolarStore((s) => s.monthlyConsumptionKWh);
  const layoutStatus = useSolarStore((s) => s.layoutStatus);
  const layoutError = useSolarStore((s) => s.layoutErrorMessage);
  const isWide = useWideScreen();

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

  const steps = [t.planner.steps.location, t.planner.steps.energy];
  const consumptionText = getConsumptionText(draft, monthly);
  const buildingError =
    attemptedStep === PLANNER_STEPS.location && !hasBuilding ? t.planner.errors.building : null;

  const content = [
    <>
      <LocationPicker />
      <div className="border-t border-default pt-4">
        <BuildingPicker error={buildingError} />
      </div>
      {!chosen.ready && <p className="text-center text-sm text-primary">{t.visual.chooseBoth}</p>}
      <RoofCheck />
      <Disclosure title={t.locationTime.customCoordinates} open={open.location} onToggle={() => toggle('location')} keepMounted>
        <CustomCoordinates />
      </Disclosure>
    </>,
    <>
      <EnergyDemandCard />
      <OptimizationCard />
    </>,
  ];

  return (
    <div data-testid="solar-planner" data-tour="planner" className="flex-1 min-h-0 flex flex-col">
      <nav aria-label={t.app.plannerTab} className="planner-nav shrink-0 px-4 pt-3 pb-2 border-b border-default">
        <ol className="grid grid-cols-2 gap-2">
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
        {!isWide && step === PLANNER_STEPS.energy && (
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
              className="sr-only"
            >
              {meta.title}
            </h2>
            <div className="space-y-4">{content[i]}</div>
          </section>
        ))}
      </div>

      <div className="shrink-0 border-t border-default bg-bg p-3 max-lg:py-2 space-y-2.5">
        {isWide && step === PLANNER_STEPS.energy && <LayoutFeedback />}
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
          {step < PLANNER_STEPS.energy ? (
            <button
              type="button"
              data-testid="planner-continue"
              onClick={next}
              disabled={step === PLANNER_STEPS.location && !chosen.ready}
              className="flex-1 py-3 px-4 rounded-xl bg-action hover:bg-action-hover text-onaction text-sm font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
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
