import { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Palette, RotateCcw } from 'lucide-react';
import { useSolarStore } from '../../store/useSolarStore';
import { useLanguage } from '../../i18n/useLanguage';
import {
  usePanelYieldView,
  getBestPanelKWh,
  getWorstPanelKWh,
  YIELD_COLOR_STOPS,
  YIELD_SCALE_FLOOR,
} from '../../three/panelYieldView';

/**
 * Toggle and legend for the per-panel yield colouring. Shown whenever the selected roof has
 * placed panels, independently of the roof heatmap.
 */
function PanelYieldLegend({ inPopover = false }: { inPopover?: boolean }) {
  const { t } = useLanguage();
  const selectedBuildingId = useSolarStore((s) => s.selectedBuildingId);
  const placedPanels = useSolarStore((s) => s.placedPanels);
  const enabled = usePanelYieldView((s) => s.enabled);
  const setEnabled = usePanelYieldView((s) => s.setEnabled);

  if (!selectedBuildingId || placedPanels.length === 0) return null;

  const best = Math.round(getBestPanelKWh(placedPanels));
  const worst = Math.round(getWorstPanelKWh(placedPanels));
  const total = Math.round(placedPanels.reduce((sum, p) => sum + (p.annualKWh ?? 0), 0));

  return (
    <div
      id="yield-legend"
      className={
        inPopover
          ? 'text-xs text-primary'
          : 'absolute top-2 right-2 lg:top-16 lg:right-4 z-10 glass-panel bg-surface-1/95 rounded-xl p-3 text-xs text-primary pointer-events-auto shadow-xl border border-default w-[220px] max-lg:max-w-[calc(100%-7.5rem)]'
      }
    >
      <button
        onClick={() => {
          // Panel colours and the roof heatmap share the same green/red language, so turning
          // panel colours on hides the roof heatmap to keep the two readings apart.
          if (!enabled) useSolarStore.getState().setShowHeatmap(false);
          setEnabled(!enabled);
        }}
        aria-pressed={enabled}
        className={`w-full flex items-center justify-between gap-2 font-semibold ${inPopover ? 'min-h-11' : ''} ${enabled ? 'text-success' : 'text-primary hover:text-white'}`}
      >
        <span>{t.panelYield.title}</span>
        <span className={`px-1.5 py-0.5 rounded text-xs font-mono border ${enabled ? 'bg-emerald-500/15 border-emerald-500/40' : 'bg-surface-2 border-strong text-secondary'}`}>
          {enabled ? t.panelYield.on : t.panelYield.off}
        </span>
      </button>
      {enabled && (
        <div className="mt-2 space-y-1.5">
          <div
            className="w-full h-2.5 rounded border border-strong/60"
            style={{ background: `linear-gradient(to right, ${YIELD_COLOR_STOPS.join(', ')})` }}
          />
          <div className="flex justify-between text-xs text-secondary">
            <span>{t.panelYield.ofBest.replace('{pct}', String(Math.round(YIELD_SCALE_FLOOR * 100)))}</span>
            <span>{t.panelYield.bestPanel}</span>
          </div>
          <div className="hidden lg:flex justify-between text-xs font-mono text-secondary pt-1 border-t border-default">
            <span>{worst}–{best} {t.common.kwhPerYear}</span>
            <span className="text-accent">Σ {total.toLocaleString()}</span>
          </div>
          <div className="hidden lg:block text-xs text-secondary">{t.panelYield.hint}</div>
        </div>
      )}
    </div>
  );
}

export function HeatmapLegend() {
  const [isOpen, setIsOpen] = useState(false);
  const { t } = useLanguage();
  const showHeatmap = useSolarStore((s) => s.showHeatmap);
  const selectedBuildingId = useSolarStore((s) => s.selectedBuildingId);

  if (!showHeatmap || !selectedBuildingId) return <PanelYieldLegend />;

  return (
    <>
    <PanelYieldLegend />
    <div data-tour="heatmap-legend" className="max-lg:z-20 absolute top-14 left-2 lg:top-16 lg:left-4 max-h-[calc(100%-4rem)] overflow-y-auto lg:max-h-none lg:overflow-visible z-10 glass-panel bg-surface-1/95 rounded-xl p-3 text-xs text-primary pointer-events-auto shadow-xl border border-default max-w-[260px]">
      {/* Narrow screens: the key opens on request so it does not cover the roof */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        className="lg:hidden w-full flex items-center justify-between gap-2 font-semibold"
      >
        <span>{t.viewportControls.heatmap}</span>
        {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
      </button>
      <div className={`${isOpen ? 'block mt-2' : 'hidden'} lg:block lg:mt-0`}>
      <HeatmapKeyBody />
      </div>
    </div>
    </>
  );
}

/** The heatmap key for the current mode (live, monthly or annual). */
function HeatmapKeyBody() {
  const { t } = useLanguage();
  const heatmapMode = useSolarStore((s) => s.heatmapMode);
  const liveShading = useSolarStore((s) => s.liveShading);
  const annualAnalysisResult = useSolarStore((s) => s.annualAnalysisResult);
  const selectedMonth = useSolarStore((s) => s.selectedMonth);
  const monthName = t.locationTime?.monthNames?.[selectedMonth] || 'Month';

  return (
    <>
        <div className="font-semibold text-primary mb-2 flex items-center justify-between gap-4">
          <span>
            {heatmapMode === 'live'
              ? t.heatmapLegend.liveShadingPass
              : heatmapMode === 'monthly'
              ? `${monthName} ${t.heatmapLegend.insolation}`
              : t.heatmapLegend.annualExposure}
          </span>
          <span className="text-xs text-accent font-mono">
            {heatmapMode === 'live' ? t.heatmapLegend.instantRaycast : t.heatmapLegend.clearSkyEstimate}
          </span>
        </div>

        {heatmapMode === 'live' ? (
          <div className="space-y-1.5 font-mono text-xs">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-400"></span>
              <span className="text-secondary font-sans">{t.heatmapLegend.litBySun}</span>
              <span className="text-success ml-auto font-mono text-xs">
                {liveShading ? `${liveShading.litCellsCount} ${t.planner.expert.cells}` : t.heatmapLegend.unobstructed}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-sm bg-rose-500"></span>
              <span className="text-secondary font-sans">{t.heatmapLegend.inShadow}</span>
              <span className="text-danger ml-auto font-mono text-xs">
                {liveShading ? `${liveShading.shadedCellsCount} ${t.planner.expert.cells}` : t.heatmapLegend.occluded}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-sm bg-slate-600 border border-slate-500"></span>
              <span className="text-secondary font-sans">{t.heatmapLegend.rooftopObstacle}</span>
              <span className="text-secondary ml-auto font-mono text-xs">{t.heatmapLegend.blocked}</span>
            </div>
          </div>
        ) : heatmapMode === 'monthly' ? (
          <div className="space-y-2 font-mono text-xs">
            <div className="text-xs text-secondary flex items-center justify-between font-sans">
              <span>{t.heatmapLegend.monthlyAvg}</span>
              <span className="font-bold text-accent font-mono">
                {annualAnalysisResult
                  ? `${annualAnalysisResult.monthlyAveragesKWhPerM2[selectedMonth]} kWh/m²`
                  : t.heatmapLegend.runAnalysis}
              </span>
            </div>

            {/* Continuous Insolation Color Gradient Bar */}
            <div className="space-y-1">
              <div className="w-full h-2.5 rounded bg-gradient-to-r from-[#1e1b4b] via-[#0284c7] via-50% via-[#f59e0b] to-[#fef08a] border border-strong/60" />
              <div className="flex justify-between text-xs text-secondary font-sans">
                <span>{t.heatmapLegend.shadedLow}</span>
                <span>{t.heatmapLegend.moderate}</span>
                <span>{t.heatmapLegend.peakSun}</span>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1 border-t border-default">
              <span className="w-2.5 h-2.5 rounded-sm bg-slate-600 border border-slate-500"></span>
              <span className="text-secondary font-sans">{t.heatmapLegend.rooftopObstacle}</span>
              <span className="text-secondary ml-auto font-mono text-xs">{t.heatmapLegend.blocked}</span>
            </div>
          </div>
        ) : (
          <div className="space-y-1.5 font-mono text-xs">
            {annualAnalysisResult && (
              <div className="text-xs text-secondary flex items-center justify-between pb-1 mb-1 border-b border-default font-sans">
                <span>{t.heatmapLegend.annualAverage}:</span>
                <span className="font-bold text-info font-mono">
                  {annualAnalysisResult.averageAnnualKWhPerM2} kWh/m²/yr
                </span>
              </div>
            )}

            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-400"></span>
              <span className="text-secondary font-sans">{t.heatmapLegend.excellentExposure}</span>
              <span className="text-secondary ml-auto font-mono text-xs">≥ 80%</span>
            </div>

            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-sm bg-accent"></span>
              <span className="text-secondary font-sans">{t.heatmapLegend.goodExposure}</span>
              <span className="text-secondary ml-auto font-mono text-xs">60–79%</span>
            </div>

            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-sm bg-rose-500"></span>
              <span className="text-secondary font-sans">{t.heatmapLegend.poorShaded}</span>
              <span className="text-secondary ml-auto font-mono text-xs">&lt; 60%</span>
            </div>

            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-sm bg-slate-600 border border-slate-500"></span>
              <span className="text-secondary font-sans">{t.heatmapLegend.obstacleZone}</span>
              <span className="text-secondary ml-auto font-mono text-xs">{t.heatmapLegend.blocked}</span>
            </div>

            <div className="pt-1.5 border-t border-default flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-sm border border-sky-400 bg-sky-500/20"></span>
              <span className="text-info font-sans text-xs">{t.heatmapLegend.recommendedZone}</span>
            </div>
          </div>
        )}
    </>
  );
}

/**
 * U4 phone and portrait-tablet layout: one chip at the top left of the 3D view replaces the floating
 * yield legend and heatmap key. It opens a small popover holding both (Escape or a second tap closes).
 */
export function LegendChip() {
  const { t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const showHeatmap = useSolarStore((s) => s.showHeatmap);
  const selectedBuildingId = useSolarStore((s) => s.selectedBuildingId);
  const hasPanels = useSolarStore((s) => s.placedPanels.length > 0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const showKey = showHeatmap && !!selectedBuildingId;
  const showYield = !!selectedBuildingId && hasPanels;
  const visible = showKey || showYield;

  useEffect(() => {
    if (!isOpen) return;
    const onDown = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setIsOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [isOpen]);

  useEffect(() => {
    if (!visible) setIsOpen(false);
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      ref={wrapRef}
      data-tour="heatmap-legend"
      className="absolute top-2 left-2 z-20 max-w-[calc(100%-4.5rem)] pointer-events-auto"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && isOpen) {
          e.stopPropagation();
          setIsOpen(false);
          buttonRef.current?.focus();
        }
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        id="legend-chip"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-controls="legend-popover"
        className="min-h-11 px-3 rounded-xl glass-panel bg-surface-1/95 border border-default shadow-xl flex items-center gap-2 text-xs font-semibold text-primary"
      >
        <Palette className="w-4 h-4 text-accent" aria-hidden="true" />
        <span>{t.app.legendChip}</span>
        {isOpen ? <ChevronUp className="w-4 h-4" aria-hidden="true" /> : <ChevronDown className="w-4 h-4" aria-hidden="true" />}
      </button>
      {isOpen && (
        <div
          id="legend-popover"
          role="region"
          aria-labelledby="legend-chip"
          className="mt-2 w-[min(17rem,calc(100vw-1rem))] overflow-y-auto glass-panel bg-surface-1/95 rounded-xl border border-default shadow-xl p-3 space-y-3 text-xs text-primary"
          style={{ maxHeight: 'max(8rem, calc(50dvh - 8rem))' }}
        >
          {showYield && <PanelYieldLegend inPopover />}
          {showKey && (
            <div className={showYield ? 'pt-3 border-t border-default' : ''}>
              <HeatmapKeyBody />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** U4: the camera reset as a chip at the top right of the 3D view (the header button is in the menu on phones). */
export function CameraResetChip() {
  const { t } = useLanguage();
  const resetToDefaultView = useSolarStore((s) => s.resetToDefaultView);
  return (
    <button
      type="button"
      id="camera-reset-chip"
      onClick={resetToDefaultView}
      aria-label={t.nav.resetCamera}
      title={t.nav.resetCamera}
      className="absolute top-2 right-2 z-20 w-11 h-11 rounded-xl glass-panel bg-surface-1/95 border border-default shadow-xl flex items-center justify-center text-secondary hover:text-primary pointer-events-auto"
    >
      <RotateCcw className="w-4 h-4" aria-hidden="true" />
    </button>
  );
}
