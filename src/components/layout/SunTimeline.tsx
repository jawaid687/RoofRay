import { useEffect, useMemo, useRef, useState } from 'react';
import { Sun, Sunrise, Sunset, type LucideIcon } from 'lucide-react';
import { useSolarStore } from '../../store/useSolarStore';
import { useLanguage } from '../../i18n/useLanguage';
import { calculateNOAASunPosition } from '../../simulation/sunPosition';
import { clockHours, sunElevationAt } from './sunTrack';

const DAY_HOURS = 24;

/** Night is the bare track; from sunrise the strip fills with colour as the sun climbs. */
function daylight(elevationDeg: number): string {
  const alpha = elevationDeg <= 0 ? 0.18 : 0.36 + 0.6 * Math.sin((elevationDeg * Math.PI) / 180);
  return `rgb(var(--color-accent) / ${alpha.toFixed(3)})`;
}

/** One coloured strip with its playhead: the day runs night to night, the year January to December. */
interface StripProps {
  label: string;
  valueText: string;
  min: number;
  max: number;
  step: number;
  value: number;
  /** What one arrow key press moves, when that should be more than a step. */
  keyStep?: number;
  onChange: (value: number) => void;
  colours: string;
  playing: boolean;
  setPlaying: (playing: boolean) => void;
}

/**
 * A new time or date moves the sun, the shadows and the shading, so at most one goes out per screen frame,
 * while the playhead itself stays under the pointer. Playback waits while the playhead is held.
 */
function Strip({ label, valueText, min, max, step, value, keyStep, onChange, colours, playing, setPlaying }: StripProps) {
  const [held, setHeld] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);
  const latest = useRef(value);
  const frame = useRef(0);
  const resume = useRef(false);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const send = () => {
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    // Playback counts on from where it started, so it is restarted from the new place (arrow keys while playing).
    if (playing) setPlaying(false);
    onChange(latest.current);
    if (playing) setPlaying(true);
    setHeld(null);
  };
  const move = (next: number) => {
    latest.current = Math.max(min, Math.min(max, next));
    setHeld(latest.current);
    if (!frame.current) frame.current = requestAnimationFrame(send);
  };
  const release = () => {
    setDragging(false);
    // The last place must be in before playback goes on from it.
    if (frame.current) send();
    if (resume.current) setPlaying(true);
    resume.current = false;
  };
  const shown = held ?? value;

  return (
    <div className="group/strip relative h-8 -mx-2.5 px-2.5 flex items-center">
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={shown}
        aria-label={label}
        aria-valuetext={valueText}
        onChange={(e) => move(parseFloat(e.target.value))}
        onKeyDown={(e) => {
          const way = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
          if (!way || !keyStep) return;
          e.preventDefault();
          move(shown + way * keyStep);
        }}
        onPointerDown={() => {
          resume.current = playing;
          if (playing) setPlaying(false);
        }}
        onPointerMove={(e) => {
          if (e.buttons && !dragging) setDragging(true);
        }}
        onPointerUp={release}
        onPointerCancel={release}
        className="sun-seek peer absolute inset-0 z-10 m-0 w-full appearance-none opacity-0 cursor-pointer"
      />
      <div aria-hidden="true" className="w-full h-2 rounded-full" style={{ background: colours }} />
      <div aria-hidden="true" className="absolute inset-y-0 inset-x-2.5 flex items-center pointer-events-none peer-focus-visible:[&>span]:outline">
        {/* Glides to a clicked spot; under a dragging pointer or while playing it is moved every frame already. */}
        <span
          className={`absolute w-4 h-4 -translate-x-1/2 rounded-full bg-[rgb(var(--color-text-primary))] ring-2 ring-surface-1 outline-2 outline-offset-2 outline-accent group-hover/strip:scale-110 ${
            dragging || playing ? 'transition-transform' : 'transition-[left,transform]'
          } duration-200 ease-out motion-reduce:transition-none`}
          style={{ left: `${((shown - min) / (max - min)) * 100}%` }}
        />
      </div>
    </div>
  );
}

const asGradient = (colours: string[]) => `linear-gradient(to right, ${colours.join(', ')})`;

export function DayTimeline() {
  const { t } = useLanguage();
  const vc = t.viewportControls;
  const time = useSolarStore((s) => s.dateTime.timeDecimal);
  const setTimeOfDay = useSolarStore((s) => s.setTimeOfDay);
  const latitude = useSolarStore((s) => s.location.latitude);
  const formattedTime = useSolarStore((s) => s.sunState.formattedTime);
  const sunrise = useSolarStore((s) => s.sunState.sunrise?.localTimeFormatted);
  const sunset = useSolarStore((s) => s.sunState.sunset?.localTimeFormatted);
  const noon = useSolarStore((s) => s.sunState.solarNoon.localTimeFormatted);
  // The sun's declination drifts by a hair through the day; half a degree is finer than the eye can see here.
  const declination = useSolarStore((s) => Math.round(s.sunState.declinationDeg * 2) / 2);
  const playing = useSolarStore((s) => s.isPlayingDay);
  const setPlaying = useSolarStore((s) => s.setPlayDay);

  const colours = useMemo(() => {
    const day = { declinationDeg: declination, noon };
    return asGradient(Array.from({ length: DAY_HOURS * 2 + 1 }, (_, i) => daylight(sunElevationAt(i / 2, day, latitude))));
  }, [declination, noon, latitude]);

  // On short winter days the three labels would meet: noon gives way first, then the other two part.
  const daylightHours = sunrise && sunset ? clockHours(sunset) - clockHours(sunrise) : DAY_HOURS;
  const veryShort = daylightHours < 6;
  const marks: { key: string; at: string; label: string; Icon: LucideIcon; place: string }[] = [
    ...(sunrise ? [{ key: 'rise', at: sunrise, label: vc.jumpSunrise, Icon: Sunrise, place: veryShort ? '-translate-x-full' : '-translate-x-1/2' }] : []),
    ...(veryShort ? [] : [{ key: 'noon', at: noon, label: vc.jumpNoon, Icon: Sun, place: `-translate-x-1/2 ${daylightHours < 9 ? 'sun-player-wide' : ''}` }]),
    ...(sunset ? [{ key: 'set', at: sunset, label: vc.jumpSunset, Icon: Sunset, place: veryShort ? '' : '-translate-x-1/2' }] : []),
  ];

  return (
    <>
      <Strip label={t.panelYield.timeOfDay} valueText={formattedTime} min={0} max={DAY_HOURS} step={1 / 60} keyStep={0.25} value={time} onChange={setTimeOfDay} colours={colours} playing={playing} setPlaying={setPlaying} />
      <div className="sun-marks relative">
        {marks.map(({ key, at, label, Icon, place }) => (
          <button
            key={key}
            type="button"
            onClick={() => setTimeOfDay(clockHours(at))}
            title={`${label} (${at})`}
            aria-label={`${label} (${at})`}
            style={{ left: `${(clockHours(at) / DAY_HOURS) * 100}%` }}
            className={`absolute h-full px-1.5 rounded-md text-xs tabular-nums whitespace-nowrap text-secondary hover:text-primary hover:bg-surface-2 transition-colors ${place}`}
          >
            <Icon className="inline-block align-[-0.1875rem] mr-1 w-3.5 h-3.5 text-accent" aria-hidden="true" />
            {at}
          </button>
        ))}
      </div>
    </>
  );
}

/** Only calls the store's existing setDate, so the sun, 3D shadows and live shading all follow by themselves. */
export function YearTimeline() {
  const { t, language } = useLanguage();
  const locale = language === 'bn' ? 'bn-BD' : 'en-US';
  const year = useSolarStore((s) => s.dateTime.year);
  const month = useSolarStore((s) => s.dateTime.month);
  const day = useSolarStore((s) => s.dateTime.day);
  const playing = useSolarStore((s) => s.isPlayingYear);
  const setPlaying = useSolarStore((s) => s.setPlayYear);
  const setDate = useSolarStore((s) => s.setDate);
  const { latitude, longitude, timezone } = useSolarStore((s) => s.location);

  const dayNumber = (m: number, d: number) => Math.round((Date.UTC(year, m, d) - Date.UTC(year, 0, 1)) / 86400000) + 1;
  const daysInYear = dayNumber(11, 31);

  // The noon sun through the year: brightest in the local summer, whichever half of the year that is.
  const colours = useMemo(
    () =>
      asGradient(Array.from({ length: 25 }, (_, i) => {
        const date = new Date(Date.UTC(year, 0, 1 + Math.round((i / 24) * (daysInYear - 1))));
        const sun = calculateNOAASunPosition({
          latitude,
          longitude,
          timezone,
          date: { year, month: date.getUTCMonth() + 1, day: date.getUTCDate() },
          time: 12,
        });
        const noon = sun.solarNoon.localTimeFormatted;
        return daylight(sunElevationAt(clockHours(noon), { declinationDeg: sun.declinationDeg, noon }, latitude));
      })),
    [year, daysInYear, latitude, longitude, timezone],
  );
  const months = useMemo(
    () =>
      Array.from({ length: 12 }, (_, m) => ({
        short: new Date(2000, m, 1).toLocaleDateString(locale, { month: 'short' }),
        narrow: new Date(2000, m, 1).toLocaleDateString(locale, { month: 'narrow' }),
      })),
    [locale],
  );

  return (
    <>
      <Strip
        label={t.panelYield.dayOfYear}
        valueText={new Date(year, month - 1, day).toLocaleDateString(locale, { month: 'long', day: 'numeric' })}
        min={1}
        max={daysInYear}
        step={1}
        value={dayNumber(month - 1, day)}
        onChange={(n) => {
          const d = new Date(Date.UTC(year, 0, n));
          setDate(year, d.getUTCMonth() + 1, d.getUTCDate());
        }}
        colours={colours}
        playing={playing}
        setPlaying={setPlaying}
      />
      <div aria-hidden="true" className="sun-marks relative text-xs leading-6">
        {months.map(({ short, narrow }, m) => (
          <span
            key={m}
            className={`absolute -translate-x-1/2 whitespace-nowrap ${m === month - 1 ? 'font-semibold text-primary' : 'text-secondary'}`}
            style={{ left: `${((dayNumber(m, 15) - 1) / (daysInYear - 1)) * 100}%` }}
          >
            <span className="sun-player-narrow">{narrow}</span>
            <span className="sun-player-wide">{short}</span>
          </span>
        ))}
      </div>
    </>
  );
}
