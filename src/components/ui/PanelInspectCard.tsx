import { useEffect } from 'react';
import { X } from 'lucide-react';
import { PANEL_TYPES } from '../../data/panelTypes';
import { useSolarStore } from '../../store/useSolarStore';
import { useLanguage } from '../../i18n/useLanguage';
import { clearPanelSelection, usePanelInspect } from '../../three/panelInspect';
import { PanelDetails } from './PanelDetails';
import { panelDetailRows } from './panelDetailRows';

/**
 * The touch counterpart of the panel hover card. On phones and tablets it is a one-line strip along
 * the bottom of the 3D view so the roof stays visible; wide screens have room for the full card. It
 * stays until another panel is tapped or it is dismissed. In the U4 phone and portrait-tablet layout
 * (placement "sheet") the same strip sits at the top of the bottom sheet instead of over the roof.
 */
export function PanelInspectCard({ placement = 'canvas' }: { placement?: 'canvas' | 'sheet' }) {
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

  const rows = panelDetailRows(panel, t, { systemSavings, systemKWh, currency });

  return (
    <section
      id="panel-inspect"
      aria-live="polite"
      aria-labelledby="panel-inspect-title"
      className={`${
        placement === 'sheet'
          ? 'relative shrink-0 mb-2 bg-surface-2/60'
          : 'absolute bottom-2 left-2 right-2 max-w-md lg:bottom-auto lg:top-16 lg:left-4 lg:right-auto lg:w-72 z-30 glass-panel bg-surface-1/95 shadow-xl'
      } grid grid-cols-[minmax(0,1fr)_auto] items-center rounded-xl border border-sky-500/50 text-xs text-primary pl-3 py-1 lg:pt-0 lg:pb-2`}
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
      <PanelDetails
        rows={rows}
        variant="inspect"
        className="col-start-1 row-start-2 min-w-0 grid grid-cols-[repeat(3,minmax(0,auto))] justify-between gap-2 lg:col-span-2 lg:block lg:pr-3 lg:space-y-0.5"
      />
    </section>
  );
}
