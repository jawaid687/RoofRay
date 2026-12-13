import { useSolarStore } from '../../store/useSolarStore';
import { useLanguage } from '../../i18n/useLanguage';
import { PANEL_TYPES } from '../../data/panelTypes';
import { formatCurrency } from '../../utils/currency';
import { Cpu, Grid } from 'lucide-react';

export function PanelConfigCard() {
  const { t } = useLanguage();
  const selectedPanelTypeId = useSolarStore((s) => s.selectedPanelTypeId);
  const setSelectedPanelType = useSolarStore((s) => s.setSelectedPanelType);
  const currency = useSolarStore((s) => s.currency);

  return (
    <div className="space-y-2">
      <div className="text-xs font-semibold text-secondary flex items-center gap-1.5">
        <Cpu className="w-4 h-4 text-accent" />
        {t.planner.review.panel}
      </div>
      <p className="text-xs text-muted">{t.planner.panelHelp}</p>

      <div className="grid grid-cols-1 gap-2">
        {PANEL_TYPES.map((panel) => {
          const isSelected = panel.id === selectedPanelTypeId;
          const costFormatted = formatCurrency(
            currency === 'BDT' ? panel.cost * 120 : panel.cost,
            currency
          );

          return (
            <button
              key={panel.id}
              type="button"
              onClick={() => setSelectedPanelType(panel.id)}
              aria-pressed={isSelected}
              className={`w-full text-left p-3 rounded-xl border transition-colors ${
                isSelected ? 'border-amber-500 bg-amber-500/10' : 'border-default bg-surface-1 hover:bg-surface-2'
              }`}
            >
              <span className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-white">{panel.name}</span>
                <span className="text-xs font-mono font-bold text-accent">{panel.wattage}W</span>
              </span>
              <span className="flex flex-wrap items-center justify-between gap-x-3 text-xs text-secondary mt-1 font-mono">
                <span>{panel.length}m × {panel.width}m</span>
                <span>{panel.efficiencyPercent}% Eff</span>
                <span>{costFormatted}{t.panelConfig.perModule}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Size of the generated array. */
export function ArrayStatus() {
  const { t } = useLanguage();
  const selectedPanelTypeId = useSolarStore((s) => s.selectedPanelTypeId);
  const placedPanels = useSolarStore((s) => s.placedPanels);
  const maxPossiblePanels = useSolarStore((s) => s.maxPossiblePanels);
  const currentPanel = PANEL_TYPES.find((p) => p.id === selectedPanelTypeId) || PANEL_TYPES[0];

  const totalKW = Math.round((placedPanels.length * currentPanel.wattage) / 10) / 100;
  const orientation = placedPanels[0]?.orientation || 'portrait';

  if (placedPanels.length === 0) return null;

  return (
    <div className="p-3 rounded-xl bg-surface-1 space-y-2">
      <div className="flex items-center justify-between gap-2 text-xs font-semibold text-secondary">
        <span className="flex items-center gap-1.5">
          <Grid className="w-3.5 h-3.5 text-info" />
          {t.energyDemand.installedCapacity}
        </span>
        <span className="text-xs font-mono text-info">
          {orientation === 'portrait' ? t.panelConfig.portrait : t.panelConfig.landscape}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2 font-mono text-xs">
        <div>
          <div className="text-xs text-secondary font-sans">{t.panelConfig.activeModules}</div>
          <div className="text-base font-bold text-white mt-0.5">
            {placedPanels.length}{' '}
            <span className="text-xs text-secondary font-normal">/ {maxPossiblePanels} {t.panelConfig.max}</span>
          </div>
        </div>
        <div>
          <div className="text-xs text-secondary font-sans">{t.energyDemand.installedCapacity}</div>
          <div className="text-base font-bold text-accent mt-0.5">
            {totalKW} <span className="text-xs text-secondary font-normal">kW</span>
          </div>
        </div>
      </div>
    </div>
  );
}
