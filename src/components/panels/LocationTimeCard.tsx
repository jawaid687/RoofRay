import { useEffect, useState } from 'react';
import { useSolarStore } from '../../store/useSolarStore';
import { useChosen, usePlanChoices } from '../../store/usePlanChoices';
import { usePreferencesStore } from '../../store/usePreferencesStore';
import { useLanguage } from '../../i18n/useLanguage';
import { localizeCity } from '../../i18n/localize';
import { CITY_PRESETS } from '../../config/assumptions';
import { isValidTimezone } from '../../simulation/timezone';
import {
  Globe,
  MapPin,
} from 'lucide-react';

/** City choice: the only location input most people need. */
/** Geometry check sites: still valid in links and saved projects, not offered to owners. */
const HIDDEN_PRESETS = ['equator', 'cancer'];

export function LocationPicker() {
  const { t } = useLanguage();
  const location = useSolarStore((s) => s.location);
  const setCityPreset = useSolarStore((s) => s.setCityPreset);
  const chosen = useChosen().location;
  const choose = usePlanChoices((s) => s.choose);
  const advanced = usePreferencesStore((s) => s.uiMode === 'advanced');
  const presetId = CITY_PRESETS.find((c) => c.name === location.city)?.id;
  // The list shows the place name alone: "San Francisco, CA" reads as "San Francisco".
  const option = (c: (typeof CITY_PRESETS)[number]) => (
    <option key={c.id} value={c.id}>
      {t.locationTime.cityNames[c.id] ?? c.name.split(',')[0]}
    </option>
  );

  return (
    <div data-tour="location-time" className="space-y-1.5">
      <label htmlFor="planner-location" className="text-xs font-semibold text-secondary flex items-center gap-1.5">
        <Globe className="w-4 h-4 text-info" />
        <span>{t.planner.review.location}</span>
      </label>
      <select
        id="planner-location"
        value={chosen ? presetId ?? 'custom' : ''}
        onChange={(e) => {
          if (!e.target.value || e.target.value === 'custom') return;
          choose('location');
          setCityPreset(e.target.value);
        }}
        className="w-full px-3 py-2.5 bg-surface-1 border border-control rounded-xl text-sm text-primary font-medium focus:outline-none focus:border-sky-500 cursor-pointer"
      >
        {!chosen && <option value="">{t.visual.chooseLocation}</option>}
        <optgroup label={t.locationTime.bdDivisionsLabel}>{CITY_PRESETS.filter((c) => c.country === 'Bangladesh').map(option)}</optgroup>
        <optgroup label={t.locationTime.globalSitesLabel}>{CITY_PRESETS.filter((c) => c.country !== 'Bangladesh' && (!HIDDEN_PRESETS.includes(c.id) || c.id === presetId)).map(option)}</optgroup>
        {chosen && !presetId && (
          <option value="custom">{localizeCity(location.city, t)} ({t.locationTime.customLocation})</option>
        )}
      </select>
      {chosen && advanced && (
        <div className="flex items-center justify-between gap-2 text-xs tabular-nums text-secondary">
          <span className="flex items-center gap-1">
            <MapPin className="w-3 h-3 text-info" />
            {location.latitude.toFixed(4)}°, {location.longitude.toFixed(4)}°
          </span>
          <span>{location.timezone}</span>
        </div>
      )}
    </div>
  );
}

/** Advanced only: type a place that is not in the list. */
export function CustomCoordinates() {
  const { t } = useLanguage();
  const location = useSolarStore((s) => s.location);
  const setLocation = useSolarStore((s) => s.setLocation);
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

  return (
    <div className="pt-3">
          <form onSubmit={handleApplyCoordinates} className="space-y-2">
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <label className="text-xs text-secondary tabular-nums">{t.locationTime.latLabel}</label>
                <input
                  type="text"
                  value={manualLat}
                  onChange={(e) => setManualLat(e.target.value)}
                  className="w-full mt-0.5 px-2.5 py-1.5 bg-bg border border-control rounded-lg text-primary tabular-nums text-xs focus:outline-none focus:border-sky-500"
                />
              </div>
              <div>
                <label className="text-xs text-secondary tabular-nums">{t.locationTime.lonLabel}</label>
                <input
                  type="text"
                  value={manualLon}
                  onChange={(e) => setManualLon(e.target.value)}
                  className="w-full mt-0.5 px-2.5 py-1.5 bg-bg border border-control rounded-lg text-primary tabular-nums text-xs focus:outline-none focus:border-sky-500"
                />
              </div>
            </div>

            <div>
              <label className="text-xs text-secondary tabular-nums">{t.locationTime.tzLabel}</label>
              <input
                type="text"
                value={manualTz}
                onChange={(e) => setManualTz(e.target.value)}
                placeholder={t.planner.expert.timezonePlaceholder}
                className="w-full mt-0.5 px-2.5 py-1.5 bg-bg border border-control rounded-lg text-primary tabular-nums text-xs focus:outline-none focus:border-sky-500"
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
  );
}
