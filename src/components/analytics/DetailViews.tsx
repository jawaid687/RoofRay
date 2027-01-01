import { useMemo, useState, type ReactNode } from 'react';
import { useSolarStore } from '../../store/useSolarStore';
import { useLanguage } from '../../i18n/useLanguage';
import { localizeStoreMessage } from '../../i18n/localize';
import { Disclosure } from '../ui/Disclosure';
import { SIMULATION_ASSUMPTIONS as A } from '../../config/assumptions';
import { monthlyDetail, panelDetail } from '../../utils/detailView';
import { fillText, formatMoney } from '../../utils/economicsView';
import { Columns, Legend, SplitBar, type Column } from '../charts';
import { AlertTriangle, BatteryCharging, Flame, Leaf, PlugZap, Sun, Tag, TrendingDown, Triangle, Wrench, Zap, type LucideIcon } from 'lucide-react';

const whole = (v: number | null) => (v === null ? '—' : Math.round(v).toLocaleString());
const percent = (v: number | null) => (v === null ? '—' : `${v.toFixed(1)}%`);

/** A small chart under its own name, with its largest value beside it. */
function Mini({ label, peak, columns, ticks }: { label: string; peak: string; columns: Column[]; ticks?: [string, string] }) {
  return (
    <div className="min-w-0 space-y-1">
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <span className="font-semibold text-primary">{label}</span>
        <span className="text-muted tabular-nums">{peak}</span>
      </div>
      <Columns columns={columns} ticks={ticks} height="h-16" />
    </div>
  );
}

function Tile({ icon: Icon, value, label }: { icon: LucideIcon; value: string; label: string }) {
  return (
    <li className="min-w-0 rounded-lg bg-surface-2 p-2 flex flex-col items-center text-center gap-0.5">
      <Icon className="w-4 h-4 text-accent" aria-hidden="true" />
      <span className="text-sm font-bold text-primary tabular-nums break-words">{value}</span>
      <span className="text-xs text-muted leading-snug">{label}</span>
    </li>
  );
}

/** U8: Advanced Studio's details as charts, shown only for a current analysis with panels. */
export function DetailViews({ initialOpen = null, part = 'rest' }: { initialOpen?: string | null; part?: 'rest' | 'assumptions' }) {
  const { t } = useLanguage();
  const copy = t.details;
  const panels = useSolarStore((s) => s.placedPanels);
  const selectedPanelIds = useSolarStore((s) => s.selectedPanelIds);
  const analysisStatus = useSolarStore((s) => s.analysisStatus);
  const analysis = useSolarStore((s) => s.annualAnalysisResult);
  // Built from stable inputs: getPanelYieldContext returns a new object on every call
  const selectedBuildingId = useSolarStore((s) => s.selectedBuildingId);
  const solarResources = useSolarStore((s) => s.solarResources);
  const context = useMemo(() => useSolarStore.getState().getPanelYieldContext(), [analysis, selectedBuildingId, solarResources]);
  const financial = useSolarStore((s) => s.financialResult);
  const environmental = useSolarStore((s) => s.environmentalResult);
  const currency = useSolarStore((s) => s.currency);
  const [open, setOpen] = useState<string | null>(initialOpen);

  if (analysisStatus !== 'analyzed' || !analysis || !context || panels.length === 0) return null;

  const section = (id: keyof typeof copy.titles, body: () => ReactNode) => (
    <Disclosure title={copy.titles[id]} open={open === id} onToggle={() => setOpen(open === id ? null : id)}>
      {open === id && (
        <div data-graphic={id} className="pt-3 space-y-3">
          {body()}
        </div>
      )}
    </Disclosure>
  );
  const money = (v: number) => formatMoney(v, currency);
  const weather = context.weather;
  const real = weather.basis === 'nasa_power_weather_adjusted';
  const short = copy.short;
  const monthTicks: [string, string] = [t.economics.monthsShort[0], t.economics.monthsShort[11]];
  const note = (text: string) => <p className="text-xs text-muted">{text}</p>;

  return (
    <div className="space-y-2" data-testid="detail-views">
      {part === 'rest' && (
      <>
      {section('monthly', () => {
        const months = monthlyDetail(panels, weather, analysis, context.temperature);
        const chart = (label: string, pick: (m: (typeof months)[number]) => number | null, format: (v: number | null) => string, color: string) => {
          const values = months.map(pick);
          const known = values.filter((v): v is number => v !== null);
          return (
            <Mini
              label={label}
              peak={format(known.length ? Math.max(...known) : null)}
              ticks={monthTicks}
              columns={values.map((v, i) => ({
                value: v ?? 0,
                color,
                tip: `${t.economics.months[i]}${months[i].diffuseFromModel ? ' *' : ''}\n${format(v)}`,
              }))}
            />
          );
        };
        return (
          <>
            {!real && <p className="text-xs text-accent">{short.noWeather}</p>}
            {chart(short.energy, (m) => m.energyKWh, (v) => `${whole(v)} kWh`, 'var(--chart-sun)')}
            {chart(short.sunlight, (m) => m.sunKWhPerM2, (v) => `${whole(v)} kWh/m²`, 'var(--chart-sun)')}
            <div className="grid grid-cols-2 gap-3">
              {chart(short.cloud, (m) => m.cloudLossPercent, percent, 'var(--chart-grey)')}
              {chart(short.shade, (m) => m.shadeLossPercent, percent, 'var(--chart-bad)')}
              {chart(short.heat, (m) => m.cellTemperatureC, (v) => (v === null ? '—' : `${whole(v)} °C`), 'var(--chart-heat)')}
            </div>
            {real && note(short.averages)}
            {months.some((m) => m.diffuseFromModel) && note(copy.diffuseNote)}
          </>
        );
      })}
      {section('panels', () => {
        const rows = panelDetail(panels);
        const columns = (pick: (p: (typeof rows)[number]) => number | null, format: (v: number | null) => string, color: string) =>
          rows.map((p, index) => ({
            value: pick(p) ?? 0,
            color,
            tip: `${copy.panel} ${p.number}\n${format(pick(p))}`,
            selected: selectedPanelIds.includes(panels[index].id),
            onSelect: () => {
              const state = useSolarStore.getState();
              const id = panels[index].id;
              state.setPlacementMode('select');
              state.setSelectedPanelIds(selectedPanelIds.length === 1 && selectedPanelIds[0] === id ? [] : [id]);
            },
          }));
        const best = (values: (number | null)[]) => Math.max(0, ...values.map((v) => v ?? 0));
        return (
          <>
            <Mini label={short.energy} peak={`${whole(best(rows.map((p) => p.annualKWh)))} kWh`} columns={columns((p) => p.annualKWh, (v) => `${whole(v)} kWh`, 'var(--chart-sun)')} />
            <Mini label={short.shade} peak={percent(best(rows.map((p) => p.shadeLossPercent)))} columns={columns((p) => p.shadeLossPercent, percent, 'var(--chart-bad)')} />
            {note(short.pick)}
          </>
        );
      })}
      {section('roof', () => {
        const parts = [
          { label: t.visual.excellent, value: analysis.excellentArea, color: 'var(--chart-good)' },
          { label: t.visual.good, value: analysis.goodArea, color: 'var(--chart-sun)' },
          { label: t.visual.low, value: analysis.poorArea, color: 'var(--chart-grey)' },
          { label: t.visual.blocked, value: analysis.obstacleArea, color: 'var(--chart-bad)' },
        ];
        return (
          <>
            <SplitBar slices={parts.map((p) => ({ value: p.value, color: p.color, tip: `${p.label}\n${p.value} m²` }))} />
            <Legend items={parts.map((p) => ({ color: p.color, label: `${p.label} ${p.value} m²` }))} />
            <p className="text-center text-xs text-primary font-semibold">{short.total}: {analysis.totalRoofArea} m²</p>
            {note(fillText(short.gaps, { margin: A.roofEdgeMargin, buffer: A.obstacleBufferMargin }))}
          </>
        );
      })}
      {financial.cashFlow &&
        section('cashFlow', () => {
          const flow = financial.cashFlow!;
          const ticks: [string, string] = [fillText(t.economics.yearTick, { year: flow[0].year }), fillText(t.economics.yearTick, { year: flow[flow.length - 1].year })];
          const chart = (label: string, pick: (y: (typeof flow)[number]) => number, color: string) => (
            <Mini
              label={label}
              peak={money(Math.max(...flow.map(pick)))}
              ticks={ticks}
              columns={flow.map((y) => ({ value: pick(y), color, tip: `${fillText(t.economics.yearTick, { year: y.year })}\n${money(pick(y))}` }))}
            />
          );
          return (
            <>
              {chart(short.saved, (y) => y.savings, 'var(--chart-good)')}
              {chart(short.upkeep, (y) => y.upkeep, 'var(--chart-grey)')}
              {note(`${short.inverter} · ${short.constant}`)}
            </>
          );
        })}
      </>
      )}
      {part === 'assumptions' && section('assumptions', () => (
        <>
          <ul className="grid grid-cols-3 gap-2">
            <Tile icon={TrendingDown} value={`${Math.round(A.systemLossFraction * 100)}%`} label={short.loss} />
            <Tile icon={Triangle} value={[...new Set(panels.map((p) => `${Math.round(p.tiltDegrees)}°`))].join(' / ')} label={short.tilt} />
            <Tile icon={Tag} value={`${financial.tariffPerKWh ?? '—'} ${currency}`} label={short.price} />
            <Tile icon={PlugZap} value={financial.tariffModel === 'slab' ? `৳${financial.exportRatePerKWh}` : `${Math.round((financial.exportCreditRatio ?? 0.5) * 100)}%`} label={short.export} />
            <Tile icon={BatteryCharging} value={`${financial.degradationRatePercent ?? 0.5}%`} label={short.ageing} />
            <Tile icon={Wrench} value={formatMoney(financial.annualOMCost, currency)} label={short.upkeepYear} />
            <Tile icon={Zap} value={formatMoney(financial.inverterReplacementCost, currency)} label={short.inverterCost} />
            <Tile icon={Leaf} value={`${environmental.gridEmissionFactorKgPerKWh ?? '—'} kg`} label={short.co2} />
            <Tile icon={Sun} value={String(A.iamAngularLossCoefficient)} label={short.glass} />
            {context.temperature?.modelledMonths.some(Boolean) && <Tile icon={Flame} value={`${A.faimanU0WPerM2K} / ${A.faimanU1WsPerM3K}`} label={short.heatModel} />}
          </ul>
          <p className="flex items-center gap-1.5 text-xs text-accent">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            {short.quote}
          </p>
          <div className="text-xs text-muted break-words">
            <p>{fillText(copy.source, { source: weather.sourceLabel })}</p>
            {environmental.gridEmissionFactorSource && <p>{fillText(copy.co2Source, { source: localizeStoreMessage(environmental.gridEmissionFactorSource, t) })}</p>}
          </div>
        </>
      ))}
    </div>
  );
}
