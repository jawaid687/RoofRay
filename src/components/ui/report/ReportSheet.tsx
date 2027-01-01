import { useSolarStore } from '../../../store/useSolarStore';
import { usePreferencesStore } from '../../../store/usePreferencesStore';
import { useLanguage } from '../../../i18n/useLanguage';
import { describeDirection, describeRoof, localizeBuildingName, localizeCity } from '../../../i18n/localize';
import { getPanelBounds } from '../../../optimization/manualPlacement';
import { getRoofPlanes, roofPlaneAt } from '../../../simulation/roofShape';
import { SIMULATION_ASSUMPTIONS } from '../../../config/assumptions';
import { getEquatorFacingAzimuthDeg } from '../../../simulation/panelOrientation';
import { formatCurrency, getCurrencySymbol } from '../../../utils/currency';
import { fillText, formatMoney, LIFETIME_YEARS, monthlyEnergy } from '../../../utils/economicsView';
import { aboutNumber, buildReportView } from '../../../utils/reportView';
import type { Building, PlacedPanel } from '../../../types';
import { RoofRayLogo } from '../RoofRayLogo';

const BAR_MM = 13;

/** The roof from above, to scale, north up. */
function RoofPlan({ building: b, panels, label }: { building: Building; panels: PlacedPanel[]; label: string }) {
  const pad = 0.3;
  const slopes = getRoofPlanes(b);
  return (
    <svg className="report-plan" viewBox={`${-b.width / 2 - pad} ${-b.length / 2 - pad} ${b.width + pad * 2} ${b.length + pad * 2}`} role="img" aria-label={label}>
      {slopes.length === 0 && <rect x={-b.width / 2} y={-b.length / 2} width={b.width} height={b.length} fill="#e4e4e4" stroke="#000" strokeWidth="0.16" />}
      {slopes.map((slope, i) => (
        <polygon key={i} points={slope.corners.map(([x, , z]) => `${x},${z}`).join(' ')} fill="#e4e4e4" stroke="#000" strokeWidth="0.12" strokeLinejoin="round" />
      ))}
      {b.roofObstacles.map((o) => (
        <rect key={o.id} x={o.relX - o.width / 2} y={o.relZ - o.length / 2} width={o.width} height={o.length} fill="#444" />
      ))}
      {panels.map((p) => {
        const r = getPanelBounds(p.localX, p.localZ, p.width, p.length, b);
        return <rect key={p.id} x={r.minX} y={r.minZ} width={r.maxX - r.minX} height={r.maxZ - r.minZ} fill="#fff" stroke="#000" strokeWidth="0.07" />;
      })}
    </svg>
  );
}

/** A label starts at its mark, or ends there when the mark is past the middle. */
const markAt = (share: number) => (share > 0.5 ? { right: `${(1 - share) * 100}%` } : { left: `${share * 100}%` });

/** The one-page report: an account the owner can read like a bill, with a short block for the installer. */
export function ReportSheet({ building }: { building: Building }) {
  const { language, t } = useLanguage();
  const copy = t.report;
  const energy = useSolarStore((s) => s.energyProfile);
  const financial = useSolarStore((s) => s.financialResult);
  const currency = useSolarStore((s) => s.currency);
  const panels = useSolarStore((s) => s.placedPanels);
  const layoutStatus = useSolarStore((s) => s.layoutStatus);
  const location = useSolarStore((s) => s.location);
  const weatherFallback = useSolarStore((s) => s.getPanelYieldContext()?.weather.fallbackReason);
  const advanced = usePreferencesStore((s) => s.uiMode) === 'advanced';

  const view = buildReportView({ energy, financial, panels, layoutStatus, weatherFallback });
  const about = (amount: number | undefined) => formatMoney(amount === undefined ? undefined : aboutNumber(amount), currency);
  const count = (value: number) => Math.round(value).toLocaleString(currency === 'BDT' ? 'en-IN' : 'en-US');
  const date = new Date().toLocaleDateString(language === 'bn' ? 'bn-BD' : 'en-GB', { year: 'numeric', month: 'long', day: 'numeric' });

  const head = (
    <div className="report-head">
      <RoofRayLogo size={30} />
      <p><b>{copy.heading}</b><br />{localizeBuildingName(building, t)}, {localizeCity(location.city, t)}<br />{date}</p>
    </div>
  );

  if (view.status !== 'gain' && view.status !== 'loss') {
    const message = { no_plan: copy.noPlan, no_yield: copy.noYield, no_price: copy.noPrice }[view.status];
    return <div className="report-sheet" lang={language}>{head}<h1>{message}</h1></div>;
  }

  const gain = view.status === 'gain';
  const months = monthlyEnergy(energy.monthlyGenerationKWh, energy.monthlyConsumptionKWh);
  const busiest = Math.max(1, ...(months ?? []).map((m) => m.generation));
  const monthName = new Intl.DateTimeFormat(language === 'bn' ? 'bn-BD' : 'en-GB', { month: 'short' });
  const use = count(energy.monthlyConsumptionKWh);
  const tariff = `${getCurrencySymbol(currency)}${(financial.tariffPerKWh ?? 0).toFixed(currency === 'BDT' ? 2 : 3)}`;
  const paidBack = view.payback !== null && view.payback <= LIFETIME_YEARS ? view.payback : null;
  const paidBackText = paidBack === null ? copy.notBack : fillText(copy.paidBack, { n: paidBack });
  const aheadText = view.ahead === null ? '' : fillText(copy.ahead, { n: view.ahead });
  const A = SIMULATION_ASSUMPTIONS;

  // Panels on slopes face where the roof faces; on a flat roof all face the equator
  const slopes = getRoofPlanes(building);
  const usedSlopes = [...new Set(panels.map((p) => roofPlaneAt(building, p.localX, p.localZ)))].filter((i) => i >= 0);
  const facing = slopes.length > 0
    ? usedSlopes.map((i) => fillText(copy.facing, { direction: describeDirection(slopes[i].azimuthDeg, t), tilt: Math.round(slopes[i].tiltDeg) })).join('; ')
    : view.tilt === null ? null : fillText(copy.facing, { direction: getEquatorFacingAzimuthDeg(location.latitude) === 180 ? copy.south : copy.northward, tilt: view.tilt });

  const specs: [string, string | null][] = [
    [copy.system, `${energy.installedCapacityKW} kW${view.wattage ? ` (${energy.panelCount} × ${view.wattage} W)` : ''}`],
    [copy.panelSize, view.panelSize && `${view.panelSize[0]} × ${view.panelSize[1]} m`],
    [copy.position, facing],
    [copy.shade, view.shadeLossPercent === null ? null : `${view.shadeLossPercent}%`],
    [copy.roofSize, slopes.length > 0 ? describeRoof(building, t) : `${building.width} × ${building.length} m`],
    [copy.surplus, fillText(financial.tariffModel === 'slab' ? copy.exportSlab : copy.ofPrice, { pct: Math.round((financial.exportCreditRatio ?? 0) * 100) })],
  ];
  if (advanced) {
    specs.push(
      [copy.gaps, fillText(copy.gapsValue, { edge: A.roofEdgeMargin, gap: A.obstacleBufferMargin })],
      [copy.perKw, `${count(energy.annualGenerationKWh / energy.installedCapacityKW)} kWh/kW`],
      [copy.losses, `${Math.round(A.systemLossFraction * 100)}%`],
      [copy.ageing, fillText(copy.aYear, { n: financial.degradationRatePercent ?? 0 })],
      [copy.method, energy.yieldBasis === 'nasa_power_weather_adjusted' ? copy.methodWeather : copy.methodClear],
    );
  }
  const row = (label: string, value: string, total = false) => (
    <tr className={total ? 'report-total' : undefined}><th scope="row">{label}</th><td>{value}</td></tr>
  );

  return (
    <div className="report-sheet" lang={language}>
      {head}
      <h1>{fillText(gain ? copy.gain : copy.loss, { net: about(Math.abs(view.net)) })}</h1>
      <p>{gain ? copy.gainNote : copy.lossNote}</p>
      {view.notice && <p className="report-notice" role="status">{copy[view.notice]}</p>}

      <div className="report-row">
        <table>
          <caption>{copy.bill}</caption>
          <tbody>
            {row(copy.billNow, about(view.bill.now))}
            {row(copy.billSolar, view.bill.withSolar === 0 ? fillText(copy.nearZero, { zero: formatCurrency(0, currency) }) : about(view.bill.withSolar))}
            {row(copy.billSave, about(view.bill.now - view.bill.withSolar), true)}
          </tbody>
        </table>
        <table>
          <caption>{copy.cost}</caption>
          <tbody>
            {row(copy.install, about(view.cost), true)}
            {row(copy.upkeep, about(financial.annualOMCost))}
            {row(copy.inverter, about(financial.inverterReplacementCost))}
          </tbody>
        </table>
      </div>
      <p className="report-small" style={{ marginTop: '1.5mm' }}>{financial.tariffModel === 'slab' ? copy.billNoteSlab : copy.billNote}</p>

      <section className="report-block">
        <h2>{copy.back}</h2>
        {paidBack === null ? <p style={{ marginTop: '1.5mm' }}>{copy.notBack}</p> : (
          <div className="report-timeline" role="img" aria-label={[paidBackText, aheadText].filter(Boolean).join('. ')}>
            {view.ahead !== null && <i style={{ left: `${(view.ahead / LIFETIME_YEARS) * 100}%` }} />}
            <b style={{ left: `${(paidBack / LIFETIME_YEARS) * 100}%` }} />
            <span className="is-above" style={{ ...markAt(paidBack / LIFETIME_YEARS), fontWeight: 700 }}>{paidBackText}</span>
            <span className="is-below" style={{ left: 0 }}>{copy.today}</span>
            {view.ahead !== null && <span className="is-below" style={{ ...markAt(view.ahead / LIFETIME_YEARS), fontWeight: 700 }}>{aheadText}</span>}
            {(view.ahead ?? 0) <= LIFETIME_YEARS / 2 && <span className="is-below is-end" style={{ right: 0 }}>{copy.years20}</span>}
          </div>
        )}
      </section>

      <div className="report-row report-row-roof">
        <section>
          <h2>{copy.roof}</h2>
          <RoofPlan building={building} panels={panels} label={copy.roof} />
          <p className="report-key report-small">
            <span>
              <svg width="9" height="13" viewBox="0 0 16 24" aria-hidden="true"><path d="M8 1L15 23L8 17L1 23Z" fill="#000" /></svg>
              {copy.north}
            </span>
            <span><i />{copy.keyPanels}</span>
            <span><i className="is-dark" />{copy.keyEquipment}</span>
          </p>
        </section>
        <section>
          <table>
            <caption>{copy.power}</caption>
            <tbody>
              {row(copy.panels, String(energy.panelCount))}
              {row(copy.made, count(aboutNumber(energy.annualGenerationKWh)))}
              {row(copy.share, `${Math.round(energy.solarCoveragePercent)}%`)}
            </tbody>
          </table>
          {months && (
            <>
              <p className="report-small" style={{ marginTop: '2.5mm' }}>{fillText(copy.monthly, { use })}</p>
              <div className="report-months">
                {months.map((m, i) => (
                  <div key={i}>
                    <span>{count(m.generation)}</span>
                    <i style={{ height: `${(m.generation / busiest) * BAR_MM}mm` }} />
                    <span>{monthName.format(new Date(2026, i, 15))}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>
      </div>

      <section className="report-block">
        <h2>{copy.next}</h2>
        <ol className="report-steps">
          <li>{fillText(copy.step1, { use, tariff })}</li>
          <li>{copy.step2}</li>
          <li>{copy.step3}</li>
        </ol>
      </section>

      <section className="report-block">
        <h2>{copy.installer}</h2>
        <dl className="report-specs">
          {specs.map(([label, value]) => value && <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
      </section>

      <p className="report-small report-foot">{copy.foot}</p>
      <div className="report-sign report-small"><span>{copy.checkedBy}</span><span>{copy.signature}</span><span>{copy.date}</span></div>
    </div>
  );
}
