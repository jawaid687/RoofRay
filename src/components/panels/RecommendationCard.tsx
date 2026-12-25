import { useMemo } from 'react';
import { useSolarStore } from '../../store/useSolarStore';
import { useLanguage } from '../../i18n/useLanguage';
import { generateSolarRecommendation } from '../../calculations/recommendation';
import { CheckCircle2, AlertOctagon, Cpu, HelpCircle, Building2, AlertTriangle, ArrowRight, Grid2x2, House, PanelTop, PlugZap, Sun, Zap, type LucideIcon } from 'lucide-react';
import { Badge, ChartCard, Columns, Donut, Legend, Pictogram, SplitBar, Stat } from '../charts';
import { panelDetail } from '../../utils/detailView';
import { ROOF_COLORS } from '../../utils/roofColors';

interface RecommendationCardProps {
  onNavigateToPlanner?: () => void;
}

export function RecommendationCard({ onNavigateToPlanner }: RecommendationCardProps) {
  const { language, t } = useLanguage();
  const selectedBuildingId = useSolarStore((s) => s.selectedBuildingId);
  const buildings = useSolarStore((s) => s.buildings);
  const analysisResults = useSolarStore((s) => s.analysisResults);
  const energy = useSolarStore((s) => s.energyProfile);
  const financial = useSolarStore((s) => s.financialResult);
  const environmental = useSolarStore((s) => s.environmentalResult);
  // selectedPanelTypeId is read via getCurrentPanelType() below
  const getCurrentPanelType = useSolarStore((s) => s.getCurrentPanelType);
  const optimizationMode = useSolarStore((s) => s.optimizationMode);
  const maxPossiblePanels = useSolarStore((s) => s.maxPossiblePanels);
  const placedPanels = useSolarStore((s) => s.placedPanels);
  const layoutStatus = useSolarStore((s) => s.layoutStatus);
  const analysisStatus = useSolarStore((s) => s.analysisStatus);

  const bldg = buildings.find((b) => b.id === selectedBuildingId);
  const analysis = selectedBuildingId ? analysisResults[selectedBuildingId] : undefined;
  const panelType = getCurrentPanelType();

  const recommendation = useMemo(() => {
    if (bldg && analysis && placedPanels.length > 0) {
      return generateSolarRecommendation(
        bldg,
        analysis,
        energy,
        financial,
        environmental,
        panelType,
        optimizationMode,
        maxPossiblePanels,
        placedPanels,
        language
      );
    }
    return null;
  }, [bldg, analysis, energy, financial, environmental, panelType, optimizationMode, maxPossiblePanels, placedPanels, language]);

  const hasPanels = placedPanels.length > 0 && !!recommendation && analysisStatus === 'analyzed';
  const isOutdated = layoutStatus === 'outdated';

  const visual = t.visual;
  const num = (value: number) => Math.round(value).toLocaleString();

  if (!hasPanels || !analysis) {
    return (
      <div data-tour="why-placement" className="p-6 rounded-2xl bg-surface-1/60 border border-default flex flex-col items-center gap-4">
        <Badge icon={HelpCircle} label={t.recommendation.noPlanTitle} tip={t.recommendation.noPlanDesc} tone="text-success" />
        {onNavigateToPlanner && (
          <button
            type="button"
            onClick={onNavigateToPlanner}
            title={t.recommendation.goToPlanner}
            aria-label={t.recommendation.goToPlanner}
            className="px-5 py-3 rounded-xl bg-action hover:bg-action-hover text-onaction inline-flex items-center gap-2"
          >
            <Building2 className="w-5 h-5" aria-hidden="true" />
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
      </div>
    );
  }

  const roof = [
    { label: visual.excellent, value: analysis.excellentArea, color: ROOF_COLORS.excellent },
    { label: visual.good, value: analysis.goodArea, color: ROOF_COLORS.good },
    { label: visual.low, value: analysis.poorArea, color: ROOF_COLORS.low },
    { label: visual.blocked, value: analysis.obstacleArea, color: ROOF_COLORS.blocked },
  ];
  const rest = analysis.totalRoofArea - roof.reduce((sum, r) => sum + r.value, 0);
  const parts = [...roof, { label: visual.other, value: Math.max(0, rest), color: 'var(--chart-other)' }];
  const slices = parts.map((r) => ({
    label: r.label,
    value: r.value,
    color: r.color,
    tip: `${r.label}\n${num(r.value)} m² · ${Math.round((r.value / analysis.totalRoofArea) * 100)}%`,
  }));
  const panels = panelDetail(placedPanels);
  const capacity = Math.max(maxPossiblePanels, placedPanels.length);
  const covered = Math.min(energy.annualGenerationKWh, energy.annualConsumptionKWh);

  const reasons = (Icon: LucideIcon, title: string, lines: { name: string; note: string }[], tone: string, tour: string) =>
    lines.length > 0 && (
      <div data-tour={tour} className="space-y-1">
        <h4 className={`flex items-center gap-1.5 text-xs font-semibold ${tone}`}>
          <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
          {title}
        </h4>
        <ul className="divide-y divide-default">
          {lines.map((line) => (
            <li key={line.name} className="flex items-baseline justify-between gap-3 py-1.5 pl-5 text-xs">
              <span className="text-primary">{line.name}</span>
              <span className="text-muted text-right break-words">{line.note}</span>
            </li>
          ))}
        </ul>
      </div>
    );

  return (
    <div className="space-y-3" data-testid="why-visual">
      {isOutdated && <Badge icon={AlertTriangle} label={visual.titles.outdated} tip={t.recommendation.outdatedDesc} tone="text-accent" />}

      <div data-tour="why-placement" className="grid grid-cols-3 gap-2">
        <Stat icon={Zap} tone="text-accent" value={`${energy.installedCapacityKW} kW`} title={visual.titles.system} note={visual.notes.system} />
        <Stat icon={PanelTop} value={String(placedPanels.length)} title={visual.titles.placed} note={visual.notes.placed} />
        <Stat icon={Sun} tone="text-success" value={`${num(analysis.recommendedInstallationArea)} m²`} title={visual.titles.sunny} note={visual.notes.sunny} />
      </div>

      <ChartCard icon={House} title={visual.titles.roof} note={visual.notes.roof}>
        <SplitBar slices={slices} />
        <Legend items={slices.filter((s) => s.value > 0)} />
      </ChartCard>

      <div className="grid grid-cols-2 gap-2">
        <ChartCard icon={Grid2x2} title={visual.titles.room} note={visual.notes.room} aside={<span className="text-sm font-bold text-primary">{placedPanels.length}/{capacity}</span>}>
          <Pictogram icon={PanelTop} filled={placedPanels.length} total={capacity} tone="text-accent" tip={`${visual.used}: ${placedPanels.length}\n${visual.free}: ${capacity - placedPanels.length}`} />
        </ChartCard>
        <ChartCard icon={PlugZap} title={visual.titles.coverage} note={visual.notes.coverage}>
          <Donut
            center={`${energy.solarCoveragePercent}%`}
            slices={[
              { value: covered, color: 'var(--chart-sun)', tip: `${visual.coverage}: ${num(covered)} kWh` },
              { value: energy.deficitKWh, color: 'var(--chart-grey)', tip: `${visual.fromGrid}: ${num(energy.deficitKWh)} kWh` },
            ]}
          />
          <Legend items={[{ color: 'var(--chart-sun)', label: t.economics.solarColumn }, { color: 'var(--chart-grey)', label: visual.fromGrid }]} />
        </ChartCard>
      </div>

      <ChartCard icon={AlertOctagon} title={visual.titles.shade} note={visual.notes.shade} aside={<span data-testid="shade-peak" className="text-xs text-muted tabular-nums">0–{Math.max(0, ...panels.map((p) => p.shadeLossPercent ?? 0)).toFixed(0)}%</span>}>
        <Columns
          columns={panels.map((p) => ({
            value: p.shadeLossPercent ?? 0,
            color: 'var(--chart-bad)',
            tip: `${visual.panel} ${p.number}\n${p.shadeLossPercent === null ? '—' : `${p.shadeLossPercent.toFixed(1)}%`}`,
          }))}
        />
      </ChartCard>

      <div className="rounded-xl border border-default bg-surface-1 p-3 space-y-2">
        {reasons(CheckCircle2, visual.why, recommendation.brief.keyPoints, 'text-success', 'why-shading')}
        {reasons(AlertOctagon, visual.leftOut, recommendation.brief.exclusions, 'text-accent', 'why-obstacles')}
        {reasons(Cpu, visual.details, recommendation.brief.technicalHighlights, 'text-info', 'why-advantages')}
      </div>
    </div>
  );
}
