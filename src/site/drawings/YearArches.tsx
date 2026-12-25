import figures from '../figures.json';
import { withFigures } from '../content/figureText';
import { useSiteCopy } from '../content/useSiteCopy';

const TOP = 1300; // kWh at the crown of an arch
const HEIGHT = 150;

/** Twelve windows filled with a month's electricity each; the line across is the building's monthly use. */
export function YearArches() {
  const t = useSiteCopy().arches;
  const y = (kwh: number) => HEIGHT * (1 - kwh / TOP);
  const use = y(figures.monthlyUseKWh);
  return (
    <figure className="arches">
      <div className="arches-row">
        {figures.monthlyKWh.map((kwh, m) => (
          <div key={m} className="arch-month">
            <svg viewBox={`0 0 50 ${HEIGHT}`} aria-hidden="true">
              <clipPath id={`arch-${m}`}><path d={`M0 ${HEIGHT}V25a25 25 0 0 1 50 0V${HEIGHT}Z`} /></clipPath>
              <g clipPath={`url(#arch-${m})`}>
                <rect width="50" height={HEIGHT} className="arch-empty" fill="#13231d" />
                <rect y={y(kwh)} width="50" height={HEIGHT} fill="#fbc044" />
                <path d={`M0 0H7V${HEIGHT}H0Z`} fill="#fff3cf" opacity=".28" />
                <path d={`M0 ${use}H50`} className="arch-use" stroke="#f7fbf9" strokeWidth="1.6" />
              </g>
            </svg>
            <b>{kwh.toLocaleString('en-US')}</b>
            <span>{t.months[m]}</span>
          </div>
        ))}
      </div>
      <figcaption>{withFigures(t.caption)}</figcaption>
    </figure>
  );
}
