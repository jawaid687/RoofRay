import { useMemo, useState, type ReactNode } from 'react';
import { useSolarStore } from '../../store/useSolarStore';
import { useLanguage } from '../../i18n/useLanguage';
import { localizeStoreMessage } from '../../i18n/localize';
import { Disclosure } from '../ui/Disclosure';
import { SIMULATION_ASSUMPTIONS as A } from '../../config/assumptions';
import { monthlyDetail, panelDetail } from '../../utils/detailView';
import { fillText, formatMoney } from '../../utils/economicsView';

const whole = (v: number | null) => (v === null ? '—' : Math.round(v).toLocaleString());

function Table({ label, head, rows, selection }: {
  label: string;
  head: string[];
  rows: (string | number)[][];
  selection?: { isSelected: (index: number) => boolean; select: (index: number) => void };
}) {
  return (
    <div className="max-h-72 overflow-auto pt-2" role="region" aria-label={label} tabIndex={0}>
      <table className="w-full text-[11px] text-right">
        <thead>
          <tr className="text-muted">
            {head.map((h, i) => (
              <th key={h} scope="col" className={`py-1 px-1 font-medium align-bottom ${i === 0 ? 'text-left' : ''}`}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="text-primary font-mono divide-y divide-default">
          {rows.map((row, index) => (
            <tr key={row[0]}>
              <th scope="row" className="py-1 px-1 text-left font-medium">
                {selection ? (
                  <button
                    type="button"
                    aria-label={`${head[0]} ${row[0]}`}
                    aria-pressed={selection.isSelected(index)}
                    className="px-1 hover:underline aria-pressed:text-info"
                    onClick={() => selection.select(index)}
                  >
                    {row[0]}
                  </button>
                ) : row[0]}
              </th>
              {row.slice(1).map((cell, i) => (
                <td key={i} className="py-1 px-1">{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** U8: Advanced Studio's detail tables, shown only for a current analysis with panels. */
export function DetailViews() {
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
  const [open, setOpen] = useState<string | null>(null);

  if (analysisStatus !== 'analyzed' || !analysis || !context || panels.length === 0) return null;

  const section = (id: keyof typeof copy.titles, body: () => ReactNode) => (
    <Disclosure title={copy.titles[id]} open={open === id} onToggle={() => setOpen(open === id ? null : id)}>
      {open === id && body()}
    </Disclosure>
  );
  const money = (v: number) => formatMoney(v, currency);
  const weather = context.weather;
  const real = weather.basis === 'nasa_power_weather_adjusted';

  return (
    <div className="space-y-2" data-testid="detail-views">
      {section('monthly', () => {
        const months = monthlyDetail(panels, weather, analysis, context.temperature);
        return (
          <>
            <Table
              label={copy.titles.monthly}
              head={[copy.month, copy.sun, copy.cloudLoss, copy.cellTemp, copy.energy, copy.shadeLoss]}
              rows={months.map((m, i) => [
                t.economics.months[i] + (m.diffuseFromModel ? ' *' : ''),
                whole(m.sunKWhPerM2),
                whole(m.cloudLossPercent),
                whole(m.cellTemperatureC),
                whole(m.energyKWh),
                m.shadeLossPercent === null ? '—' : m.shadeLossPercent.toFixed(1),
              ])}
            />
            <p className="text-[11px] text-muted pt-2">{real ? copy.monthlyNote : copy.clearSkyNote}</p>
            {months.some((m) => m.diffuseFromModel) && <p className="text-[11px] text-muted">{copy.diffuseNote}</p>}
          </>
        );
      })}
      {section('panels', () => (
        <Table
          label={copy.titles.panels}
          head={[copy.panel, copy.energyPerYear, copy.shadeLoss]}
          rows={panelDetail(panels).map((p) => [p.number, whole(p.annualKWh), p.shadeLossPercent === null ? '—' : p.shadeLossPercent.toFixed(1)])}
          selection={{
            isSelected: (index) => selectedPanelIds.includes(panels[index].id),
            select: (index) => {
              const state = useSolarStore.getState();
              const id = panels[index].id;
              state.setPlacementMode('select');
              state.setSelectedPanelIds(selectedPanelIds.length === 1 && selectedPanelIds[0] === id ? [] : [id]);
            },
          }}
        />
      ))}
      {section('roof', () => (
        <>
          <Table
            label={copy.titles.roof}
            head={[copy.roofPart, copy.area]}
            rows={[
              [copy.areaExcellent, analysis.excellentArea],
              [copy.areaGood, analysis.goodArea],
              [copy.areaLowSun, analysis.poorArea],
              [copy.areaObstacle, analysis.obstacleArea],
              [copy.areaTotal, analysis.totalRoofArea],
            ]}
          />
          <p className="text-[11px] text-muted pt-2">
            {fillText(copy.roofNote, {
              good: A.goodExposureThreshold * 100,
              excellent: A.excellentExposureThreshold * 100,
              margin: A.roofEdgeMargin,
              buffer: A.obstacleBufferMargin,
            })}
          </p>
        </>
      ))}
      {financial.cashFlow &&
        section('cashFlow', () => (
          <>
            <Table
              label={copy.titles.cashFlow}
              head={[copy.year, copy.energy, copy.savings, copy.upkeep, copy.cumulative]}
              rows={financial.cashFlow!.map((y) => [y.year, whole(y.generationKWh), money(y.savings), money(y.upkeep), money(y.cumulative)])}
            />
            <p className="text-[11px] text-muted pt-2">{copy.cashFlowNote}</p>
          </>
        ))}
      {section('assumptions', () => (
        <ul className="list-disc pl-4 pt-2 space-y-1 text-[11px] text-secondary break-words">
          <li>{fillText(copy.source, { source: weather.sourceLabel })}</li>
          {copy.assumptions.filter((line) => !line.includes('{u0}') || context.temperature?.modelledMonths.some(Boolean)).map((line) => (
            <li key={line}>
              {fillText(line, {
                loss: Math.round(A.systemLossFraction * 100),
                tilt: A.installedPanelTiltDeg,
                iam: A.iamAngularLossCoefficient,
                u0: A.faimanU0WPerM2K,
                u1: A.faimanU1WsPerM3K,
                tariff: `${financial.tariffPerKWh ?? '—'} ${currency}`,
                export: Math.round((financial.exportCreditRatio ?? 0.5) * 100),
                degradation: financial.degradationRatePercent ?? 0.5,
                co2: environmental.gridEmissionFactorKgPerKWh ?? '—',
              })}
            </li>
          ))}
          {environmental.gridEmissionFactorSource && <li>{fillText(copy.co2Source, { source: localizeStoreMessage(environmental.gridEmissionFactorSource, t) })}</li>}
        </ul>
      ))}
    </div>
  );
}
