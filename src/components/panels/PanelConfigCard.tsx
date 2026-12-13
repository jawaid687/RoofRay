import { useSolarStore } from '../../store/useSolarStore';
import { useLanguage } from '../../i18n/useLanguage';
import { PANEL_TYPES } from '../../data/panelTypes';
import { formatCurrency } from '../../utils/currency';
import { Cpu, Grid } from 'lucide-react';

export function PanelConfigCard() {
  const { t } = useLanguage();
  const selectedPanelTypeId = useSolarStore((s) => s.selectedPanelTypeId);
  const setSelectedPanelType = useSolarStore((s) => s.setSelectedPanelType);
  const placedPanels = useSolarStore((s) => s.placedPanels);
  const maxPossiblePanels = useSolarStore((s) => s.maxPossiblePanels);
  const currency = useSolarStore((s) => s.currency);
  const currentPanel = PANEL_TYPES.find((p) => p.id === selectedPanelTypeId) || PANEL_TYPES[0];

  const totalKW = Math.round((placedPanels.length * currentPanel.wattage) / 10) / 100;
  const orientation = placedPanels[0]?.orientation || 'portrait';

  return (
    <div className="space-y-4">
      {/* Panel Selection Grid */}
      <div className="space-y-2">
        <label className="text-xs font-semibold text-secondary flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <Cpu className="w-3.5 h-3.5 text-accent" />
            {t.panelConfig.title}
          </span>
          <span className="text-xs text-secondary font-mono">{t.panelConfig.demoConfigs}</span>
        </label>

        <div className="grid grid-cols-1 gap-2">
          {PANEL_TYPES.map((panel) => {
            const isSelected = panel.id === selectedPanelTypeId;
            const costFormatted = formatCurrency(
              currency === 'BDT' ? panel.cost * 120 : panel.cost,
              currency
            );

            return (
              <div
                key={panel.id}
                onClick={() => setSelectedPanelType(panel.id)}
                className={`p-3 rounded-xl border cursor-pointer transition-all ${
                  isSelected
                    ? 'border-amber-500 bg-amber-500/10 shadow-md'
                    : 'border-default bg-surface-1/60 hover:bg-slate-800/80 hover:border-strong'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-white">{panel.name}</span>
                    <span className="text-xs font-mono px-1.5 py-0.5 rounded bg-surface-2 text-secondary">
                      {panel.category}
                    </span>
                  </div>
                  <span className="text-xs font-mono font-bold text-accent">
                    {panel.wattage}W
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs text-secondary mt-2 font-mono">
                  <span>
                    {panel.length}m × {panel.width}m
                  </span>
                  <span>{panel.efficiencyPercent}% Eff</span>
                  <span className="text-secondary">{costFormatted}/{t.panelConfig.perModule}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Array Layout Status */}
      <div className="p-3.5 rounded-xl bg-surface-1/60 border border-default space-y-2">
        <div className="flex items-center justify-between text-xs font-semibold text-secondary">
          <span className="flex items-center gap-1.5">
            <Grid className="w-3.5 h-3.5 text-info" />
            {t.energyDemand.installedCapacity}
          </span>
          <span className="text-xs font-mono uppercase text-info bg-sky-950/60 px-2 py-0.5 rounded">
            {orientation === 'portrait' ? t.panelConfig.portrait : t.panelConfig.landscape}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1 font-mono text-xs">
          <div className="bg-bg p-2 rounded-lg border border-default">
            <div className="text-xs text-secondary font-sans">{t.panelConfig.activeModules}</div>
            <div className="text-base font-bold text-white mt-0.5">
              {placedPanels.length}{' '}
              <span className="text-xs text-secondary font-normal">/ {maxPossiblePanels} {t.panelConfig.max}</span>
            </div>
          </div>

          <div className="bg-bg p-2 rounded-lg border border-default">
            <div className="text-xs text-secondary font-sans">{t.energyDemand.installedCapacity}</div>
            <div className="text-base font-bold text-accent mt-0.5">
              {totalKW} <span className="text-xs text-secondary font-normal">kW</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
