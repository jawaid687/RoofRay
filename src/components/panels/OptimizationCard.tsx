import { useSolarStore } from '../../store/useSolarStore';
import { usePlannerStore } from '../../store/usePlannerStore';
import { useLanguage } from '../../i18n/useLanguage';
import { localizeStoreMessage } from '../../i18n/localize';
import { TranslationSchema } from '../../i18n/translations';
import { PANEL_TYPES } from '../../data/panelTypes';
import { OptimizationMode } from '../../types';
import { Target, Zap, DollarSign, Scale, Sparkles, Loader2, CheckCircle2, AlertTriangle, Info } from 'lucide-react';

export function getOptimizationModes(t: TranslationSchema) {
  const modes: {
    id: OptimizationMode;
    title: string;
    description: string;
    icon: typeof Target;
    badge: string;
  }[] = [
    {
      id: 'need',
      title: t.optimization.meetDemand,
      description: t.optimization.meetDemandDesc,
      icon: Target,
      badge: t.optimization.badges.demandMatch,
    },
    {
      id: 'max_generation',
      title: t.optimization.maxGeneration,
      description: t.optimization.maxGenerationDesc,
      icon: Zap,
      badge: t.optimization.badges.maxYield,
    },
    {
      id: 'lowest_cost',
      title: t.optimization.lowestCost,
      description: t.optimization.lowestCostDesc,
      icon: DollarSign,
      badge: t.optimization.badges.budgetCapex,
    },
    {
      id: 'balanced',
      title: t.optimization.balanced,
      description: t.optimization.balancedDesc,
      icon: Scale,
      badge: t.optimization.badges.recommended,
    },
  ];

  return modes;
}

export function OptimizationCard() {
  const { t } = useLanguage();
  const optimizationMode = useSolarStore((s) => s.optimizationMode);
  const setOptimizationMode = useSolarStore((s) => s.setOptimizationMode);

  const names: Record<OptimizationMode, string> = {
    need: t.visual.need,
    max_generation: t.visual.maxPower,
    lowest_cost: t.visual.lowCost,
    balanced: t.visual.bestValue,
  };

  return (
    <div data-tour="goal" className="space-y-2">
      <h3 className="text-xs font-semibold text-secondary">{t.planner.review.goal}</h3>
      <div className="grid grid-cols-2 gap-2">
        {getOptimizationModes(t).map((mode) => {
          const Icon = mode.icon;
          const isSelected = optimizationMode === mode.id;

          return (
            <button
              key={mode.id}
              type="button"
              data-choice="goal"
              onClick={() => setOptimizationMode(mode.id)}
              aria-pressed={isSelected}
              title={mode.description}
              className={`min-w-0 min-h-20 p-2 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-colors ${
                isSelected ? 'border-sky-400 bg-sky-950/40' : 'border-default bg-surface-1 hover:bg-surface-2'
              }`}
            >
              <Icon className={`w-6 h-6 ${isSelected ? 'text-info' : 'text-secondary'}`} aria-hidden="true" />
              <span className="text-xs font-semibold text-primary text-center leading-snug">{names[mode.id]}</span>
            </button>
          );
        })}
      </div>
      <p data-testid="goal-description" className="text-xs text-muted">
        {getOptimizationModes(t).find((mode) => mode.id === optimizationMode)?.description}
      </p>
    </div>
  );
}

/** Outcome of the last generation, shown beside the Generate button. */
export function LayoutFeedback() {
  const { t } = useLanguage();
  const optimizationMode = useSolarStore((s) => s.optimizationMode);
  const layoutStatus = useSolarStore((s) => s.layoutStatus);
  const needTargetShortfall = useSolarStore((s) => s.needTargetShortfall);
  const projectedAnnualKWh = useSolarStore((s) => s.energyProfile.annualGenerationKWh);
  const layoutErrorMessage = useSolarStore((s) => s.layoutErrorMessage);
  const analysisStatus = useSolarStore((s) => s.analysisStatus);
  const placedPanels = useSolarStore((s) => s.placedPanels);
  const selectedPanelTypeId = useSolarStore((s) => s.selectedPanelTypeId);

  const isAnalysisReady = analysisStatus === 'analyzed';
  const isGenerated = layoutStatus === 'generated' && placedPanels.length > 0;
  const isEmpty = layoutStatus === 'generated' && placedPanels.length === 0;
  const isOutdated = layoutStatus === 'outdated';
  const wattage = (PANEL_TYPES.find((p) => p.id === selectedPanelTypeId) || PANEL_TYPES[0]).wattage;

  return (
    <div aria-live="polite" className="space-y-2 empty:hidden">
      {!isAnalysisReady && (
        <p className="text-xs text-accent flex items-start gap-2">
          <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>{t.optimization.prerequisiteTitle}</span>
        </p>
      )}

      {isOutdated && isAnalysisReady && (
        <p className="text-xs text-accent flex items-start gap-2">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>{t.optimization.outdatedDesc}</span>
        </p>
      )}

      {layoutErrorMessage && (
        <p role="alert" className="text-xs text-danger flex items-start gap-2">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>{localizeStoreMessage(layoutErrorMessage, t)}</span>
        </p>
      )}

      {isEmpty && <p className="text-xs text-accent">{t.planner.noPanels}</p>}

      {isGenerated && (
        <div className="text-xs space-y-1">
          <p className="flex items-start gap-2 text-success">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            <span>
              <span className="font-bold">{t.optimization.layoutGeneratedSuccess}</span>
              <br />
              {t.planner.layoutSummary
                .replace('{panels}', String(placedPanels.length))
                .replace('{kw}', String(Math.round((placedPanels.length * wattage) / 10) / 100))}
            </span>
          </p>
          {needTargetShortfall && optimizationMode === 'need' && (
            <p className="flex items-start gap-2 text-accent leading-relaxed" data-testid="need-target-shortfall">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>
                {t.optimization.needTargetExceedsRoof
                  .replace('{projected}', Math.round(projectedAnnualKWh).toLocaleString())
                  .replace('{target}', Math.round(needTargetShortfall.targetAnnualKWh).toLocaleString())
                  .replace('{pct}', String(Math.round((projectedAnnualKWh / needTargetShortfall.targetAnnualKWh) * 1000) / 10))}
              </span>
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export function GenerateButton() {
  const { t } = useLanguage();
  const generate = usePlannerStore((s) => s.generate);
  const layoutStatus = useSolarStore((s) => s.layoutStatus);
  const analysisStatus = useSolarStore((s) => s.analysisStatus);
  const placedPanels = useSolarStore((s) => s.placedPanels);

  const isAnalysisReady = analysisStatus === 'analyzed';
  const isGenerating = layoutStatus === 'generating';
  const isGenerated = layoutStatus === 'generated' && placedPanels.length > 0;
  const isOutdated = layoutStatus === 'outdated';

  return (
    <button
      type="button"
      data-testid="generate-layout"
      data-tour="design"
      onClick={() => generate()}
      disabled={!isAnalysisReady || isGenerating}
      className={`flex-1 min-w-0 py-3 px-4 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-colors ${
        !isAnalysisReady
          ? 'bg-surface-2 text-muted cursor-not-allowed'
          : isGenerating
          ? 'bg-surface-2 text-secondary cursor-wait'
          : isGenerated
          ? 'border border-control bg-surface-2 text-primary hover:border-accent'
          : 'bg-action hover:bg-action-hover text-onaction'
      }`}
    >
      {isGenerating ? (
        <>
          <Loader2 className="w-4 h-4 animate-spin text-info" />
          <span>{t.optimization.optimizing}</span>
        </>
      ) : (
        <>
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>
            {isGenerated
              ? t.optimization.reoptimizeLayout
              : isOutdated
              ? t.optimization.regenerateLayout
              : t.optimization.runOptimization}
          </span>
        </>
      )}
    </button>
  );
}
