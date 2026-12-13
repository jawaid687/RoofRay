import { useSolarStore } from '../../store/useSolarStore';
import { useLanguage } from '../../i18n/useLanguage';
import { OptimizationMode } from '../../types';
import { Target, Zap, DollarSign, Scale, Sparkles, Loader2, CheckCircle2, AlertTriangle, Info } from 'lucide-react';

export function OptimizationCard() {
  const { t } = useLanguage();
  const optimizationMode = useSolarStore((s) => s.optimizationMode);
  const setOptimizationMode = useSolarStore((s) => s.setOptimizationMode);
  const generateSolarLayout = useSolarStore((s) => s.generateSolarLayout);
  const layoutStatus = useSolarStore((s) => s.layoutStatus);
  const layoutFeedback = useSolarStore((s) => s.layoutFeedback);
  const needTargetShortfall = useSolarStore((s) => s.needTargetShortfall);
  const projectedAnnualKWh = useSolarStore((s) => s.energyProfile.annualGenerationKWh);
  const layoutErrorMessage = useSolarStore((s) => s.layoutErrorMessage);
  const analysisStatus = useSolarStore((s) => s.analysisStatus);
  const placedPanels = useSolarStore((s) => s.placedPanels);

  const isAnalysisReady = analysisStatus === 'analyzed';
  const isGenerating = layoutStatus === 'generating';
  const isGenerated = layoutStatus === 'generated' && placedPanels.length > 0;
  const isOutdated = layoutStatus === 'outdated';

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

  return (
    <div className="space-y-3.5">
      <div className="space-y-2">
        <label className="text-xs font-semibold text-secondary flex items-center justify-between">
          <span>{t.optimization.mode}</span>
          <span className="text-xs text-accent font-mono">Strategy</span>
        </label>

        <div className="space-y-2">
          {modes.map((mode) => {
            const Icon = mode.icon;
            const isSelected = optimizationMode === mode.id;

            return (
              <div
                key={mode.id}
                onClick={() => setOptimizationMode(mode.id)}
                className={`p-3 rounded-xl border cursor-pointer transition-all ${
                  isSelected
                    ? 'border-sky-400 bg-sky-950/40 shadow-md'
                    : 'border-default bg-surface-1/60 hover:bg-slate-800/80 hover:border-strong'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <Icon
                      className={`w-4 h-4 ${
                        isSelected ? 'text-info' : 'text-secondary'
                      }`}
                    />
                    <span className="text-xs font-bold text-white">{mode.title}</span>
                  </div>
                  <span
                    className={`text-xs font-mono px-2 py-0.5 rounded-full ${
                      isSelected
                        ? 'bg-sky-500/20 text-info border border-sky-500/40'
                        : 'bg-surface-2 text-secondary'
                    }`}
                  >
                    {mode.badge}
                  </span>
                </div>
                <p className="text-xs text-secondary pl-6">{mode.description}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Prerequisite Check Banner if Analysis Not Done */}
      {!isAnalysisReady && (
        <div className="p-2.5 rounded-lg bg-amber-950/30 border border-amber-800/50 text-xs text-accent flex items-center gap-2">
          <Info className="w-3.5 h-3.5 text-accent shrink-0" />
          <span className="text-xs font-medium">{t.optimization.prerequisiteDesc || 'Run solar analysis first to evaluate exposure.'}</span>
        </div>
      )}

      {/* Outdated Layout Warning */}
      {isOutdated && isAnalysisReady && (
        <div className="p-2.5 rounded-lg bg-amber-950/40 border border-amber-800/60 text-xs text-amber-200 flex items-center gap-2">
          <AlertTriangle className="w-3.5 h-3.5 text-accent shrink-0" />
          <span className="text-xs font-medium">{t.optimization.outdatedDesc || 'Settings updated — re-optimization suggested.'}</span>
        </div>
      )}

      {/* Error Message */}
      {layoutErrorMessage && (
        <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-800/60 text-xs text-danger flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-danger shrink-0 mt-0.5" />
          <span>{layoutErrorMessage}</span>
        </div>
      )}

      {/* Primary Generation Action Button */}
      <button
        onClick={() => generateSolarLayout()}
        disabled={!isAnalysisReady || isGenerating}
        className={`w-full py-3 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-lg transition-all ${
          !isAnalysisReady
            ? 'bg-surface-2 text-muted cursor-not-allowed border border-strong/50'
            : isGenerating
            ? 'bg-surface-2 text-secondary cursor-wait'
            : isOutdated
            ? 'bg-warning hover:bg-amber-400 text-slate-950 active:scale-[0.99]'
            : 'bg-accent hover:bg-amber-300 text-slate-950 active:scale-[0.99]'
        }`}
      >
        {isGenerating ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin text-info" />
            <span>{t.optimization.optimizing}</span>
          </>
        ) : (
          <>
            <Sparkles className="w-4 h-4 text-slate-950" />
            <span>
              {isGenerated
                ? isOutdated
                  ? t.optimization.regenerateLayout
                  : t.optimization.reoptimizeLayout
                : t.optimization.runOptimization}
            </span>
          </>
        )}
      </button>

      {/* Success Feedback Summary */}
      {isGenerated && !isGenerating && (
        <div className="p-3 rounded-xl bg-emerald-950/30 border border-emerald-800/50 text-xs text-success space-y-1">
          <div className="flex items-center gap-1.5 font-bold text-success">
            <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
            <span>{t.optimization.layoutGeneratedSuccess}</span>
          </div>
          {layoutFeedback && (
            <p className="text-xs text-success/80 leading-relaxed pl-5.5">
              {layoutFeedback}
            </p>
          )}
          {needTargetShortfall && optimizationMode === 'need' && (
            <p className="flex items-start gap-1.5 text-xs text-accent leading-relaxed" data-testid="need-target-shortfall">
              <AlertTriangle className="w-3.5 h-3.5 text-accent shrink-0 mt-0.5" />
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
