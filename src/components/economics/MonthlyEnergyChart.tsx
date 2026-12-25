import { chartMaximum, fillText, MonthEnergy } from '../../utils/economicsView';
import { useLanguage } from '../../i18n/useLanguage';
import { useTip } from '../charts/useTip';
import { Legend } from '../charts';

// Series colours checked for colour-blind separation and contrast on surface-1.
const GENERATION = 'bg-[var(--chart-sun)]';
const CONSUMPTION = 'bg-[var(--chart-grey)]';

export function MonthlyEnergyChart({ months }: { months: MonthEnergy[] }) {
  const { t } = useLanguage();
  const copy = t.economics;
  const { bind, node } = useTip();
  const kWh = (value: number) => Math.round(value).toLocaleString();
  const max = chartMaximum(months);
  const hasUse = months[0].consumption !== null;

  const describe = (index: number) => {
    const { generation, consumption, difference } = months[index];
    const base = { month: copy.months[index], generation: kWh(generation) };
    if (consumption === null || difference === null) return fillText(copy.monthGenerationOnly, base);
    return fillText(difference >= 0 ? copy.monthSurplus : copy.monthShortfall, {
      ...base,
      use: kWh(consumption),
      difference: kWh(Math.abs(difference)),
    });
  };

  return (
    <figure className="space-y-2">
      <div className="flex items-end gap-0 sm:gap-1 h-32 border-b border-strong">
        {months.map((m, i) => (
          <button
            key={i}
            type="button"
            data-testid="month-column"
            {...bind(describe(i))}
            aria-label={describe(i)}
            className="flex-1 min-w-0 h-full flex items-end justify-center gap-px rounded-t hover:bg-surface-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          >
            <span className={`w-2/5 max-w-[10px] rounded-t ${GENERATION}`} style={{ height: `${(m.generation / max) * 100}%` }} />
            {m.consumption !== null && (
              <span className={`w-2/5 max-w-[10px] rounded-t ${CONSUMPTION}`} style={{ height: `${(m.consumption / max) * 100}%` }} />
            )}
          </button>
        ))}
      </div>
      <div className="flex gap-0 sm:gap-1" aria-hidden="true">
        {copy.monthsShort.map((label) => (
          <span key={label} className="flex-1 min-w-0 text-center text-xs text-muted leading-tight">
            {label}
          </span>
        ))}
      </div>

      <Legend items={[{ color: 'var(--chart-sun)', label: copy.solarColumn }, ...(hasUse ? [{ color: 'var(--chart-grey)', label: copy.useColumn }] : [])]} />
      {node}
    </figure>
  );
}
