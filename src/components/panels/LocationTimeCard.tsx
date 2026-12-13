import { useEffect, useState } from 'react';
import { useSolarStore } from '../../store/useSolarStore';
import { useLanguage } from '../../i18n/useLanguage';
import { localizeCity } from '../../i18n/localize';
import { SegmentedControl } from '../ui/SegmentedControl';
import { CITY_PRESETS } from '../../config/assumptions';
import { isValidTimezone } from '../../simulation/timezone';
import {
  Globe,
  Sun,
  Compass,
  Calendar,
  Clock,
  Sunrise,
  Layers,
  MapPin,
  Play,
  Pause,
  RotateCw,
  Info,
} from 'lucide-react';

/** City choice: the only location input most people need. */
export function LocationPicker() {
  const { t } = useLanguage();
  const location = useSolarStore((s) => s.location);
  const setCityPreset = useSolarStore((s) => s.setCityPreset);
  const presetId = CITY_PRESETS.find((c) => c.name === location.city)?.id;

  return (
    <div data-tour="location-time" className="space-y-1.5">
      <label htmlFor="planner-location" className="text-xs font-semibold text-secondary flex items-center gap-1.5">
        <Globe className="w-4 h-4 text-info" />
        <span>{t.locationTime.title}</span>
      </label>
      <select
        id="planner-location"
        value={presetId ?? ''}
        onChange={(e) => e.target.value && setCityPreset(e.target.value)}
        className="w-full px-3 py-2.5 bg-surface-1 border border-control rounded-xl text-sm text-primary font-medium focus:outline-none focus:border-sky-500 cursor-pointer"
      >
        <optgroup label={t.locationTime.bdDivisionsLabel}>
          {CITY_PRESETS.filter((c) => c.country === 'Bangladesh').map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} ({c.latitude > 0 ? `+${c.latitude}°N` : `${c.latitude}°S`}, {c.longitude > 0 ? `+${c.longitude}°E` : `${c.longitude}°W`})
            </option>
          ))}
        </optgroup>
        <optgroup label={t.locationTime.globalSitesLabel}>
          {CITY_PRESETS.filter((c) => c.country !== 'Bangladesh').map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} ({c.latitude > 0 ? `+${c.latitude}°N` : `${c.latitude}°S`}, {c.longitude > 0 ? `+${c.longitude}°E` : `${c.longitude}°W`})
            </option>
          ))}
        </optgroup>
        {!presetId && (
          <option value="">{localizeCity(location.city, t)} ({t.locationTime.customLocation})</option>
        )}
      </select>
      <div className="flex items-center justify-between gap-2 text-xs font-mono text-secondary">
        <span className="flex items-center gap-1">
          <MapPin className="w-3 h-3 text-info" />
          {location.latitude.toFixed(4)}°, {location.longitude.toFixed(4)}°
        </span>
        <span>{location.timezone}</span>
      </div>
      <p className="text-xs text-muted flex items-start gap-1.5">
        <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
        <span>{t.locationTime.simulatedArchetypeNotice}</span>
      </p>
    </div>
  );
}

/** Expert location, sun, time and heatmap controls, shown under Advanced settings. */
export function SunSettings() {
  const { t } = useLanguage();
  const location = useSolarStore((s) => s.location);
  const setLocation = useSolarStore((s) => s.setLocation);

  const dateTime = useSolarStore((s) => s.dateTime);
  const setDate = useSolarStore((s) => s.setDate);
  const setTimeOfDay = useSolarStore((s) => s.setTimeOfDay);

  const sunState = useSolarStore((s) => s.sunState);
  const heatmapMode = useSolarStore((s) => s.heatmapMode);
  const setHeatmapMode = useSolarStore((s) => s.setHeatmapMode);
  const liveShading = useSolarStore((s) => s.liveShading);
  const selectedMonth = useSolarStore((s) => s.selectedMonth);
  const setSelectedMonth = useSolarStore((s) => s.setSelectedMonth);
  const annualAnalysisResult = useSolarStore((s) => s.annualAnalysisResult);

  // Playback state (FR-2.4)
  const isPlayingDay = useSolarStore((s) => s.isPlayingDay);
  const isPlayingYear = useSolarStore((s) => s.isPlayingYear);
  const togglePlayDay = useSolarStore((s) => s.togglePlayDay);
  const togglePlayYear = useSolarStore((s) => s.togglePlayYear);
  const playSpeed = useSolarStore((s) => s.playSpeed);
  const setPlaySpeed = useSolarStore((s) => s.setPlaySpeed);

  const [manualLat, setManualLat] = useState(location.latitude.toString());
  const [manualLon, setManualLon] = useState(location.longitude.toString());
  const [manualTz, setManualTz] = useState(location.timezone);
  const [coordError, setCoordError] = useState<string | null>(null);

  // Follow the location when it is changed elsewhere (city list, demo)
  useEffect(() => {
    setManualLat(location.latitude.toString());
    setManualLon(location.longitude.toString());
    setManualTz(location.timezone);
    setCoordError(null);
  }, [location.latitude, location.longitude, location.timezone]);

  // Quick season preset handler
  const handleSeasonPreset = (month: number, day: number) => {
    setDate(dateTime.year, month, day);
  };

  // Manual coordinate submit
  const handleApplyCoordinates = (e: React.FormEvent) => {
    e.preventDefault();
    const lat = parseFloat(manualLat);
    const lon = parseFloat(manualLon);

    if (Number.isNaN(lat) || lat < -90 || lat > 90) {
      setCoordError(t.planner.errors.latitude);
      return;
    }
    if (Number.isNaN(lon) || lon < -180 || lon > 180) {
      setCoordError(t.planner.errors.longitude);
      return;
    }
    if (!isValidTimezone(manualTz)) {
      setCoordError(t.planner.errors.timezone.replace('{value}', manualTz));
      return;
    }

    setCoordError(null);
    setLocation({
      city: `Custom (${lat.toFixed(2)}°, ${lon.toFixed(2)}°)`,
      country: 'Custom',
      latitude: Math.round(lat * 10000) / 10000,
      longitude: Math.round(lon * 10000) / 10000,
      timezone: manualTz,
    });
  };

  // Convert sunrise/sunset to percentages for slider markers
  const sunriseFraction = sunState.sunrise
    ? (() => {
        const parts = sunState.sunrise.localTimeFormatted.split(':').map(Number);
        return ((parts[0] + parts[1] / 60) / 24) * 100;
      })()
    : null;

  const sunsetFraction = sunState.sunset
    ? (() => {
        const parts = sunState.sunset.localTimeFormatted.split(':').map(Number);
        return ((parts[0] + parts[1] / 60) / 24) * 100;
      })()
    : null;

  // Format cardinal direction from azimuth
  const getCardinalDirection = (az: number): string => {
    let key: string;
    if (az >= 337.5 || az < 22.5) key = 'North';
    else if (az >= 22.5 && az < 67.5) key = 'North-East';
    else if (az >= 67.5 && az < 112.5) key = 'East';
    else if (az >= 112.5 && az < 157.5) key = 'South-East';
    else if (az >= 157.5 && az < 202.5) key = 'South';
    else if (az >= 202.5 && az < 247.5) key = 'South-West';
    else if (az >= 247.5 && az < 292.5) key = 'West';
    else key = 'North-West';
    return t.locationTime.cardinalDirections[key as keyof typeof t.locationTime.cardinalDirections] || key;
  };

  const formattedDateValue = `${dateTime.year}-${dateTime.month.toString().padStart(2, '0')}-${dateTime.day.toString().padStart(2, '0')}`;

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="text-xs font-semibold text-secondary">{t.locationTime.customCoordinates}</div>
        <p className="text-xs text-muted">{t.planner.customCoordinatesHelp}</p>
          <form onSubmit={handleApplyCoordinates} className="space-y-2">
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <label className="text-xs text-secondary font-mono">{t.locationTime.latLabel}</label>
                <input
                  type="text"
                  value={manualLat}
                  onChange={(e) => setManualLat(e.target.value)}
                  className="w-full mt-0.5 px-2.5 py-1.5 bg-bg border border-control rounded-lg text-primary font-mono text-xs focus:outline-none focus:border-sky-500"
                />
              </div>
              <div>
                <label className="text-xs text-secondary font-mono">{t.locationTime.lonLabel}</label>
                <input
                  type="text"
                  value={manualLon}
                  onChange={(e) => setManualLon(e.target.value)}
                  className="w-full mt-0.5 px-2.5 py-1.5 bg-bg border border-control rounded-lg text-primary font-mono text-xs focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>

            <div>
              <label className="text-xs text-secondary font-mono">{t.locationTime.tzLabel}</label>
              <input
                type="text"
                value={manualTz}
                onChange={(e) => setManualTz(e.target.value)}
                placeholder={t.planner.expert.timezonePlaceholder}
                className="w-full mt-0.5 px-2.5 py-1.5 bg-bg border border-control rounded-lg text-primary font-mono text-xs focus:outline-none focus:border-sky-500"
              />
            </div>

            {coordError && (
              <div role="alert" className="text-xs text-danger bg-red-950/40 p-2 rounded-lg border border-red-500/20">
                {coordError}
              </div>
            )}

            <button
              type="submit"
              className="w-full py-1.5 px-3 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 text-info border border-sky-500/30 text-xs font-semibold transition-colors"
            >
              {t.locationTime.applyCoordinates}
            </button>
          </form>
      </div>

      <p className="text-xs text-muted">{t.planner.sunHelp}</p>

      {/* Date & Astronomical Seasons */}
      <div className="p-3.5 rounded-xl bg-surface-1/60 border border-default space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-secondary">
            <Calendar className="w-4 h-4 text-accent" />
            <span>{t.locationTime.dateTime}</span>
          </div>
          <span className="text-xs font-mono text-secondary">{t.planner.expert.ephemeris}</span>
        </div>

        {/* Date Input */}
        <input
          type="date"
          value={formattedDateValue}
          onChange={(e) => {
            const parts = e.target.value.split('-').map(Number);
            if (parts.length === 3 && !Number.isNaN(parts[0])) {
              setDate(parts[0], parts[1], parts[2]);
            }
          }}
          className="w-full px-3 py-2 bg-bg border border-control rounded-xl text-xs text-primary font-mono focus:outline-none focus:border-amber-500 cursor-pointer"
        />

        {/* Season Solstice / Equinox Presets */}
        <div className="grid grid-cols-4 gap-1.5 text-xs font-medium pt-1">
          <button
            onClick={() => handleSeasonPreset(3, 20)}
            className={`py-1.5 px-1 rounded-lg text-center transition-colors border ${
              dateTime.month === 3 && dateTime.day === 20
                ? 'bg-amber-500/20 text-accent border-amber-500/40'
                : 'bg-bg hover:bg-slate-800 text-secondary border-default'
            }`}
            title={t.locationTime.seasonPresets.springEquinox}
          >
            {t.locationTime.seasonPresets.mar20}
          </button>
          <button
            onClick={() => handleSeasonPreset(6, 21)}
            className={`py-1.5 px-1 rounded-lg text-center transition-colors border ${
              dateTime.month === 6 && dateTime.day === 21
                ? 'bg-amber-500/20 text-accent border-amber-500/40'
                : 'bg-bg hover:bg-slate-800 text-secondary border-default'
            }`}
            title={t.locationTime.seasonPresets.summerSolstice}
          >
            {t.locationTime.seasonPresets.jun21}
          </button>
          <button
            onClick={() => handleSeasonPreset(9, 22)}
            className={`py-1.5 px-1 rounded-lg text-center transition-colors border ${
              dateTime.month === 9 && dateTime.day === 22
                ? 'bg-amber-500/20 text-accent border-amber-500/40'
                : 'bg-bg hover:bg-slate-800 text-secondary border-default'
            }`}
            title={t.locationTime.seasonPresets.autumnEquinox}
          >
            {t.locationTime.seasonPresets.sep22}
          </button>
          <button
            onClick={() => handleSeasonPreset(12, 21)}
            className={`py-1.5 px-1 rounded-lg text-center transition-colors border ${
              dateTime.month === 12 && dateTime.day === 21
                ? 'bg-amber-500/20 text-accent border-amber-500/40'
                : 'bg-bg hover:bg-slate-800 text-secondary border-default'
            }`}
            title={t.locationTime.seasonPresets.winterSolstice}
          >
            {t.locationTime.seasonPresets.dec21}
          </button>
        </div>

        {/* Play Year Seasonal Animation Control (FR-2.4) */}
        <div className="flex items-center justify-between pt-2 border-t border-default/80">
          <button
            onClick={togglePlayYear}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              isPlayingYear
                ? 'bg-sky-500 text-slate-950 font-bold shadow-md'
                : 'bg-bg hover:bg-slate-800 text-info border border-sky-500/30'
            }`}
          >
            {isPlayingYear ? <Pause className="w-3.5 h-3.5 fill-current" /> : <RotateCw className="w-3.5 h-3.5" />}
            <span>{isPlayingYear ? t.locationTime.pauseAnnual : t.locationTime.playYear}</span>
          </button>

          <div className="flex items-center gap-1 text-xs font-mono text-secondary">
            <span>{t.locationTime.speed}</span>
            <SegmentedControl
              label={t.locationTime.speed}
              value={playSpeed}
              onChange={setPlaySpeed}
              options={[1, 2, 4].map((spd) => ({ value: spd, label: `${spd}x` }))}
            />
          </div>
        </div>
      </div>

      {/* Diurnal Time Slider & Solar Status (FR-2.4) */}
      <div className="p-3.5 rounded-xl bg-surface-1/60 border border-default space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-secondary">
            <Clock className="w-4 h-4 text-accent" />
            <span>{t.locationTime.localTimeOfDay}</span>
          </div>
          <div className="flex items-center gap-2">
            {/* Play Day Button */}
            <button
              onClick={togglePlayDay}
              className={`flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold transition-all ${
                isPlayingDay
                  ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                  : 'bg-bg hover:bg-slate-800 text-accent border border-amber-500/30'
              }`}
              title={t.planner.expert.playDayHint}
            >
              {isPlayingDay ? <Pause className="w-3 h-3 fill-current" /> : <Play className="w-3 h-3 fill-current" />}
              <span>{isPlayingDay ? t.locationTime.pauseDay : t.locationTime.playDay}</span>
            </button>
            {/* Solar State Badge */}
            {sunState.isPolarDay && (
              <span className="text-xs font-mono px-2 py-0.5 rounded bg-sky-500/20 text-info border border-sky-500/30">
                {t.locationTime.polarDayBadge}
              </span>
            )}
            {sunState.isPolarNight && (
              <span className="text-xs font-mono px-2 py-0.5 rounded bg-info/20 text-info border border-info/30">
                {t.locationTime.polarNightBadge}
              </span>
            )}
            {!sunState.isPolarDay && !sunState.isPolarNight && (
              <>
                {sunState.elevationDeg > 0 ? (
                  <span className="text-xs font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-success border border-emerald-500/20">
                    {t.locationTime.daylight}
                  </span>
                ) : sunState.elevationDeg >= -6 ? (
                  <span className="text-xs font-mono px-2 py-0.5 rounded bg-info/20 text-info border border-info/30">
                    {t.locationTime.civilTwilight}
                  </span>
                ) : (
                  <span className="text-xs font-mono px-2 py-0.5 rounded bg-surface-2 text-secondary border border-strong">
                    {t.locationTime.night}
                  </span>
                )}
              </>
            )}
            <span className="font-mono text-accent font-bold bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-md text-xs">
              {sunState.formattedTime}
            </span>
          </div>
        </div>

        {/* 24-Hour Slider with Sunrise/Sunset Track Markers */}
        <div className="relative pt-2 pb-1">
          {/* Track Markers for Sunrise and Sunset */}
          {sunriseFraction !== null && (
            <div
              className="absolute top-0 transform -translate-x-1/2 flex flex-col items-center pointer-events-none"
              style={{ left: `${sunriseFraction}%` }}
            >
              <span className="text-xs font-mono text-accent font-bold">▲</span>
              <span className="text-xs font-mono text-accent -mt-1">{t.locationTime.riseMarker}</span>
            </div>
          )}
          {sunsetFraction !== null && (
            <div
              className="absolute top-0 transform -translate-x-1/2 flex flex-col items-center pointer-events-none"
              style={{ left: `${sunsetFraction}%` }}
            >
              <span className="text-xs font-mono text-orange-400 font-bold">▲</span>
              <span className="text-xs font-mono text-orange-400 -mt-1">{t.locationTime.setMarker}</span>
            </div>
          )}

          <input
            type="range"
            min={0}
            max={24}
            step={0.1}
            value={dateTime.timeDecimal}
            onChange={(e) => setTimeOfDay(parseFloat(e.target.value))}
            className="w-full h-2 bg-surface-2 rounded-lg appearance-none cursor-pointer accent-amber-500 hover:accent-amber-400 mt-3"
          />

          <div className="flex justify-between text-xs font-mono text-muted mt-1">
            <span>00:00</span>
            <span>06:00</span>
            <span>12:00</span>
            <span>18:00</span>
            <span>24:00</span>
          </div>
        </div>
      </div>

      {/* Persistent Astronomical Readout (FR-2.3) */}
      <div className="p-3.5 rounded-xl bg-surface-1/60 border border-default space-y-2.5">
        <div className="flex items-center justify-between text-xs font-semibold text-secondary">
          <span className="flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5 text-info" />
            {t.locationTime.astronomicalReadout}
          </span>
          <span className="text-xs font-mono text-secondary">
            {t.locationTime.utcPrefix} {sunState.utcDate.toISOString().slice(11, 16)}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs font-mono">
          <div className="p-2 rounded-lg bg-bg border border-default/80">
            <div className="text-xs text-secondary uppercase">{t.locationTime.solarElevation}</div>
            <div className="text-sm font-bold text-primary mt-0.5 flex items-baseline gap-1">
              <span>{sunState.elevationDeg}°</span>
              <span className="text-xs text-muted font-normal">
                ({sunState.unrefractedElevationDeg}° {t.locationTime.geomSuffix})
              </span>
            </div>
          </div>

          <div className="p-2 rounded-lg bg-bg border border-default/80">
            <div className="text-xs text-secondary uppercase">{t.locationTime.solarAzimuth}</div>
            <div className="text-sm font-bold text-primary mt-0.5 flex items-baseline gap-1">
              <span>{sunState.azimuthDeg}°</span>
              <span className="text-xs text-info font-normal">
                ({getCardinalDirection(sunState.azimuthDeg)})
              </span>
            </div>
          </div>

          <div className="p-2 rounded-lg bg-bg border border-default/80">
            <div className="text-xs text-secondary uppercase flex items-center gap-1">
              <Sunrise className="w-3 h-3 text-accent" />
              <span>{t.locationTime.sunriseSunset}</span>
            </div>
            <div className="text-xs font-bold text-primary mt-1">
              {sunState.isPolarDay
                ? t.locationTime.sunNeverSets
                : sunState.isPolarNight
                ? t.locationTime.sunNeverRises
                : `${sunState.sunrise?.localTimeFormatted || '--'} / ${sunState.sunset?.localTimeFormatted || '--'}`}
            </div>
          </div>

          <div className="p-2 rounded-lg bg-bg border border-default/80">
            <div className="text-xs text-secondary uppercase flex items-center gap-1">
              <Sun className="w-3 h-3 text-accent" />
              <span>{t.locationTime.solarNoonDayLen}</span>
            </div>
            <div className="text-xs font-bold text-primary mt-1">
              {sunState.solarNoon.localTimeFormatted} ({sunState.solarNoon.elevationDeg}°) • {t.planner.expert.dayLength
                .replace('{h}', String(Math.floor(sunState.dayLengthMinutes / 60)))
                .replace('{m}', String(sunState.dayLengthMinutes % 60))}
            </div>
          </div>
        </div>
      </div>

      <p className="text-xs text-muted">{t.planner.heatmapHelp}</p>

      {/* Heatmap Mode & Shading Metric (FR-4.5, FR-5.3, FR-6.5) */}
      <div className="p-3.5 rounded-xl bg-surface-1/60 border border-default space-y-2.5">
        <div className="flex items-center justify-between text-xs font-semibold text-secondary">
          <span className="flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-success" />
            {t.locationTime.heatmapModeTitle}
          </span>
          {heatmapMode === 'live' && liveShading && (
            <span className="text-xs font-mono text-success font-bold">
              {Math.round(liveShading.litRatio * 100)}% {t.locationTime.roofLitNow}
            </span>
          )}
          {heatmapMode === 'annual' && annualAnalysisResult && (
            <span className="text-xs font-mono text-info font-bold">
              {annualAnalysisResult.averageAnnualKWhPerM2} kWh/m²/yr
            </span>
          )}
          {heatmapMode === 'monthly' && annualAnalysisResult && (
            <span className="text-xs font-mono text-accent font-bold">
              {annualAnalysisResult.monthlyAveragesKWhPerM2[selectedMonth]} kWh/m²
            </span>
          )}
        </div>

        {/* 3-Way Heatmap Mode Switcher */}
        <div className="grid grid-cols-3 gap-1 text-xs font-medium">
          <button
            onClick={() => setHeatmapMode('live')}
            className={`py-2 px-1.5 rounded-xl border flex items-center justify-center gap-1 transition-all ${
              heatmapMode === 'live'
                ? 'bg-emerald-500/20 text-success border-emerald-500/40 shadow-sm font-semibold'
                : 'bg-bg hover:bg-slate-800 text-secondary border-default'
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
            <span>{t.locationTime.liveMode}</span>
          </button>

          <button
            onClick={() => setHeatmapMode('annual')}
            className={`py-2 px-1.5 rounded-xl border flex items-center justify-center gap-1 transition-all ${
              heatmapMode === 'annual'
                ? 'bg-sky-500/20 text-info border-sky-500/40 shadow-sm font-semibold'
                : 'bg-bg hover:bg-slate-800 text-secondary border-default'
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-sky-400 shrink-0" />
            <span>{t.locationTime.annualMode}</span>
          </button>

          <button
            onClick={() => setHeatmapMode('monthly')}
            className={`py-2 px-1.5 rounded-xl border flex items-center justify-center gap-1 transition-all ${
              heatmapMode === 'monthly'
                ? 'bg-amber-500/20 text-accent border-amber-500/40 shadow-sm font-semibold'
                : 'bg-bg hover:bg-slate-800 text-secondary border-default'
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-accent shrink-0" />
            <span>{t.locationTime.monthlyMode}</span>
          </button>
        </div>

        {/* 12-Month Selector (visible when Monthly mode is active) */}
        {heatmapMode === 'monthly' && (
          <div className="pt-1.5 border-t border-default space-y-1.5">
            <div className="flex items-center justify-between text-xs text-secondary font-mono">
              <span>{t.locationTime.selectMonth}</span>
              <span className="text-accent font-bold">
                {t.locationTime.monthNames[selectedMonth]}
              </span>
            </div>

            <div className="grid grid-cols-6 gap-1 text-xs font-mono">
              {t.locationTime.monthNamesShort.map((monthName, idx) => (
                <button
                  key={monthName}
                  onClick={() => setSelectedMonth(idx)}
                  className={`py-1 rounded-lg border text-center transition-all ${
                    selectedMonth === idx
                      ? 'bg-amber-500/30 text-amber-200 border-amber-500/60 font-bold shadow-sm'
                      : 'bg-bg hover:bg-slate-800/80 text-secondary border-default/80'
                  }`}
                >
                  {monthName}
                </button>
              ))}
            </div>
          </div>
        )}

        {heatmapMode === 'live' && liveShading && (
          <div className="text-xs text-secondary flex items-center justify-between pt-1 font-mono">
            <span>{t.locationTime.litCellsLabel} {liveShading.litCellsCount} {t.planner.expert.cells}</span>
            <span>{t.locationTime.shadedCellsLabel} {liveShading.shadedCellsCount} {t.planner.expert.cells}</span>
            <span>{t.locationTime.obstaclesCellsLabel} {liveShading.obstacleCellsCount}</span>
          </div>
        )}
      </div>
    </div>
  );
}
