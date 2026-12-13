import { useState } from 'react';
import { chartMaximum, fillText, MonthEnergy } from '../../utils/economicsView';
import { useLanguage } from '../../i18n/useLanguage';

// Series colours checked for colour-blind separation and contrast on surface-1.
const GENERATION = 'bg-[#C98500]';
const CONSUMPTION = 'bg-[#3987E5]';

const kWh = (value: number) => Math.round(value).toLocaleString();

export function MonthlyEnergyChart({ months }: { months: MonthEnergy[] }) {
  const { t } = useLanguage();
  const copy = t.economics;
  const [picked, setPicked] = useState<number | null>(null);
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
      <figcaption className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-secondary">
        <span className="flex items-center gap-1.5">
          <span className={`w-2.5 h-2.5 rounded-sm ${GENERATION}`} aria-hidden="true" />
          {copy.solarGeneration}
        </span>
        {hasUse && (
          <span className="flex items-center gap-1.5">
            <span className={`w-2.5 h-2.5 rounded-sm ${CONSUMPTION}`} aria-hidden="true" />
            {copy.yourUse}
          </span>
        )}
      </figcaption>

      <p className="text-xs text-muted">{fillText(copy.chartScale, { max: kWh(max) })}</p>

      <div className="flex items-end gap-0 sm:gap-1 h-32 border-b border-strong" onMouseLeave={() => setPicked(null)}>
        {months.map((m, i) => (
          <button
            key={i}
            type="button"
            data-testid="month-column"
            aria-label={describe(i)}
            onMouseEnter={() => setPicked(i)}
            onFocus={() => setPicked(i)}
            onClick={() => setPicked(i)}
            className={`flex-1 min-w-0 h-full flex items-end justify-center gap-px rounded-t transition-colors ${
              picked === i ? 'bg-surface-2' : ''
            } focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent`}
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

      <p className="text-xs text-primary min-h-[2rem]" aria-live="polite">
        {picked === null ? copy.monthHint : describe(picked)}
      </p>

      <details className="text-xs">
        <summary className="cursor-pointer select-none text-secondary hover:text-primary py-1">{copy.showTable}</summary>
        <table className="w-full mt-1 tabular-nums">
          <thead className="text-muted">
            <tr>
              <th scope="col" className="text-left font-medium py-1">{copy.month}</th>
              <th scope="col" className="text-right font-medium">{copy.solarColumn}</th>
              {hasUse && <th scope="col" className="text-right font-medium">{copy.useColumn}</th>}
              {hasUse && <th scope="col" className="text-right font-medium">{copy.differenceColumn}</th>}
            </tr>
          </thead>
          <tbody className="text-secondary">
            {months.map((m, i) => (
              <tr key={i} className="border-t border-default">
                <th scope="row" className="text-left font-normal py-1">{copy.months[i]}</th>
                <td className="text-right">{kWh(m.generation)}</td>
                {m.consumption !== null && <td className="text-right">{kWh(m.consumption)}</td>}
                {m.difference !== null && (
                  <td className="text-right text-primary">
                    {Math.round(m.difference) > 0 ? '+' : Math.round(m.difference) < 0 ? '−' : ''}
                    {kWh(Math.abs(m.difference))}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
