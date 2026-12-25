import { useLanguage } from '../../i18n/useLanguage';
import { clockLabel } from '../content/clockLabel';
import { useSiteCopy } from '../content/useSiteCopy';
import { useSunClock, type Season } from '../sunClock';

/** The day as a marble band. Dragging the sun moves the time everywhere on the page. */
export function SunTrack({ plays = false }: { /** The day runs by itself on this page, so it can be paused. */ plays?: boolean }) {
  const { moment, playing, setPlaying, setMinutes, setSeason } = useSunClock();
  const language = useLanguage((s) => s.language);
  const t = useSiteCopy().sun;
  const time = clockLabel(moment.minutes, language);
  // Whole five-minute steps, so that every stop on the band is a time people would say.
  const [first, last] = [Math.ceil(moment.sunrise / 5) * 5, Math.floor(moment.sunset / 5) * 5];
  const share = (m: number) => ((m - first) / (last - first)) * 100;
  const hours = [6, 8, 10, 12, 14, 16, 18].map((h) => h * 60).filter((m) => m > moment.sunrise + 20 && m < moment.sunset - 20);
  const stop = () => plays && setPlaying(false);

  return (
    <div className={plays ? 'suntrack suntrack-plays' : 'suntrack'}>
      {plays && (
        <button type="button" className="suntrack-play" aria-label={playing ? t.pause : t.play} onClick={() => setPlaying(!playing)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d={playing ? 'M6 4h4v16H6zM14 4h4v16h-4z' : 'M7 3.5v17L20.5 12z'} /></svg>
        </button>
      )}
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
