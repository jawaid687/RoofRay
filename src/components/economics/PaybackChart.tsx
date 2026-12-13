import { useState } from 'react';
import { CurrencyCode } from '../../types';
import { fillText, formatMoney, PaybackTimeline } from '../../utils/economicsView';
import { useLanguage } from '../../i18n/useLanguage';

interface PaybackChartProps {
  timeline: PaybackTimeline;
  cost: number;
  currency: CurrencyCode;
}

/** Savings adding up year by year against the one-off installation cost. */
export function PaybackChart({ timeline, cost, currency }: PaybackChartProps) {
  const { t } = useLanguage();
  const copy = t.economics;
  const [picked, setPicked] = useState<number | null>(null);
  const { points, horizon, breakEven } = timeline;

  const top = Math.max(cost, points[points.length - 1].saved) * 1.08;
  const x = (year: number) => (year / horizon) * 100;
  const y = (amount: number) => 100 - (amount / top) * 100;
  const point = points[Math.min(picked ?? horizon, horizon)];
  const difference = point.saved - cost;
  const readout = fillText(difference >= 0 ? copy.paybackReadoutAhead : copy.paybackReadoutToGo, {
    year: point.year,
    saved: formatMoney(point.saved, currency),
    amount: formatMoney(Math.abs(difference), currency),
  });

  return (
    <figure className="space-y-2">
      <figcaption className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-secondary">
        <span className="flex items-center gap-1.5">
          <span className="w-4 h-0.5 bg-success" aria-hidden="true" />
          {copy.savedSoFar}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-4 border-t-2 border-dashed border-control" aria-hidden="true" />
          {copy.installationCost} {formatMoney(cost, currency)}
        </span>
      </figcaption>

      <div className="relative h-32" onMouseLeave={() => setPicked(null)}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full" aria-hidden="true">
          {breakEven !== null && (
            <polygon
              className="fill-success/20"
              points={`${x(breakEven)},${y(cost)} ${x(horizon)},${y(points[horizon].saved)} ${x(horizon)},${y(cost)}`}
            />
          )}
          <line x1="0" x2="100" y1={y(cost)} y2={y(cost)} className="stroke-slate-400" strokeDasharray="4 4" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
          <line x1="0" y1="100" x2="100" y2={y(points[horizon].saved)} className="stroke-success" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          <line x1="0" x2="100" y1="100" y2="100" className="stroke-slate-700" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        </svg>

        {breakEven !== null && (
          <span
            data-testid="break-even"
            className="absolute w-3 h-3 -ml-1.5 -mt-1.5 rounded-full bg-success ring-2 ring-surface-1"
            style={{ left: `${x(breakEven)}%`, top: `${y(cost)}%` }}
            aria-hidden="true"
          />
        )}
        {picked !== null && (
          <span className="absolute inset-y-0 w-px bg-slate-500" style={{ left: `${x(point.year)}%` }} aria-hidden="true" />
        )}

        {/* One hover, tap and keyboard target per year. */}
        <div className="absolute inset-0 flex">
          {points.slice(1).map((p) => (
            <button
              key={p.year}
              type="button"
              className="flex-1 h-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
              aria-label={fillText(copy.yearLabel, { year: p.year, saved: formatMoney(p.saved, currency) })}
              onMouseEnter={() => setPicked(p.year)}
              onFocus={() => setPicked(p.year)}
              onClick={() => setPicked(p.year)}
            />
          ))}
        </div>
      </div>

      <div className="flex justify-between text-xs text-muted">
        <span>{fillText(copy.yearTick, { year: 0 })}</span>
        <span>{fillText(copy.yearTick, { year: horizon })}</span>
      </div>
      <p className="text-xs text-primary" aria-live="polite">{readout}</p>
    </figure>
  );
}
