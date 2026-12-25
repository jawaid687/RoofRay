import { useEffect, useState } from 'react';
import {
  MousePointer,
  PlusSquare,
  Maximize2,
  RotateCw,
  Undo2,
  Redo2,
  Trash2,
  Sparkles,
  Eye,
  EyeOff,
  AlertTriangle,
  CheckCircle2,
  X,
} from 'lucide-react';
import { useSolarStore } from '../../store/useSolarStore';
import { useLanguage } from '../../i18n/useLanguage';
import { startOnce } from '../../tour/tourSteps';
import { Disclosure } from '../ui/Disclosure';

export function ManualLayoutPanel() {
  const { t } = useLanguage();
  const [showKeys, setShowKeys] = useState(false);
  const getSelectedBuilding = useSolarStore((s) => s.getSelectedBuilding);
  const getCurrentPanelType = useSolarStore((s) => s.getCurrentPanelType);

  const placementMode = useSolarStore((s) => s.placementMode);
  const setPlacementMode = useSolarStore((s) => s.setPlacementMode);
  const panelOrientation = useSolarStore((s) => s.panelOrientation);
  const setPanelOrientation = useSolarStore((s) => s.setPanelOrientation);
  const rotatePanel = useSolarStore((s) => s.rotatePanel);

  const showBestSpots = useSolarStore((s) => s.showBestSpots);
  const setShowBestSpots = useSolarStore((s) => s.setShowBestSpots);
  const suggestNextManualPanel = useSolarStore((s) => s.suggestNextManualPanel);

  const placedPanels = useSolarStore((s) => s.placedPanels);
  const selectedPanelIds = useSolarStore((s) => s.selectedPanelIds);
  const setSelectedPanelIds = useSolarStore((s) => s.setSelectedPanelIds);
  const deleteSelectedPanels = useSolarStore((s) => s.deleteSelectedPanels);
  const clearAllPanels = useSolarStore((s) => s.clearAllPanels);
  const undo = useSolarStore((s) => s.undo);
  const redo = useSolarStore((s) => s.redo);
  const history = useSolarStore((s) => s.history);

  const building = getSelectedBuilding();
  const panelType = getCurrentPanelType();

  const hasBuilding = !!building;
  useEffect(() => {
    if (hasBuilding) startOnce('manual');
  }, [hasBuilding]);

  if (!building) {
    return (
      <div className="p-4 text-center text-secondary text-xs">
        {t.manualLayout.selectBuildingPrompt}
      </div>
    );
  }

  // Calculate layout statistics
  const totalCapacityKW = Math.round((placedPanels.length * panelType.wattage) / 10) / 100;
  const avgExposure =
    placedPanels.length > 0
      ? Math.round((placedPanels.reduce((sum, p) => sum + p.exposureScore, 0) / placedPanels.length) * 100)
      : 0;

  // Check for string mismatch / low-exposure panels (< 60% exposure or >20% below average)
  const lowExposurePanels = placedPanels.filter((p) => p.exposureScore < 0.60);
  const avgExposureDecimal = avgExposure / 100;
  const mismatchedPanels = placedPanels.filter(
    (p) => avgExposureDecimal - p.exposureScore > 0.20
  );
  const hasStringMismatch = lowExposurePanels.length > 0 || mismatchedPanels.length > 0;

  // Selected panel details (if exactly one selected)
  const singleSelectedPanel =
    selectedPanelIds.length === 1
      ? placedPanels.find((p) => p.id === selectedPanelIds[0])
      : null;

  const tools = [
    { mode: 'select', tour: 'manual-select-mode', icon: MousePointer, label: t.manualLayout.selectMove },
    { mode: 'place', tour: 'manual-place-mode', icon: PlusSquare, label: t.manualLayout.placePanel },
    { mode: 'fill', tour: undefined, icon: Maximize2, label: t.manualLayout.fillZone },
  ] as const;
  const shapes = [
    { value: 'portrait', label: t.visual.tall, shape: 'w-3.5 h-6' },
    { value: 'landscape', label: t.visual.wide, shape: 'w-6 h-3.5' },
  ] as const;
  const tile = 'min-w-0 min-h-16 p-2 rounded-xl border flex flex-col items-center justify-center gap-1.5 text-xs font-semibold text-center leading-tight transition-colors';
  const choice = (on: boolean) => (on ? 'border-amber-500 bg-amber-500/10 text-primary' : 'border-default bg-surface-1 hover:bg-surface-2 text-secondary');
  const small = 'min-h-11 rounded-xl border border-default bg-surface-1 hover:bg-surface-2 text-primary disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1.5';
  const shaded = new Set([...lowExposurePanels, ...mismatchedPanels].map((p) => p.id)).size;
  const figures = [
    { label: t.manualLayout.modulePlural, value: String(placedPanels.length) },
    { label: t.visual.power, value: `${totalCapacityKW} kW` },
    { label: t.visual.sunlight, value: `${avgExposure}%` },
  ];

  return (
    <div className="manual-studio space-y-3 text-xs font-sans">
      {/* Tools (FR-7.1) */}
      <div data-tour="manual-tools" className="grid grid-cols-3 gap-2">
        {tools.map(({ mode, tour, icon: Icon, label }) => (
          <button key={mode} type="button" data-tour={tour} onClick={() => setPlacementMode(mode)} aria-pressed={placementMode === mode} className={`${tile} ${choice(placementMode === mode)}`}>
            <Icon className="w-5 h-5" aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* Panel shape and turning (FR-7.5) */}
      <div data-tour="manual-orientation" className="grid grid-cols-3 gap-2">
        {shapes.map(({ value, label, shape }) => (
          <button key={value} type="button" onClick={() => setPanelOrientation(value)} aria-pressed={panelOrientation === value} className={`${tile} ${choice(panelOrientation === value)}`}>
            <span className="h-6 flex items-center" aria-hidden="true">
              <span className={`block rounded-sm border ${shape} ${panelOrientation === value ? 'bg-accent/70 border-amber-300' : 'bg-info/30 border-info/60'}`} />
            </span>
            <span>{label}</span>
          </button>
        ))}
        <button type="button" onClick={rotatePanel} title={t.manualLayout.rotate} className={`${tile} ${choice(false)}`}>
          <RotateCw className="w-5 h-5" aria-hidden="true" />
          <span>{t.visual.turn}</span>
        </button>
      </div>

      {/* Undo, redo, delete (FR-7.7) */}
      <div data-tour="manual-history" className="grid grid-cols-3 gap-2">
        <button type="button" onClick={undo} disabled={history.past.length === 0} title={t.manualLayout.undo} aria-label={t.manualLayout.undoAction} className={small}>
          <Undo2 className="w-4 h-4" aria-hidden="true" />
        </button>
        <button type="button" onClick={redo} disabled={history.future.length === 0} title={t.manualLayout.redo} aria-label={t.manualLayout.redoAction} className={small}>
          <Redo2 className="w-4 h-4" aria-hidden="true" />
        </button>
        {selectedPanelIds.length > 0 ? (
          <button type="button" onClick={deleteSelectedPanels} title={t.manualLayout.delete} aria-label={t.manualLayout.delButton} className={`${small} !text-danger !border-red-500/40`}>
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            <span className="tabular-nums">{selectedPanelIds.length}</span>
          </button>
        ) : (
          <button type="button" onClick={clearAllPanels} disabled={placedPanels.length === 0} title={t.manualLayout.clearAll} aria-label={t.manualLayout.clearAll} className={small}>
            <Trash2 className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Best spot (FR-7.6) */}
      <div data-tour="manual-smart" className="flex gap-2">
        <button type="button" onClick={suggestNextManualPanel} className="flex-1 min-h-11 px-3 rounded-xl font-bold bg-action hover:bg-action-hover text-onaction flex items-center justify-center gap-1.5">
          <Sparkles className="w-4 h-4" aria-hidden="true" />
          {t.manualLayout.suggestNext}
        </button>
        <button
          type="button"
          onClick={() => setShowBestSpots(!showBestSpots)}
          aria-pressed={showBestSpots}
          title={showBestSpots ? t.manualLayout.hideSpots : t.manualLayout.showBestSpots}
          aria-label={showBestSpots ? t.manualLayout.hideSpots : t.manualLayout.showBestSpots}
          className={`${small} px-3.5 ${showBestSpots ? '!border-amber-500 !text-accent' : ''}`}
        >
          {showBestSpots ? <Eye className="w-4 h-4" aria-hidden="true" /> : <EyeOff className="w-4 h-4" aria-hidden="true" />}
        </button>
      </div>

      {/* The layout in three figures (FR-7.8) */}
      <div data-tour="manual-setbacks" className="space-y-2">
        <dl className="grid grid-cols-3 gap-2">
          {figures.map((f) => (
            <div key={f.label} className="rounded-xl border border-default bg-surface-1 p-2 text-center">
              <dt className="text-[11px] text-muted capitalize">{f.label}</dt>
              <dd className="text-sm font-bold text-primary tabular-nums">{f.value}</dd>
            </div>
          ))}
        </dl>
        {hasStringMismatch && (
          <p
            className="flex items-center gap-1.5 text-accent"
            title={`${t.manualLayout.stringMismatchTitle}: ${lowExposurePanels.length > 0 ? t.manualLayout.lowExposureWarning.replace('{count}', String(lowExposurePanels.length)) : ''} ${mismatchedPanels.length > 0 ? `${mismatchedPanels.length} ${t.manualLayout.mismatchWarning}` : ''}`}
          >
            <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
            {t.visual.lessSun.replace('{count}', String(shaded))}
          </p>
        )}
      </div>

      {/* The one selected panel (FR-7.8) */}
      {singleSelectedPanel && (
        <div className="rounded-xl border border-sky-500/40 bg-sky-950/20 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-info flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              {t.manualLayout.selectedPanel}
            </span>
            <button type="button" onClick={() => setSelectedPanelIds([])} title={t.manualLayout.deselect} aria-label={t.manualLayout.deselect} className="p-1 text-secondary hover:text-primary">
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
          <div className="h-2 rounded-full bg-surface-2 overflow-hidden" aria-hidden="true">
            <div className="h-full rounded-full bg-accent" style={{ width: `${Math.round(singleSelectedPanel.exposureScore * 100)}%` }} />
          </div>
          <div className="flex justify-between text-primary tabular-nums">
            <span>{t.visual.sunlight} {Math.round(singleSelectedPanel.exposureScore * 100)}%</span>
            {singleSelectedPanel.annualKWh !== undefined && <span className="font-bold">~{singleSelectedPanel.annualKWh} {t.common.kwhPerYear}</span>}
          </div>
        </div>
      )}

      <Disclosure title={t.manualLayout.shortcutsTitle} open={showKeys} onToggle={() => setShowKeys(!showKeys)}>
        <div className="grid grid-cols-2 gap-x-2 gap-y-1 pt-3 text-secondary">
          {[
            ['Q / E / T', t.manualLayout.rotate90],
            ['Del', t.manualLayout.removePanel],
            ['Ctrl+Z', t.manualLayout.undoAction],
            ['Ctrl+Y', t.manualLayout.redoAction],
            ['Ctrl+A', t.manualLayout.selectAllAction],
            ['Drag', t.manualLayout.moveSlotAction],
          ].map(([key, action]) => (
            <div key={key}>
              <span className="font-mono font-bold">{key}</span> {action}
            </div>
          ))}
        </div>
      </Disclosure>
    </div>
  );
}
