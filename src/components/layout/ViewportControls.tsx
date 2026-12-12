import { useMemo } from 'react';
import { useSolarStore } from '../../store/useSolarStore';
import { useLanguage } from '../../i18n/useLanguage';
import {
  Sun,
  Eye,
  EyeOff,
  Layers,
  Sunrise,
  Sunset,
  Play,
  Pause,
  RotateCw,
  Compass as CompassIcon,
} from 'lucide-react';

export function ViewportControls() {
  const { t } = useLanguage();
  const dateTime = useSolarStore((s) => s.dateTime);
  const timeDecimal = useSolarStore((s) => s.dateTime.timeDecimal);
  const setTimeOfDay = useSolarStore((s) => s.setTimeOfDay);
  const sunState = useSolarStore((s) => s.sunState);
  const showHeatmap = useSolarStore((s) => s.showHeatmap);
  const setShowHeatmap = useSolarStore((s) => s.setShowHeatmap);
  const showShadows = useSolarStore((s) => s.showShadows);
  const setShowShadows = useSolarStore((s) => s.setShowShadows);
  const showSunPath = useSolarStore((s) => s.showSunPath);
  const setShowSunPath = useSolarStore((s) => s.setShowSunPath);
  const showCompass = useSolarStore((s) => s.showCompass);
  const setShowCompass = useSolarStore((s) => s.setShowCompass);
  const heatmapMode = useSolarStore((s) => s.heatmapMode);
  const setHeatmapMode = useSolarStore((s) => s.setHeatmapMode);

  // Playback state (FR-2.4)
  const isPlayingDay = useSolarStore((s) => s.isPlayingDay);
  const isPlayingYear = useSolarStore((s) => s.isPlayingYear);
  const togglePlayDay = useSolarStore((s) => s.togglePlayDay);
  const togglePlayYear = useSolarStore((s) => s.togglePlayYear);
  const playSpeed = useSolarStore((s) => s.playSpeed);
  const setPlaySpeed = useSolarStore((s) => s.setPlaySpeed);

  // Formatted date string for live animation visual feedback
  const formattedDate = useMemo(() => {
    return new Date(dateTime.year, dateTime.month - 1, dateTime.day).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
    });
  }, [dateTime.year, dateTime.month, dateTime.day]);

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
    <div className="absolute bottom-5 left-5 right-5 lg:right-auto lg:left-5 z-10 pointer-events-auto">
      <div className="glass-panel bg-[#0c1424]/95 rounded-xl p-3 shadow-xl border border-slate-800/90 max-w-xl backdrop-blur-md">
        <div className="flex flex-col gap-2.5">
          {/* Header Row: Sun Time, Playback Controls & Coordinates */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <Sun className="w-3.5 h-3.5 text-amber-400" />
              <span className="font-semibold text-slate-200">{t.viewportControls.noaaSunModel}</span>
              <span
                className={`font-mono px-2 py-0.5 rounded text-[11px] font-medium border transition-colors ${
                  isPlayingYear
                    ? 'bg-sky-500/20 text-sky-300 border-sky-400/40 shadow-sm animate-pulse'
                    : 'bg-slate-900/80 text-slate-300 border-slate-700/80'
                }`}
                title={`Active Simulation Date: ${formattedDate}`}
              >
                {formattedDate}
              </span>
              <span className="font-mono text-amber-300 font-bold bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded text-[11px]">
                {sunState.formattedTime}
              </span>
            </div>

            {/* Play Day & Play Year Animation Controls (FR-2.4) */}
            <div data-tour="sun-simulation" className="flex items-center gap-1.5">
              <button
                onClick={togglePlayDay}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all ${
                  isPlayingDay
                    ? 'bg-amber-400 text-slate-950 font-bold shadow-sm'
                    : 'bg-slate-900/80 hover:bg-slate-800 text-slate-300 border border-slate-700/80'
                }`}
                title={isPlayingDay ? t.viewportControls.pause : t.viewportControls.playDay}
              >
                {isPlayingDay ? <Pause className="w-3 h-3 fill-current" /> : <Play className="w-3 h-3 fill-current" />}
                <span>{isPlayingDay ? t.viewportControls.pause : t.viewportControls.playDay}</span>
              </button>

              <button
                onClick={togglePlayYear}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all ${
                  isPlayingYear
                    ? 'bg-sky-400 text-slate-950 font-bold shadow-sm'
                    : 'bg-slate-900/80 hover:bg-slate-800 text-slate-300 border border-slate-700/80'
                }`}
                title={isPlayingYear ? t.viewportControls.pause : t.viewportControls.playYear}
              >
                {isPlayingYear ? <Pause className="w-3 h-3 fill-current" /> : <RotateCw className="w-3 h-3" />}
                <span>{isPlayingYear ? t.viewportControls.pause : t.viewportControls.playYear}</span>
              </button>

              {/* Speed Multiplier */}
              <div className="flex items-center rounded-md bg-slate-950 border border-slate-800 p-0.5 text-[10px] font-mono">
                {[1, 2, 4].map((spd) => (
                  <button
                    key={spd}
                    onClick={() => setPlaySpeed(spd)}
                    className={`px-1.5 py-0.5 rounded transition-colors ${
                      playSpeed === spd
                        ? 'bg-amber-400 text-slate-950 font-bold'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                    title={`Playback speed: ${spd}x`}
                  >
                    {spd}x
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2.5 text-[11px] text-slate-400 font-mono">
              <span title="Solar elevation angle above horizon">{t.viewportControls.elev}: {sunState.elevationDeg}°</span>
              <span title="Solar azimuth relative to North">{t.viewportControls.az}: {sunState.azimuthDeg}°</span>
            </div>
          </div>

          {/* Time Slider (00:00 to 24:00) */}
          <div className="flex items-center gap-2.5">
            <span className="text-[10px] font-mono text-slate-400 w-8">00:00</span>
            <input
              type="range"
              min={0}
              max={24}
              step={0.1}
              value={timeDecimal}
              onChange={(e) => setTimeOfDay(parseFloat(e.target.value))}
              className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-400 hover:accent-amber-300"
            />
            <span className="text-[10px] font-mono text-slate-400 w-8 text-right">24:00</span>
          </div>

          {/* Date sweep: scrub the day of the year to watch the sun and roof shadows move */}
          <DateSweepRow />

          {/* Quick Sun Anchors & Scene Toggles */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800/60">
            {/* Quick Astronomical Solar Anchors */}
            <div className="flex items-center gap-1.5 text-[11px] font-mono">
              {sunState.sunrise && (
                <button
                  onClick={handleJumpSunrise}
                  className="px-2 py-1 rounded-md bg-slate-900/60 hover:bg-slate-800 text-slate-300 flex items-center gap-1 border border-slate-800 text-[10px]"
                  title={`Jump to Sunrise (${sunState.sunrise.localTimeFormatted})`}
                  aria-label="Jump to Sunrise"
                >
                  <Sunrise className="w-3 h-3 text-amber-400" />
                  <span>{sunState.sunrise.localTimeFormatted}</span>
                </button>
              )}

              <button
                onClick={() => {
                  const parts = sunState.solarNoon.localTimeFormatted.split(':').map(Number);
                  setTimeOfDay(parts[0] + parts[1] / 60);
                }}
                className="px-2 py-1 rounded-md bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 flex items-center gap-1 border border-amber-500/30 font-semibold text-[10px]"
                title={`Jump to Solar Noon (${sunState.solarNoon.localTimeFormatted})`}
                aria-label="Jump to Solar Noon"
              >
                <Sun className="w-3 h-3 text-amber-400" />
                <span>{sunState.solarNoon.localTimeFormatted}</span>
              </button>

              {sunState.sunset && (
                <button
                  onClick={handleJumpSunset}
                  className="px-2 py-1 rounded-md bg-slate-900/60 hover:bg-slate-800 text-slate-300 flex items-center gap-1 border border-slate-800 text-[10px]"
                  title={`Jump to Sunset (${sunState.sunset.localTimeFormatted})`}
                  aria-label="Jump to Sunset"
                >
                  <Sunset className="w-3 h-3 text-amber-400" />
                  <span>{sunState.sunset.localTimeFormatted}</span>
                </button>
              )}
            </div>

            {/* Visual Toggles (Icon-First Clean Design) */}
            <div data-tour="viz-controls" className="flex items-center gap-1">
              {/* Heatmap Mode Quick Toggle */}
              <button
                onClick={() => setHeatmapMode(heatmapMode === 'live' ? 'annual' : 'live')}
                className={`flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium transition-colors ${
                  heatmapMode === 'live'
                    ? 'bg-slate-800 text-emerald-300 border border-emerald-500/40'
                    : 'bg-slate-800 text-amber-300 border border-amber-500/40'
                }`}
                title={`Mode: ${heatmapMode === 'live' ? 'Live Raycast' : 'Annual Exposure'}`}
                aria-label="Toggle Heatmap Mode"
              >
                <span className={`w-1.5 h-1.5 rounded-full ${heatmapMode === 'live' ? 'bg-emerald-400' : 'bg-amber-400'}`} />
                <span className="text-[10px] font-mono">{heatmapMode === 'live' ? 'Live' : 'Annual'}</span>
              </button>

              {/* Heatmap Visibility Toggle */}
              <button
                onClick={() => setShowHeatmap(!showHeatmap)}
                className={`p-1.5 rounded-md text-xs transition-colors ${
                  showHeatmap
                    ? 'bg-slate-800 text-sky-300 border border-sky-500/40'
                    : 'bg-slate-900/60 text-slate-500 border border-slate-800'
                }`}
                title={showHeatmap ? 'Hide Rooftop Solar Heatmap' : 'Show Rooftop Solar Heatmap'}
                aria-label="Toggle Heatmap"
              >
                <Layers className="w-3.5 h-3.5" />
              </button>

              {/* Dynamic Shadows Toggle */}
              <button
                onClick={() => setShowShadows(!showShadows)}
                className={`p-1.5 rounded-md text-xs transition-colors ${
                  showShadows
                    ? 'bg-slate-800 text-amber-300 border border-amber-500/40'
                    : 'bg-slate-900/60 text-slate-500 border border-slate-800'
                }`}
                title={showShadows ? 'Hide Shadows' : 'Show Shadows'}
                aria-label="Toggle Shadows"
              >
                {showShadows ? <Eye className="w-3.5 h-3.5 text-amber-400" /> : <EyeOff className="w-3.5 h-3.5 text-slate-500" />}
              </button>

              {/* 3D Sun Path Arc Toggle */}
              <button
                onClick={() => setShowSunPath(!showSunPath)}
                className={`p-1.5 rounded-md text-xs transition-colors ${
                  showSunPath
                    ? 'bg-slate-800 text-amber-300 border border-amber-500/40'
                    : 'bg-slate-900/60 text-slate-500 border border-slate-800'
                }`}
                title={showSunPath ? 'Hide 3D Sun Path' : 'Show 3D Sun Path'}
                aria-label="Toggle Sun Path"
              >
                <Sun className="w-3.5 h-3.5 text-amber-400" />
              </button>

              {/* 3D North Compass Rose Toggle */}
              <button
                onClick={() => setShowCompass(!showCompass)}
                className={`p-1.5 rounded-md text-xs transition-colors ${
                  showCompass
                    ? 'bg-slate-800 text-slate-200 border border-slate-600'
                    : 'bg-slate-900/60 text-slate-500 border border-slate-800'
                }`}
                title={showCompass ? 'Hide Compass' : 'Show Compass'}
                aria-label="Toggle Compass"
              >
                <CompassIcon className="w-3.5 h-3.5 text-rose-400" />
              </button>
            </div>
          </div>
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
  const year = useSolarStore((s) => s.dateTime.year);
  const month = useSolarStore((s) => s.dateTime.month);
  const day = useSolarStore((s) => s.dateTime.day);
  const setDate = useSolarStore((s) => s.setDate);

  const daysInYear = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0 ? 366 : 365;
  const dayOfYear = Math.round((Date.UTC(year, month - 1, day) - Date.UTC(year, 0, 1)) / 86400000) + 1;

  return (
    <div className="flex items-center gap-2.5">
      <span className="text-[10px] font-mono text-slate-400 w-8">Jan</span>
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
        aria-label="Day of year"
        title="Drag to sweep the date and watch the sun path and roof shadows change"
        className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-sky-400 hover:accent-sky-300"
      />
      <span className="text-[10px] font-mono text-slate-400 w-8 text-right">Dec</span>
    </div>
  );
}
