import figures from '../figures.json';
import { withFigures } from '../content/figureText';
import { useSiteCopy } from '../content/useSiteCopy';
import { RoofPlan } from './RoofPlan';

const TOP = Math.max(...figures.monthlyKWh);

/** A drawing of the printed report, filled with the example roof's figures. Not the report itself. */
export function SampleReport() {
  const copy = useSiteCopy();
  const t = copy.installers.report;
  return (
    <figure className="sheet">
      <div className="sheet-page">
        <h3>{t.title}</h3>
        <p>{withFigures(t.building)}</p>
        <RoofPlan show="year" panels label={withFigures(copy.how.panelLabel)} />
        <dl>{t.rows.map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{withFigures(value)}</dd></div>)}</dl>
        <div className="sheet-months" aria-hidden="true">
          {figures.monthlyKWh.map((kwh, m) => <i key={m} style={{ height: `${(kwh / TOP) * 100}%` }} />)}
        </div>
        <p className="sheet-first"><span>{copy.arches.months[0]}</span><span>{t.months}</span><span>{copy.arches.months[11]}</span></p>
        <p className="sheet-sign">{t.sign}</p>
      </div>
      <figcaption>{t.caption}</figcaption>
    </figure>
  );
}
