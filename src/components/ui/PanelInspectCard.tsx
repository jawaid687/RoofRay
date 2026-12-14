import { useEffect } from 'react';
import { X } from 'lucide-react';
import { PANEL_TYPES } from '../../data/panelTypes';
import { useSolarStore } from '../../store/useSolarStore';
import { useLanguage } from '../../i18n/useLanguage';
import { clearPanelSelection, usePanelInspect } from '../../three/panelInspect';
import { formatShadingLossPct, getPanelShadingLossPct } from '../../three/panelYieldView';
import { formatCurrency } from '../../utils/currency';

/**
 * The touch counterpart of the panel hover card. On phones and tablets it is a one-line strip along
 * the bottom of the 3D view so the roof stays visible; wide screens have room for the full card. It
 * stays until another panel is tapped or it is dismissed.
 */
export function PanelInspectCard() {
  const { t } = useLanguage();
  const panelId = usePanelInspect((s) => s.panelId);
  const panel = useSolarStore((s) =>
    s.selectedPanelIds.includes(panelId ?? '') ? s.placedPanels.find((p) => p.id === panelId) : undefined
  );
  const systemSavings = useSolarStore((s) => s.financialResult?.annualSavings ?? 0);
  const systemKWh = useSolarStore((s) => s.energyProfile?.annualGenerationKWh ?? 0);
  const currency = useSolarStore((s) => s.financialResult?.currency ?? s.currency);

  // Placing or filling needs the view to itself, and there a tap means something else
  const isPlacing = useSolarStore((s) => s.placementMode !== 'select');
  useEffect(() => {
    if (isPlacing && panelId) clearPanelSelection();
  }, [isPlacing, panelId]);

  if (!panel) return null;

  const rating = `${panel.wattage} W`;
  const model = PANEL_TYPES.find((type) => type.wattage === panel.wattage)?.name ?? `${t.panelYield.cardTitle} · ${rating}`;
  const orientation = panel.orientation === 'portrait' ? t.panelConfig.portrait : t.panelConfig.landscape;

  const loss = getPanelShadingLossPct(panel);
  const rows = [
    [t.panelYield.energy, panel.annualKWh !== undefined ? `${Math.round(panel.annualKWh)} ${t.common.kwhPerYear}` : '—'],
    [t.panelYield.shadingLoss, formatShadingLossPct(loss)],
    [
      t.panelYield.savingsShare,
      panel.annualKWh !== undefined && systemKWh > 0
        ? `${formatCurrency((systemSavings * panel.annualKWh) / systemKWh, currency)}/yr`
        : '—',
    ],
  ];

  return (
    <section
      id="panel-inspect"
      aria-live="polite"
      aria-labelledby="panel-inspect-title"
      className="absolute bottom-2 left-2 right-2 max-w-md lg:bottom-auto lg:top-16 lg:left-4 lg:right-auto lg:w-72 z-30 grid grid-cols-[1fr_auto] items-center glass-panel bg-surface-1/95 rounded-xl border border-sky-500/50 shadow-xl text-xs text-primary pl-3 py-1 lg:pt-0 lg:pb-2"
    >
      <h2 id="panel-inspect-title" className="col-start-1 row-start-1 min-w-0 font-semibold">
        <span className="block truncate lg:hidden">{model}</span>
        <span className="max-lg:hidden">
          {t.panelYield.cardTitle}
          <span className="ml-2 font-mono font-normal text-secondary">
            {rating} · {orientation}
          </span>
        </span>
      </h2>
      <button
        type="button"
        id="panel-inspect-close"
        onClick={clearPanelSelection}
        aria-label={t.onboarding.close}
        title={t.onboarding.close}
        className="col-start-2 row-start-1 max-lg:row-span-2 w-11 h-11 flex items-center justify-center rounded-lg text-secondary hover:text-white"
      >
        <X className="w-4 h-4" />
      </button>
      <dl className="col-start-1 row-start-2 grid grid-cols-[repeat(3,auto)] justify-between gap-2 lg:col-span-2 lg:block lg:pr-3 lg:space-y-0.5">
        {rows.map(([label, value]) => (
          <div key={label} className="flex flex-col justify-between lg:flex-row lg:gap-3">
            <dt className="text-secondary max-lg:leading-tight">{label}</dt>
            <dd className="font-mono whitespace-nowrap max-lg:text-[15px] max-lg:font-semibold max-[389px]:text-[13px]">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
