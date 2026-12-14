import { useEffect, useRef } from 'react';
import { ArrowLeft, ArrowRight, FileText, Sparkles } from 'lucide-react';
import { useSolarStore } from '../../store/useSolarStore';
import { useReportStore } from '../../store/useReportStore';
import { useGuidanceStore } from '../../store/useGuidanceStore';
import { hasCustomSettings, shownSimpleStep, SIMPLE_STEPS, simpleStepLimit, useSimpleFlowStore } from '../../store/simpleFlow';
import { switchUiMode } from '../../store/uiMode';
import { useLanguage } from '../../i18n/useLanguage';
import { localizeStoreMessage } from '../../i18n/localize';
import { PANEL_TYPES } from '../../data/panelTypes';
import { getYieldBasisNote } from '../../calculations/yieldModel';
import { formatMoney, lifetimeBreakdown, paybackTimeline } from '../../utils/economicsView';
import { PaybackChart } from '../economics/PaybackChart';
import { LocationPicker } from '../panels/LocationTimeCard';
import { BuildingPicker } from '../panels/BuildingInspector';
import { EnergyDemandCard } from '../panels/EnergyDemandCard';
import { GenerateButton, LayoutFeedback } from '../panels/OptimizationCard';

const PRIMARY = 'flex-1 min-h-11 py-3 px-4 rounded-xl bg-accent hover:bg-amber-300 text-slate-950 text-sm font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed';
const SECONDARY = 'min-h-11 py-3 px-4 rounded-xl border border-control text-sm font-semibold text-secondary hover:text-primary hover:bg-surface-1 transition-colors flex items-center justify-center gap-2';

/** Simple Mode's Discover → Analyze → Design → Understand, built from the planner's own data. */
export function SimpleFlow() {
  const { t } = useLanguage();
  const copy = t.simple;
  const building = useSolarStore((s) => s.buildings.find((b) => b.id === s.selectedBuildingId));
  const analysisStatus = useSolarStore((s) => s.analysisStatus);
  const progress = useSolarStore((s) => s.analysisProgress);
  const analysisError = useSolarStore((s) => s.analysisErrorMessage);
  const analysis = useSolarStore((s) => s.annualAnalysisResult);
  const runAnalysis = useSolarStore((s) => s.runAnalysisForSelectedBuilding);
  const placedPanels = useSolarStore((s) => s.placedPanels);
  const step = useSimpleFlowStore((s) => s.step);
  const setStep = useSimpleFlowStore((s) => s.setStep);

  const analyzed = analysisStatus === 'analyzed';
  const limit = simpleStepLimit({ hasBuilding: !!building, analyzed, hasLayout: placedPanels.length > 0 });
  const shown = shownSimpleStep(step, limit);
  const watts = useCurrentWattage();

  // The roof check starts on its own; after an error only the button retries
  useEffect(() => {
    if (shown !== SIMPLE_STEPS.analyze || analysisError) return;
    if (analysisStatus === 'not_analyzed' || analysisStatus === 'stale') void runAnalysis();
  }, [shown, analysisStatus, analysisError, runAnalysis]);

  // The step's text describes the yearly sun map, so that is what the roof shows
  useEffect(() => {
    if (shown !== SIMPLE_STEPS.analyze || !analyzed) return;
    const solar = useSolarStore.getState();
    solar.setHeatmapMode('annual');
    solar.setShowHeatmap(true);
  }, [shown, analyzed]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const previousStep = useRef(shown);
  useEffect(() => {
    if (previousStep.current === shown) return;
    previousStep.current = shown;
    scrollRef.current?.scrollTo({ top: 0 });
    headingRef.current?.focus({ preventScroll: true });
  }, [shown]);

  const steps = [copy.discover, copy.analyze, copy.design, copy.understand];
  const usablePercent =
    analysis && analysis.totalRoofArea > 0 ? Math.round((analysis.recommendedArea / analysis.totalRoofArea) * 100) : null;

  return (
    <div data-testid="simple-flow" className="flex-1 min-h-0 flex flex-col">
      <nav aria-label={t.app.plannerTab} className="shrink-0 px-4 pt-3 pb-2 border-b border-default">
        <ol className="grid grid-cols-4 gap-1.5">
          {steps.map((meta, i) => (
            <li key={meta.title} className="min-w-0">
              <button
                type="button"
                onClick={() => setStep(i)}
                disabled={i > limit}
                aria-current={i === shown ? 'step' : undefined}
                className="w-full min-h-11 flex flex-col gap-1.5 text-left disabled:opacity-50"
              >
                <span className={`block h-1 w-full rounded-full ${i === shown ? 'bg-accent' : i < shown ? 'bg-success' : 'bg-surface-2'}`} />
                <span className={`text-xs leading-4 break-words ${i === shown ? 'text-primary font-semibold' : 'text-muted'}`}>{meta.title}</span>
              </button>
            </li>
          ))}
        </ol>
      </nav>

      <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden p-4 space-y-4">
        <div>
          <h2 ref={headingRef} tabIndex={-1} className="text-base font-bold text-white focus:outline-none">{steps[shown].title}</h2>
          <p className="text-xs text-secondary mt-1">{steps[shown].description}</p>
        </div>

        {shown === SIMPLE_STEPS.discover && (
          <>
            <LocationPicker />
            <BuildingPicker error={null} />
          </>
        )}

        {shown === SIMPLE_STEPS.analyze && (
          <div className="rounded-xl bg-surface-1 p-3 space-y-2" aria-live="polite">
            {analyzed && analysis ? (
              <>
                {usablePercent !== null && (
                  <p className="text-sm font-semibold text-primary">
                    {copy.usableRoof
                      .replace('{area}', Math.round(analysis.recommendedArea).toLocaleString())
                      .replace('{percent}', String(usablePercent))}
                  </p>
                )}
                <p className="text-xs text-secondary">{copy.sunKey}</p>
              </>
            ) : analysisError ? (
              <>
                <p className="text-xs text-danger">{localizeStoreMessage(analysisError, t)}</p>
                <button type="button" onClick={() => void runAnalysis()} className={`${SECONDARY} w-full`}>{copy.tryAgain}</button>
              </>
            ) : (
              <p className="text-sm text-primary">{copy.checking.replace('{progress}', String(progress))}</p>
            )}
          </div>
        )}

        {shown === SIMPLE_STEPS.design && (
          <>
            <EnergyDemandCard />
            <p className="text-xs text-muted">{copy.panelLine.replace('{watts}', String(watts))}</p>
            <LayoutFeedback />
          </>
        )}

        {shown === SIMPLE_STEPS.understand && <SimpleResult />}
      </div>

      <div className="shrink-0 border-t border-default bg-bg p-3 max-lg:py-2 flex gap-2">
        {shown > 0 && (
          <button type="button" onClick={() => setStep(shown - 1)} className={SECONDARY}>
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span className="max-[359px]:sr-only">{t.planner.back}</span>
          </button>
        )}
        {shown < SIMPLE_STEPS.design && (
          <button type="button" onClick={() => setStep(shown + 1)} disabled={shown >= limit} className={PRIMARY}>
            {t.planner.continue}
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
        {shown === SIMPLE_STEPS.design && limit === SIMPLE_STEPS.understand && (
          <button type="button" onClick={() => setStep(SIMPLE_STEPS.understand)} className={SECONDARY}>
            {t.planner.continue}
          </button>
        )}
        {shown === SIMPLE_STEPS.design && <GenerateButton />}
        {shown === SIMPLE_STEPS.understand && (
          <button type="button" onClick={() => useReportStore.getState().openReport()} className={PRIMARY}>
            <FileText className="w-4 h-4" aria-hidden="true" />
            {copy.savePlan}
          </button>
        )}
      </div>
    </div>
  );
}

function useCurrentWattage(): number {
  const id = useSolarStore((s) => s.selectedPanelTypeId);
  return (PANEL_TYPES.find((p) => p.id === id) ?? PANEL_TYPES[0]).wattage;
}

/** The four figures, all from the calculation results in the store. */
function SimpleResult() {
  const { t } = useLanguage();
  const copy = t.simple;
  const financial = useSolarStore((s) => s.financialResult);
  const environmental = useSolarStore((s) => s.environmentalResult);
  const energy = useSolarStore((s) => s.energyProfile);
  const currency = useSolarStore((s) => s.currency);
  const panelCount = useSolarStore((s) => s.placedPanels.length);
  const layoutStatus = useSolarStore((s) => s.layoutStatus);
  const fallbackReason = useSolarStore((s) => s.getPanelYieldContext()?.weather.fallbackReason);
  const custom = useSolarStore((s) => hasCustomSettings(s, useSolarStore.getInitialState()));

  const basisNote = getYieldBasisNote(energy.yieldBasis, fallbackReason);
  const basisText = {
    weatherAdjusted: t.financialSummary.yieldBasisWeatherAdjusted,
    clearSkyLoading: t.financialSummary.yieldBasisClearSkyLoading,
    clearSky: t.financialSummary.yieldBasisClearSky,
    mixed: t.financialSummary.yieldBasisMixed,
    unavailable: t.financialSummary.yieldBasisUnavailable,
  }[basisNote];
  const available = basisNote !== 'unavailable';
  const timeline = paybackTimeline(financial);
  const lifetime = lifetimeBreakdown(financial);
  const figures = [
    { label: copy.savingsPerYear, value: available ? formatMoney(financial.annualSavings, currency) : '—' },
    { label: copy.payback, value: available && financial.paybackYears !== null ? t.economics.yearsValue.replace('{years}', String(financial.paybackYears)) : '—' },
    { label: copy.lifetimeSavings, value: available && lifetime ? formatMoney(lifetime.net, currency) : '—' },
    { label: copy.co2PerYear, value: available ? copy.kgValue.replace('{kg}', Math.round(environmental.annualCO2ReductionKg).toLocaleString()) : '—' },
  ];

  return (
    <div className="space-y-3">
      {layoutStatus === 'outdated' && <LayoutFeedback />}
      <p className="text-sm text-primary">
        {copy.systemLine
          .replace('{panels}', String(panelCount))
          .replace('{kwh}', available ? Math.round(energy.annualGenerationKWh).toLocaleString() : '—')}
      </p>
      <dl className="grid grid-cols-2 gap-2">
        {figures.map((f) => (
          <div key={f.label} className="rounded-xl bg-surface-1 p-3 min-w-0">
            <dt className="text-xs text-secondary">{f.label}</dt>
            <dd className="text-lg font-bold text-primary font-mono break-words">{f.value}</dd>
          </div>
        ))}
      </dl>
      <p className="text-xs text-muted">{basisText}</p>
      {available && timeline && <PaybackChart timeline={timeline} cost={financial.totalSystemCost} currency={currency} />}
      <p className="text-xs text-muted">{t.economics.paybackCaveat}</p>
      {custom && <p className="text-xs text-info">{copy.customInUse}</p>}
      <button type="button" onClick={() => useGuidanceStore.getState().notifyTabChange('advisor')} className={`${SECONDARY} w-full`}>
        <Sparkles className="w-4 h-4 text-accent" aria-hidden="true" />
        {copy.askAboutPlan}
      </button>
      <button type="button" onClick={() => switchUiMode('advanced')} className="min-h-11 text-xs text-info hover:underline">
        {copy.editAssumptions}
      </button>
    </div>
  );
}
