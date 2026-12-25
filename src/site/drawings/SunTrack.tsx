import { useEffect, useRef } from 'react';
import { useLanguage } from '../../i18n/useLanguage';
import { clockLabel } from '../content/clockLabel';
import { useSiteCopy } from '../content/useSiteCopy';
import { prefersStill } from '../motion';
import { useSunClock, type Season } from '../sunClock';

/** The day as a marble band. Dragging the sun moves the time everywhere on the page. */
export function SunTrack({ intro = false }: { intro?: boolean }) {
  const { moment, setMinutes, setSeason } = useSunClock();
  const language = useLanguage((s) => s.language);
  const t = useSiteCopy().sun;
  const touched = useRef(false);

  // The page's one entrance: the morning passes and stops in mid-afternoon.
  useEffect(() => {
    if (!intro || prefersStill()) return;
    const [from, to, length] = [useSunClock.getState().moment.sunrise + 40, 14 * 60 + 30, 2800];
    let frame = 0;
    let began = 0;
    const step = (now: number) => {
      began ||= now;
      if (touched.current) return;
      const p = Math.min(1, (now - began) / length);
      setMinutes(Math.round(from + (to - from) * (1 - (1 - p) ** 4)));
      if (p < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [intro, setMinutes]);

  const time = clockLabel(moment.minutes, language);
  // Whole five-minute steps, so that every stop on the band is a time people would say.
  const [first, last] = [Math.ceil(moment.sunrise / 5) * 5, Math.floor(moment.sunset / 5) * 5];
  const share = (m: number) => ((m - first) / (last - first)) * 100;
  const hours = [6, 8, 10, 12, 14, 16, 18].map((h) => h * 60).filter((m) => m > moment.sunrise + 20 && m < moment.sunset - 20);
  const stop = () => (touched.current = true);

  return (
    <div className="suntrack">
      <p className="suntrack-now" aria-hidden="true">
        <b>{time}</b>
        <span>{t.lit.replace('{percent}', String(moment.litPercent))}</span>
      </p>
      <div className="suntrack-day">
        <input
          type="range"
          min={first}
          max={last}
          step={5}
          value={moment.minutes}
          onPointerDown={stop}
          onKeyDown={stop}
          onChange={(e) => { stop(); setMinutes(Number(e.target.value)); }}
          aria-label={t.label}
          aria-valuetext={`${time}. ${t.lit.replace('{percent}', String(moment.litPercent))}`}
          style={{ '--at': `${share(moment.minutes)}%` } as React.CSSProperties}
        />
        <div className="suntrack-hours" aria-hidden="true">
          {hours.map((m) => <span key={m} style={{ left: `${share(m)}%` }}>{clockLabel(m, language, true)}</span>)}
        </div>
      </div>
      <fieldset className="suntrack-season">
        <legend className="visually-hidden">{t.season}</legend>
        {(['december', 'june'] as Season[]).map((s) => (
          <label key={s}>
            <input type="radio" name="season" checked={moment.season === s} onChange={() => { stop(); setSeason(s); }} />
            <span>{t[s]}</span>
          </label>
        ))}
      </fieldset>
    </div>
  );
}
