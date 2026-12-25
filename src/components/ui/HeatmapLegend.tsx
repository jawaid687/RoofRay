import { ROOF_COLORS } from '../../utils/roofColors';
import { useSolarStore } from '../../store/useSolarStore';
import { useLanguage } from '../../i18n/useLanguage';
import { RotateCcw } from 'lucide-react';
import {
  usePanelYieldView,
  getBestPanelKWh,
  getWorstPanelKWh,
  YIELD_COLOR_STOPS,
  YIELD_SCALE_FLOOR,
} from '../../three/panelYieldView';

/** Shows one of the two roof colourings. The store already keeps them from showing together. */
export function chooseRoofColours(view: 'panels' | 'exposure') {
  const solar = useSolarStore.getState();
  if (view === 'panels') {
    solar.setShowHeatmap(false);
    usePanelYieldView.getState().setEnabled(true);
  } else {
    solar.setHeatmapMode('annual');
    solar.setShowHeatmap(true);
  }
}

/** Legend for the per-panel yield colouring. */
function PanelYieldLegend({ compact }: { compact: boolean }) {
  const { t } = useLanguage();
  const placedPanels = useSolarStore((s) => s.placedPanels);

  const best = Math.round(getBestPanelKWh(placedPanels));
  const worst = Math.round(getWorstPanelKWh(placedPanels));
  const total = Math.round(placedPanels.reduce((sum, p) => sum + (p.annualKWh ?? 0), 0));

  return (
    <div id="yield-legend" className="space-y-1.5 text-xs text-primary">
          <div
            className="w-full h-2.5 rounded border border-strong/60"
            style={{ background: `linear-gradient(to right, ${YIELD_COLOR_STOPS.join(', ')})` }}
          />
          <div className="flex justify-between text-xs text-secondary">
            <span>{t.panelYield.ofBest.replace('{pct}', String(Math.round(YIELD_SCALE_FLOOR * 100)))}</span>
            <span>{t.panelYield.bestPanel}</span>
          </div>
          {!compact && (
            <>
            <div className="flex justify-between text-xs tabular-nums text-secondary pt-1 border-t border-default">
              <span>{worst}–{best} {t.common.kwhPerYear}</span>
              <span className="text-accent">Σ {total.toLocaleString()}</span>
            </div>
            <div className="text-xs text-secondary">{t.panelYield.hint}</div>
            </>
          )}
    </div>
  );
}

/** The heatmap key for the current mode (live, monthly or annual). */
function HeatmapKeyBody({ compact, titled }: { compact: boolean; titled: boolean }) {
  const { t } = useLanguage();
  const heatmapMode = useSolarStore((s) => s.heatmapMode);
  const liveShading = useSolarStore((s) => s.liveShading);
  const annualAnalysisResult = useSolarStore((s) => s.annualAnalysisResult);
  const selectedMonth = useSolarStore((s) => s.selectedMonth);
  const monthName = t.locationTime?.monthNames?.[selectedMonth] || 'Month';

  return (
    <>
        {titled && <div className="font-semibold text-primary mb-2 flex items-center justify-between gap-4">
          <span>
            {heatmapMode === 'live'
              ? t.heatmapLegend.liveShadingPass
              : heatmapMode === 'monthly'
              ? `${monthName} ${t.heatmapLegend.insolation}`
              : t.heatmapLegend.annualExposure}
          </span>
          <span className="text-xs text-accent tabular-nums">
            {heatmapMode === 'live' ? t.heatmapLegend.instantRaycast : t.heatmapLegend.clearSkyEstimate}
          </span>
        </div>}

        {heatmapMode === 'live' ? (
          <div className="space-y-1.5 tabular-nums text-xs">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-sm" style={{ background: ROOF_COLORS.excellent }}></span>
              <span className="text-secondary font-sans">{t.heatmapLegend.litBySun}</span>
              <span className="text-success ml-auto tabular-nums text-xs">
                {liveShading ? `${liveShading.litCellsCount} ${t.planner.expert.cells}` : t.heatmapLegend.unobstructed}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-sm" style={{ background: ROOF_COLORS.low }}></span>
              <span className="text-secondary font-sans">{t.heatmapLegend.inShadow}</span>
              <span className="text-danger ml-auto tabular-nums text-xs">
                {liveShading ? `${liveShading.shadedCellsCount} ${t.planner.expert.cells}` : t.heatmapLegend.occluded}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-sm" style={{ background: ROOF_COLORS.blocked }}></span>
              <span className="text-secondary font-sans">{t.heatmapLegend.rooftopObstacle}</span>
              <span className="text-secondary ml-auto tabular-nums text-xs">{t.heatmapLegend.blocked}</span>
            </div>
          </div>
        ) : heatmapMode === 'monthly' ? (
          <div className="space-y-2 tabular-nums text-xs">
            <div className="text-xs text-secondary flex items-center justify-between font-sans">
              <span>{t.heatmapLegend.monthlyAvg}</span>
              <span className="font-bold text-accent tabular-nums">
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
              <span className="w-2.5 h-2.5 rounded-sm" style={{ background: ROOF_COLORS.blocked }}></span>
              <span className="text-secondary font-sans">{t.heatmapLegend.rooftopObstacle}</span>
              <span className="text-secondary ml-auto tabular-nums text-xs">{t.heatmapLegend.blocked}</span>
            </div>
          </div>
        ) : (
          <div className={compact ? 'grid grid-cols-2 gap-x-3 gap-y-1 text-xs [&_.ml-auto]:hidden' : 'space-y-1.5 tabular-nums text-xs'}>
            {!compact && annualAnalysisResult && (
              <div className="text-xs text-secondary flex items-center justify-between pb-1 mb-1 border-b border-default font-sans">
                <span>{t.heatmapLegend.annualAverage}:</span>
                <span className="font-bold text-info tabular-nums">
                  {annualAnalysisResult.averageAnnualKWhPerM2} kWh/m²/yr
                </span>
              </div>
            )}

            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-sm" style={{ background: ROOF_COLORS.excellent }}></span>
              <span className="text-secondary font-sans">{t.visual.excellent}</span>
              <span className="text-secondary ml-auto tabular-nums text-xs">≥ 80%</span>
            </div>

            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-sm" style={{ background: ROOF_COLORS.good }}></span>
              <span className="text-secondary font-sans">{t.visual.good}</span>
              <span className="text-secondary ml-auto tabular-nums text-xs">60–79%</span>
            </div>

            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-sm" style={{ background: ROOF_COLORS.low }}></span>
              <span className="text-secondary font-sans">{t.visual.low}</span>
              <span className="text-secondary ml-auto tabular-nums text-xs">&lt; 60%</span>
            </div>

            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-sm" style={{ background: ROOF_COLORS.blocked }}></span>
              <span className="text-secondary font-sans">{t.visual.blocked}</span>
              <span className="text-secondary ml-auto tabular-nums text-xs">{t.heatmapLegend.blocked}</span>
            </div>

            {!compact && (
              <div className="pt-1.5 border-t border-default flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-sm border border-sky-400 bg-sky-500/20"></span>
                <span className="text-info font-sans text-xs">{t.heatmapLegend.recommendedZone}</span>
              </div>
            )}
          </div>
        )}
    </>
  );
}

/** The colour keys of the 3D view, shown inside the sun card, with the switch between them. */
export function SunKey({ compact = false }: { compact?: boolean }) {
  const { t } = useLanguage();
  const showHeatmap = useSolarStore((s) => s.showHeatmap);
  const selectedBuildingId = useSolarStore((s) => s.selectedBuildingId);
  const hasPanels = useSolarStore((s) => s.placedPanels.length > 0);
  const panelColours = usePanelYieldView((s) => s.enabled);
  const view = panelColours ? 'panels' : showHeatmap ? 'exposure' : 'none';

  return (
    <div id="sun-key" className={`rounded-lg border border-default text-xs ${compact ? 'p-2 space-y-1.5' : 'p-2.5 space-y-2.5'}`}>
      {selectedBuildingId && hasPanels && (
        <div data-testid="colour-switch" role="group" aria-label={t.app.legendChip} className="relative mx-auto w-full max-w-xs grid grid-cols-2 p-1 rounded-full bg-bg border border-default">
          {/* the filled pill slides under whichever side is chosen */}
          <span
            data-testid="switch-thumb"
            aria-hidden="true"
            className={`absolute top-1 bottom-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-accent transition-transform duration-300 ease-out motion-reduce:transition-none ${
              view === 'exposure' ? 'translate-x-full' : 'translate-x-0'
            } ${view === 'none' ? 'invisible' : ''}`}
          />
          {([['panels', t.panelYield.title], ['exposure', t.heatmapLegend.annualExposure]] as const).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => chooseRoofColours(value)}
              aria-pressed={view === value}
              className={`relative px-2 py-1.5 max-lg:min-h-11 rounded-full text-center text-xs font-semibold leading-tight transition-colors duration-300 ${
                view === value ? 'text-bg' : 'text-secondary hover:text-primary'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      {selectedBuildingId && panelColours && hasPanels && <PanelYieldLegend compact={compact} />}
      {selectedBuildingId && showHeatmap && <HeatmapKeyBody compact={compact} titled={!(compact && hasPanels)} />}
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
