import { useSolarStore } from '../../store/useSolarStore';
import { usePlannerStore } from '../../store/usePlannerStore';
import { useLanguage } from '../../i18n/useLanguage';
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

  return (
    <div className="space-y-2">
      <div className="text-xs font-semibold text-secondary flex items-center gap-1.5">
        <Target className="w-4 h-4 text-success" />
        {t.planner.review.goal}
      </div>
      <p className="text-xs text-muted">{t.planner.goalHelp}</p>

      <div className="space-y-2">
        {getOptimizationModes(t).map((mode) => {
          const Icon = mode.icon;
          const isSelected = optimizationMode === mode.id;

          return (
            <button
              key={mode.id}
              type="button"
              onClick={() => setOptimizationMode(mode.id)}
              aria-pressed={isSelected}
              className={`w-full text-left p-3 rounded-xl border transition-colors ${
                isSelected ? 'border-sky-400 bg-sky-950/40' : 'border-default bg-surface-1 hover:bg-surface-2'
              }`}
            >
              <span className="flex items-center justify-between gap-2 mb-1">
                <span className="flex items-center gap-2">
                  <Icon className={`w-4 h-4 shrink-0 ${isSelected ? 'text-info' : 'text-secondary'}`} />
                  <span className="text-xs font-bold text-white">{mode.title}</span>
                </span>
                {mode.id === 'balanced' && (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-sky-500/20 text-info">{mode.badge}</span>
                )}
              </span>
              <span className="block text-xs text-secondary pl-6">{mode.description}</span>
            </button>
          );
        })}
      </div>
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
          <span>{layoutErrorMessage}</span>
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
      onClick={() => generate()}
      disabled={!isAnalysisReady || isGenerating}
      className={`flex-1 min-w-0 py-3 px-4 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-colors ${
        !isAnalysisReady
          ? 'bg-surface-2 text-muted cursor-not-allowed'
          : isGenerating
          ? 'bg-surface-2 text-secondary cursor-wait'
          : 'bg-accent hover:bg-amber-300 text-slate-950'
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
