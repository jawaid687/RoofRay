import { useSolarStore } from '../../../store/useSolarStore';
import { useLanguage } from '../../../i18n/useLanguage';
import { localizeBuildingName, localizeCity } from '../../../i18n/localize';
import { fillText, formatMoney } from '../../../utils/economicsView';
import { getDefaultFinancialParams } from '../../../utils/currency';
import type { Building } from '../../../types';
import { RoofRayLogo } from '../RoofRayLogo';

/** The installer's page: the parts list behind the installation cost, the example loan and backup. */
export function QuoteSheet({ building }: { building: Building }) {
  const { language, t } = useLanguage();
  const q = t.quote;
  const energy = useSolarStore((s) => s.energyProfile);
  const financial = useSolarStore((s) => s.financialResult);
  const currency = useSolarStore((s) => s.currency);
  const panels = useSolarStore((s) => s.placedPanels);
  const location = useSolarStore((s) => s.location);
  const customCostPerKW = useSolarStore((s) => s.customCostPerKW);
  const customBaseCost = useSolarStore((s) => s.customBaseCost);
  if (panels.length === 0 || !(financial.totalSystemCost > 0)) return null;

  const money = (amount: number) => formatMoney(amount, currency);
  const num = (value: number) => value.toLocaleString(language === 'bn' ? 'bn-BD' : 'en-US');
  const wattage = panels.every((p) => p.wattage === panels[0].wattage) ? panels[0].wattage : null;
  const label = {
    panels: fillText(q.panels, { watt: wattage ?? '—' }),
    inverter: q.inverter,
    mounting: q.mounting,
    installation: q.installation,
  };
  const defaults = getDefaultFinancialParams(currency);
  const loan = financial.loan;
  const backup = energy.backup;
  const date = new Date().toLocaleDateString(language === 'bn' ? 'bn-BD' : 'en-GB', { year: 'numeric', month: 'long', day: 'numeric' });

  return (
    <div className="report-sheet quote-sheet" lang={language} data-testid="quote-sheet">
      <div className="report-head">
        <RoofRayLogo size={30} />
        <p><b>{q.title}</b><br />{localizeBuildingName(building, t)}, {localizeCity(location.city, t)}<br />{date}</p>
      </div>
      <p style={{ marginTop: '3mm' }}>{q.intro}</p>

      <table style={{ marginTop: '3mm' }}>
        <thead>
          <tr><th scope="col" style={{ textAlign: 'left' }}>{q.item}</th><th scope="col">{q.qty}</th><th scope="col">{q.unit}</th><th scope="col">{q.amount}</th></tr>
        </thead>
        <tbody>
          {financial.costBreakdown?.map((line) => (
            <tr key={line.item}>
              <th scope="row">{label[line.item]}</th>
              <td>{num(line.quantity)}</td>
              <td>{money(line.unitPrice)}</td>
              <td>{money(line.amount)}</td>
            </tr>
          ))}
          <tr className="report-total"><th scope="row">{q.total}</th><td /><td /><td>{money(financial.totalSystemCost)}</td></tr>
        </tbody>
      </table>
      <p className="report-small" style={{ marginTop: '1.5mm' }}>
        {financial.costBreakdown
          ? q.pricesNote
          : fillText(q.typedNote, { perKw: money(customCostPerKW ?? defaults.costPerKW), base: money(customBaseCost ?? defaults.baseInstallationCost) })}
      </p>

      {loan && (
        <section className="report-block">
          <h2>{q.finance}</h2>
          <p style={{ marginTop: '1.5mm' }}>{fillText(q.loanLine, { principal: money(loan.principal), rate: loan.ratePercent, years: loan.years })}</p>
          <table>
            <tbody>
              <tr><th scope="row">{q.loanPayment}</th><td>{money(loan.monthlyPayment)}</td></tr>
              <tr><th scope="row">{q.loanSavings}</th><td>{money(loan.monthlySavings)}</td></tr>
              <tr className="report-total"><th scope="row">{q.loanNet}</th><td>{money(loan.monthlyNet)}</td></tr>
            </tbody>
          </table>
        </section>
      )}

      {backup && (
        <section className="report-block">
          <h2>{q.backup}</h2>
          <p style={{ marginTop: '1.5mm' }}>{fillText(q.backupLine, { battery: backup.batteryKWh, load: backup.essentialLoadW, hours: backup.hours.toFixed(1) })}</p>
          <p className="report-small">{q.backupNote}</p>
        </section>
      )}
    </div>
  );
}
