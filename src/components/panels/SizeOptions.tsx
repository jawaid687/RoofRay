import { useMemo } from 'react';
import { useSolarStore } from '../../store/useSolarStore';
import { usePlannerStore } from '../../store/usePlannerStore';
import { useLanguage } from '../../i18n/useLanguage';
import { fillText, formatMoney } from '../../utils/economicsView';

/** Small, My use and Full roof side by side; one tap lays out the chosen size. */
export function SizeOptions() {
  const t = useLanguage((s) => s.t);
  const currency = useSolarStore((s) => s.currency);
  const buildSizeOptions = useSolarStore((s) => s.buildSizeOptions);
  // Anything that changes a size's panels or price reruns the three options.
  const analysisResults = useSolarStore((s) => s.analysisResults);
  const financial = useSolarStore((s) => s.financialResult);
  const monthly = useSolarStore((s) => s.monthlyConsumptionKWh);
  const placed = useSolarStore((s) => s.placedPanels);
  const layoutStatus = useSolarStore((s) => s.layoutStatus);
  const mode = useSolarStore((s) => s.optimizationMode);
  const options = useMemo(
    () => buildSizeOptions(),
    [buildSizeOptions, analysisResults, financial, monthly, placed, layoutStatus, mode, currency]
  );
  if (!options) return null;

  const choose = (m: typeof options[number]['mode']) => {
    useSolarStore.getState().setOptimizationMode(m);
    void usePlannerStore.getState().generate();
  };

  return (
    <div data-testid="size-options" role="group" aria-label={t.sizes.title} className="grid grid-cols-3 gap-2">
      {options.map((o) => (
        <div
          key={o.id}
          data-testid="size-option"
          data-size={o.id}
          className={`rounded-xl border p-2.5 flex flex-col gap-1 ${o.current ? 'border-amber-500 bg-amber-500/10' : 'border-default bg-surface-1'}`}
        >
          <div className="text-xs font-semibold text-secondary">{t.sizes[o.id]}</div>
          <div className="text-lg font-bold tabular-nums text-primary">{o.kw} kW</div>
          <div className="text-xs tabular-nums text-primary">{formatMoney(o.cost, currency)}</div>
          <div className="text-xs tabular-nums text-accent">{fillText(t.sizes.perMonth, { amount: formatMoney(o.monthlySaving, currency) })}</div>
          {o.current ? (
            <span className="mt-auto text-xs font-semibold text-accent">{t.sizes.current}</span>
          ) : (
            <button
              type="button"
              onClick={() => choose(o.mode)}
              className="mt-auto min-h-[32px] rounded-lg border border-control text-xs font-semibold text-primary hover:bg-surface-2"
            >
              {t.sizes.use}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
