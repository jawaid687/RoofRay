import { useMemo, useState } from 'react';
import { useSolarStore } from '../../store/useSolarStore';
import { useLanguage } from '../../i18n/useLanguage';
import { SegmentedControl } from '../ui/SegmentedControl';
import { nextQuickHeatmapMode, trackStaticMode } from './heatmapToggle';
import {
  ChevronDown,
  ChevronUp,
  Sun,
  Eye,
  EyeOff,
  Sunrise,
  Sunset,
  Play,
  Pause,
  RotateCw,
  Compass as CompassIcon,
  Info,
  Minus,
} from 'lucide-react';
import { SunKey } from '../ui/HeatmapLegend';
import { useChosen } from '../../store/usePlanChoices';
import { usePreferencesStore } from '../../store/usePreferencesStore';

/**
 * Sun and time controls over the 3D view (side layouts). On a portrait phone or tablet (U4) the same
 * body sits in a section of the bottom sheet instead, opened from the sheet's title row.
 */
export function ViewportControls() {
  // Folded until asked for, so the roof and its sun map are what the person sees.
  const [isExpanded, setIsExpanded] = useState(false);
  const buildingChosen = useChosen().building;

  return (
    <div
      className={`absolute bottom-2 left-2 right-2 lg:bottom-5 lg:right-auto lg:left-5 pointer-events-none flex flex-col items-start justify-end gap-1 ${
        isExpanded ? 'top-2 z-30 lg:z-10' : 'z-10'
      }`}
    >
      <div
        id="sun-controls"
        className={`glass-panel bg-surface-1/95 rounded-xl p-3 shadow-xl border border-default/90 max-w-xl w-full min-h-0 overflow-y-auto pointer-events-auto ${
          isExpanded ? 'block' : 'hidden'
        }`}
      >
        <SunControlsBody onMinimize={() => setIsExpanded(false)} />
      </div>

      {/* Minimised: one button with the time, which brings the card back */}
      {!isExpanded && buildingChosen && (
        <div data-testid="folded-key" className="hidden lg:block w-72 max-w-full pointer-events-auto glass-panel bg-surface-1/95 rounded-xl shadow-xl empty:hidden has-[>:empty]:hidden">
          <SunKey compact />
        </div>
      )}
      {!isExpanded && (
        <SunControlsToggle expanded={false} onToggle={() => setIsExpanded(true)} className="shadow-xl pointer-events-auto" />
      )}
    </div>
  );
}

/** The time button that opens the sun controls (id sun-controls-toggle; one layout renders it at a time). */
export function SunControlsToggle({ expanded, onToggle, className = '' }: { expanded: boolean; onToggle: () => void; className?: string }) {
  const { t } = useLanguage();
  const formattedTime = useSolarStore((s) => s.sunState.formattedTime);
  return (
    <button
      type="button"
      id="sun-controls-toggle"
      onClick={onToggle}
      aria-expanded={expanded}
      aria-controls="sun-controls"
      aria-label={t.viewportControls.noaaSunModel}
      title={t.viewportControls.noaaSunModel}
      className={`shrink-0 h-11 px-3 rounded-xl glass-panel bg-surface-1/95 border border-default flex items-center gap-2 text-xs tabular-nums font-bold text-accent ${className}`}
    >
      <Sun className="w-4 h-4" />
      <span>{formattedTime}</span>
      {expanded ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
    </button>
  );
}

/** Time, date, playback and scene toggles: the content of #sun-controls in every layout. */
export function SunControlsBody({ onMinimize }: { onMinimize?: () => void }) {
  const { t, language } = useLanguage();
  const buildingChosen = useChosen().building;
  // Sun angles are engineering detail: Advanced Studio only.
  const advanced = usePreferencesStore((s) => s.uiMode === 'advanced');
  // Until the person presses the button, the key is open beside the 3D view and closed on phones.
  const [keyChoice, setShowKey] = useState<boolean | null>(null);
  const showKey = keyChoice ?? (buildingChosen && typeof window !== 'undefined' && window.matchMedia?.('(min-width: 1024px)').matches === true);
  const hasBuilding = useSolarStore((s) => !!s.selectedBuildingId);
  const dateTime = useSolarStore((s) => s.dateTime);
  const timeDecimal = useSolarStore((s) => s.dateTime.timeDecimal);
  const setTimeOfDay = useSolarStore((s) => s.setTimeOfDay);
  const sunState = useSolarStore((s) => s.sunState);
  const setShowHeatmap = useSolarStore((s) => s.setShowHeatmap);
  const showShadows = useSolarStore((s) => s.showShadows);
  const setShowShadows = useSolarStore((s) => s.setShowShadows);
  const showSunPath = useSolarStore((s) => s.showSunPath);
  const setShowSunPath = useSolarStore((s) => s.setShowSunPath);
  const showCompass = useSolarStore((s) => s.showCompass);
  const setShowCompass = useSolarStore((s) => s.setShowCompass);
  const heatmapMode = useSolarStore((s) => s.heatmapMode);
  const setHeatmapMode = useSolarStore((s) => s.setHeatmapMode);
  // Last static view (Annual or Monthly), so the quick toggle returns to it instead of dropping Monthly.
  const lastStaticMode = trackStaticMode(heatmapMode);
  const heatmapModeLabel = {
    live: t.locationTime.liveMode,
    annual: t.locationTime.annualMode,
    monthly: t.locationTime.monthlyMode,
  }[heatmapMode];
  const vc = t.viewportControls;

  // Playback state (FR-2.4)
  const isPlayingDay = useSolarStore((s) => s.isPlayingDay);
  const isPlayingYear = useSolarStore((s) => s.isPlayingYear);
  const togglePlayDay = useSolarStore((s) => s.togglePlayDay);
  const togglePlayYear = useSolarStore((s) => s.togglePlayYear);
  const playSpeed = useSolarStore((s) => s.playSpeed);
  const setPlaySpeed = useSolarStore((s) => s.setPlaySpeed);

  // Formatted date string for live animation visual feedback
  const formattedDate = useMemo(() => {
    return new Date(dateTime.year, dateTime.month - 1, dateTime.day).toLocaleDateString(language === 'bn' ? 'bn-BD' : 'en-US', {
      month: 'short',
      day: 'numeric',
    });
  }, [dateTime.year, dateTime.month, dateTime.day, language]);

  // Jump to sunrise/sunset if available
  const handleJumpSunrise = () => {
    if (sunState.sunrise) {
      const parts = sunState.sunrise.localTimeFormatted.split(':').map(Number);
      setTimeOfDay(parts[0] + parts[1] / 60);
    }
  };

  const handleJumpSunset = () => {
    if (sunState.sunset) {
      const parts = sunState.sunset.localTimeFormatted.split(':').map(Number);
      setTimeOfDay(parts[0] + parts[1] / 60);
    }
  };

  return (
    <div className="flex flex-col gap-2.5">
      {/* Header Row: Sun Time, Playback Controls & Coordinates */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <Sun className="w-3.5 h-3.5 text-accent" />
          <span className="font-semibold text-primary">{t.viewportControls.noaaSunModel}</span>
          <span
            className={`tabular-nums px-2 py-0.5 rounded text-xs font-medium border transition-colors ${
              isPlayingYear
                ? 'bg-sky-500/20 text-info border-sky-400/40 shadow-sm'
                : 'bg-surface-1/80 text-secondary border-strong/80'
            }`}
            title={`${vc.simulationDate}: ${formattedDate}`}
          >
            {formattedDate}
          </span>
          <span className="tabular-nums text-accent font-bold bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded text-xs">
            {sunState.formattedTime}
          </span>
          {hasBuilding && (
            <button
              type="button"
              data-testid="sun-key-button"
              data-tour="heatmap-legend"
              // The short key that opened by itself opens in full on the first press.
              onClick={() => setShowKey(keyChoice === null && showKey ? true : !showKey)}
              aria-expanded={showKey}
              aria-controls="sun-key"
              aria-label={t.app.legendChip}
              title={t.app.legendChip}
              className={`p-1.5 max-lg:min-h-11 max-lg:min-w-11 flex items-center justify-center rounded-md border ${showKey ? 'bg-accent text-slate-950 border-accent' : 'border-strong/80 text-info'}`}
            >
              <Info className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
          {onMinimize && (
            <button
              type="button"
              data-testid="sun-minimize"
              onClick={onMinimize}
              aria-controls="sun-controls"
              aria-expanded
              aria-label={t.visual.minimize}
              title={t.visual.minimize}
              className="p-1.5 max-lg:min-h-11 max-lg:min-w-11 flex items-center justify-center rounded-md border border-strong/80 text-secondary hover:text-primary"
            >
              <Minus className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Play Day & Play Year Animation Controls (FR-2.4) */}
        <div data-tour="sun-simulation" className="flex items-center gap-1.5">
          <button
            onClick={togglePlayDay}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold transition-all ${
              isPlayingDay
                ? 'bg-accent text-slate-950 font-bold shadow-sm'
                : 'bg-surface-1/80 hover:bg-slate-800 text-secondary border border-strong/80'
            }`}
            title={isPlayingDay ? t.viewportControls.pause : t.viewportControls.playDay}
          >
            {isPlayingDay ? <Pause className="w-3 h-3 fill-current" /> : <Play className="w-3 h-3 fill-current" />}
            <span>{isPlayingDay ? t.viewportControls.pause : t.viewportControls.playDay}</span>
          </button>

          <button
            onClick={togglePlayYear}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold transition-all ${
              isPlayingYear
                ? 'bg-sky-400 text-slate-950 font-bold shadow-sm'
                : 'bg-surface-1/80 hover:bg-slate-800 text-secondary border border-strong/80'
            }`}
            title={isPlayingYear ? t.viewportControls.pause : t.viewportControls.playYear}
          >
            {isPlayingYear ? <Pause className="w-3 h-3 fill-current" /> : <RotateCw className="w-3 h-3" />}
            <span>{isPlayingYear ? t.viewportControls.pause : t.viewportControls.playYear}</span>
          </button>

          {/* Speed Multiplier */}
          <SegmentedControl
            label={t.locationTime.speed}
            value={playSpeed}
            onChange={setPlaySpeed}
            options={[1, 2, 4].map((spd) => ({ value: spd, label: `${spd}x` }))}
          />
        </div>

        {advanced && (
          <div className="flex items-center gap-2.5 text-xs text-secondary tabular-nums">
            <span title={vc.elevationTitle}>{t.viewportControls.elev}: {sunState.elevationDeg}°</span>
            <span title={vc.azimuthTitle}>{t.viewportControls.az}: {sunState.azimuthDeg}°</span>
          </div>
        )}
      </div>

      {showKey && hasBuilding && <SunKey compact={keyChoice === null} />}

      {/* Time Slider (00:00 to 24:00) */}
      <div className="flex items-center gap-2.5">
        <span className="text-xs tabular-nums text-secondary w-8">00:00</span>
        <input
          type="range"
          min={0}
          max={24}
          step={0.1}
          value={timeDecimal}
          aria-label={t.panelYield.timeOfDay}
          onChange={(e) => setTimeOfDay(parseFloat(e.target.value))}
          className="w-full h-1.5 bg-surface-2 rounded-lg appearance-none cursor-pointer accent-amber-400 hover:accent-amber-300"
        />
        <span className="text-xs tabular-nums text-secondary w-8 text-right">24:00</span>
      </div>

      {/* Date sweep: scrub the day of the year to watch the sun and roof shadows move */}
      <DateSweepRow />

      {/* Quick Sun Anchors & Scene Toggles */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-default/60">
        {/* Quick Astronomical Solar Anchors */}
        <div className="flex items-center gap-1.5 text-xs tabular-nums">
          {sunState.sunrise && (
            <button
              onClick={handleJumpSunrise}
              className="px-2 py-1 rounded-md bg-surface-1/60 hover:bg-slate-800 text-secondary flex items-center gap-1 border border-default text-xs"
              title={`${vc.jumpSunrise} (${sunState.sunrise.localTimeFormatted})`}
              aria-label={vc.jumpSunrise}
            >
              <Sunrise className="w-3 h-3 text-accent" />
              <span>{sunState.sunrise.localTimeFormatted}</span>
            </button>
          )}

          <button
            onClick={() => {
              const parts = sunState.solarNoon.localTimeFormatted.split(':').map(Number);
              setTimeOfDay(parts[0] + parts[1] / 60);
            }}
            className="px-2 py-1 rounded-md bg-amber-500/10 hover:bg-amber-500/20 text-accent flex items-center gap-1 border border-amber-500/30 font-semibold text-xs"
            title={`${vc.jumpNoon} (${sunState.solarNoon.localTimeFormatted})`}
            aria-label={vc.jumpNoon}
          >
            <Sun className="w-3 h-3 text-accent" />
            <span>{sunState.solarNoon.localTimeFormatted}</span>
          </button>

          {sunState.sunset && (
            <button
              onClick={handleJumpSunset}
              className="px-2 py-1 rounded-md bg-surface-1/60 hover:bg-slate-800 text-secondary flex items-center gap-1 border border-default text-xs"
              title={`${vc.jumpSunset} (${sunState.sunset.localTimeFormatted})`}
              aria-label={vc.jumpSunset}
            >
              <Sunset className="w-3 h-3 text-accent" />
              <span>{sunState.sunset.localTimeFormatted}</span>
            </button>
          )}
        </div>

        {/* Visual Toggles (Icon-First Clean Design) */}
        <div data-tour="viz-controls" className="flex items-center gap-1">
          {/* Heatmap Mode Quick Toggle */}
          <button
            onClick={() => {
              setHeatmapMode(nextQuickHeatmapMode(heatmapMode, lastStaticMode));
              setShowHeatmap(true); // the only on-screen way to bring a hidden roof colouring back
            }}
            className={`flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium transition-colors ${
              heatmapMode === 'live'
                ? 'bg-surface-2 text-success border border-emerald-500/40'
                : 'bg-surface-2 text-accent border border-amber-500/40'
            }`}
            title={`${t.locationTime.heatmapModeTitle}: ${heatmapModeLabel}`}
            aria-label={vc.toggleHeatmapMode}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${heatmapMode === 'live' ? 'bg-emerald-400' : 'bg-accent'}`} />
            <span className="text-xs tabular-nums">{heatmapModeLabel}</span>
          </button>

          {/* Dynamic Shadows Toggle */}
          <button
            onClick={() => setShowShadows(!showShadows)}
            className={`p-1.5 rounded-md text-xs transition-colors ${
              showShadows
                ? 'bg-surface-2 text-accent border border-amber-500/40'
                : 'bg-surface-1/60 text-muted border border-default'
            }`}
            title={showShadows ? vc.hideShadowsTitle : vc.showShadowsTitle}
            aria-label={vc.toggleShadows}
          >
            {showShadows ? <Eye className="w-3.5 h-3.5 text-accent" /> : <EyeOff className="w-3.5 h-3.5 text-muted" />}
          </button>

          {/* 3D Sun Path Arc Toggle */}
          <button
            onClick={() => setShowSunPath(!showSunPath)}
            className={`p-1.5 rounded-md text-xs transition-colors ${
              showSunPath
                ? 'bg-surface-2 text-accent border border-amber-500/40'
                : 'bg-surface-1/60 text-muted border border-default'
            }`}
            title={showSunPath ? vc.hideSunPathTitle : vc.showSunPathTitle}
            aria-label={vc.toggleSunPath}
          >
            <Sun className="w-3.5 h-3.5 text-accent" />
          </button>

          {/* 3D North Compass Rose Toggle */}
          <button
            onClick={() => setShowCompass(!showCompass)}
            className={`p-1.5 rounded-md text-xs transition-colors ${
              showCompass
                ? 'bg-surface-2 text-primary border border-slate-600'
                : 'bg-surface-1/60 text-muted border border-default'
            }`}
            title={showCompass ? vc.hideCompassTitle : vc.showCompassTitle}
            aria-label={vc.toggleCompass}
          >
            <CompassIcon className="w-3.5 h-3.5 text-danger" />
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Day-of-year slider for the live shadow sweep. It only calls the store's existing setDate, so the
 * sun vector, 3D shadows and live raycast shading all come from the existing simulation.
 */
function DateSweepRow() {
  const { t, language } = useLanguage();
  const locale = language === 'bn' ? 'bn-BD' : 'en-US';
  const monthLabel = (m: number) => new Date(2000, m, 1).toLocaleDateString(locale, { month: 'short' });
  const year = useSolarStore((s) => s.dateTime.year);
  const month = useSolarStore((s) => s.dateTime.month);
  const day = useSolarStore((s) => s.dateTime.day);
  const setDate = useSolarStore((s) => s.setDate);

  const daysInYear = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0 ? 366 : 365;
  const dayOfYear = Math.round((Date.UTC(year, month - 1, day) - Date.UTC(year, 0, 1)) / 86400000) + 1;

  return (
    <div className="flex items-center gap-2.5">
      <span className="text-xs tabular-nums text-secondary w-8 whitespace-nowrap">{monthLabel(0)}</span>
      <input
        type="range"
        min={1}
        max={daysInYear}
        step={1}
        value={dayOfYear}
        onChange={(e) => {
          const d = new Date(Date.UTC(year, 0, parseInt(e.target.value, 10)));
          setDate(year, d.getUTCMonth() + 1, d.getUTCDate());
        }}
        aria-label={t.panelYield.dayOfYear}
        title={t.panelYield.dateSweepHint}
        className="w-full h-1.5 bg-surface-2 rounded-lg appearance-none cursor-pointer accent-sky-400 hover:accent-sky-300"
      />
      <span className="text-xs tabular-nums text-secondary w-8 text-right whitespace-nowrap">{monthLabel(11)}</span>
    </div>
  );
}
