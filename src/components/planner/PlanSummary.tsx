import { useSolarStore } from '../../store/useSolarStore';
import { PLANNER_STEPS, usePlannerStore } from '../../store/usePlannerStore';
import { useLanguage } from '../../i18n/useLanguage';
import { localizeCity } from '../../i18n/localize';
import { PANEL_TYPES } from '../../data/panelTypes';
import { getOptimizationModes } from '../panels/OptimizationCard';

/** What the layout will be generated from, with a way back to whatever needs changing. */
export function PlanSummary() {
  const { t } = useLanguage();
  const location = useSolarStore((s) => s.location);
  const building = useSolarStore((s) => s.buildings.find((b) => b.id === s.selectedBuildingId));
  const monthly = useSolarStore((s) => s.monthlyConsumptionKWh);
  const panelId = useSolarStore((s) => s.selectedPanelTypeId);
  const mode = useSolarStore((s) => s.optimizationMode);
  const analysisStatus = useSolarStore((s) => s.analysisStatus);
  const progress = useSolarStore((s) => s.analysisProgress);
  const runAnalysis = useSolarStore((s) => s.runAnalysisForSelectedBuilding);
  const goTo = usePlannerStore((s) => s.goTo);

  const labels = t.planner.review;
  const panel = PANEL_TYPES.find((p) => p.id === panelId) || PANEL_TYPES[0];
  const goal = getOptimizationModes(t).find((m) => m.id === mode);

  const analysisText =
    analysisStatus === 'analyzed'
      ? labels.analysisReady
      : analysisStatus === 'analyzing'
      ? labels.analysisRunning.replace('{progress}', String(progress))
      : analysisStatus === 'stale'
      ? labels.analysisStale
      : labels.analysisMissing;
  const needsAnalysis = !!building && analysisStatus !== 'analyzed' && analysisStatus !== 'analyzing';

  const rows: { label: string; value: string; step?: number }[] = [
    { label: labels.location, value: localizeCity(location.city, t), step: PLANNER_STEPS.location },
    { label: labels.building, value: building?.name ?? labels.notSelected, step: PLANNER_STEPS.location },
    {
      label: labels.usage,
      value: labels.usageValue
        .replace('{monthly}', monthly.toLocaleString())
        .replace('{annual}', (monthly * 12).toLocaleString()),
      step: PLANNER_STEPS.energy,
    },
    { label: labels.panel, value: panel.name },
    { label: labels.goal, value: goal?.title ?? mode },
    { label: labels.analysis, value: analysisText },
  ];

  return (
    <div data-testid="plan-summary" className="rounded-xl bg-surface-1 p-3">
      <h3 className="text-xs font-semibold text-primary mb-1">{labels.title}</h3>
      <dl className="divide-y divide-default">
        {rows.map((row) => (
          <div key={row.label} className="flex items-start justify-between gap-3 py-2 text-xs">
            <dt className="text-secondary shrink-0 w-24">{row.label}</dt>
            <dd className="flex-1 min-w-0 text-primary font-medium break-words">{row.value}</dd>
            {row.step !== undefined && (
              <button
                type="button"
                onClick={() => goTo(row.step!)}
                aria-label={`${labels.edit}: ${row.label}`}
                className="text-info hover:underline shrink-0"
              >
                {labels.edit}
              </button>
            )}
          </div>
        ))}
      </dl>
      {needsAnalysis && (
        <button
          type="button"
          onClick={() => runAnalysis()}
          className="w-full mt-1 py-2 rounded-lg bg-info hover:bg-sky-300 text-slate-950 text-xs font-semibold transition-colors"
        >
          {labels.runAnalysis}
        </button>
      )}
    </div>
  );
}
