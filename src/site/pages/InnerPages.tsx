import { Link } from '../../router/Router';
import { withFigures } from '../content/figureText';
import { useSiteCopy } from '../content/useSiteCopy';
import { ModelView } from '../drawings/ModelView';
import { Opening } from '../drawings/Opening';
import { RoofPlan } from '../drawings/RoofPlan';
import { SitePlan } from '../drawings/SitePlan';
import type { StillName } from '../drawings/Still';
import { SampleReport } from '../drawings/SampleReport';
import { SunTrack } from '../drawings/SunTrack';
import { YearArches } from '../drawings/YearArches';
import type { OpeningShape } from '../geometry';
import { Rich } from '../Rich';
import { usePageTitle } from '../usePageTitle';

interface PageHeadProps { title: string; description: string; lead: string; shape: OpeningShape; /** Leave out on pages with a sun to drag: the live model is shown. */ still?: StillName }

function PageHead({ title, description, lead, shape, still }: PageHeadProps) {
  usePageTitle(`${title} · RoofRay`, description);
  return (
    <header className={`pagehead pagehead-${still ? shape : 'live'}`}>
      <div>
        <h1 tabIndex={-1}>{title}</h1>
        <p><Rich text={lead} /></p>
      </div>
      {still ? <Opening shape={shape} still={still} /> : <div className="pagehead-scene"><ModelView view="above" /></div>}
    </header>
  );
}

function PageEnd({ title, text, to, action }: { title: string; text: string; to?: string; action?: string }) {
  return (
    <section className="pageend">
      <h2>{title}</h2>
      <p><Rich text={text} /></p>
      {to && <Link className="button" to={to}>{action}</Link>}
    </section>
  );
}

export function HowPage() {
  const copy = useSiteCopy();
  const t = copy.how;
  const drawings = [
    <SitePlan key="plan" label={t.planLabel} />,
    <RoofPlan key="now" show="now" label={t.nowLabel} />,
    <RoofPlan key="year" show="year" label={t.yearLabel} />,
    <RoofPlan key="panels" show="year" panels label={withFigures(t.panelLabel)} />,
    <YearArches key="arches" />,
  ];
  return (
    <>
      <PageHead {...t} shape="triangle" />
      <div className="stickyday"><SunTrack /></div>
      <ol className="steps">
        {t.steps.map((step, i) => (
          <li key={i} className={i === 4 ? 'steps-answer' : ''}>
            <div><h2>{step.title}</h2><p>{step.text}</p></div>
            {drawings[i]}
          </li>
        ))}
      </ol>
      <PageEnd {...t.end} to="/app?guide=true" action={copy.home.tour} />
    </>
  );
}

export function InstallersPage() {
  const copy = useSiteCopy();
  const t = copy.installers;
  return (
    <>
      <PageHead {...t} shape="arch" still="panels" />
      <section className="control">
        <h2>{t.control.heading}</h2>
        <RoofPlan show="year" panels label={withFigures(copy.how.panelLabel)} />
        <dl>{t.control.items.map((item) => <div key={item.title}><dt>{item.title}</dt><dd>{item.text}</dd></div>)}</dl>
      </section>
      <section className="handover">
        <div>
          <h2>{t.handover.heading}</h2>
          <p>{t.handover.text}</p>
          <ul>{t.handover.items.map((item) => <li key={item}>{item}</li>)}</ul>
        </div>
        <SampleReport />
      </section>
      <section className="rules">
        <h2>{t.rules.heading}</h2>
        <p>{t.rules.text}</p>
        <table><tbody>{t.rules.rows.map(([name, value]) => <tr key={name}><th scope="row">{name}</th><td>{value}</td></tr>)}</tbody></table>
      </section>
      <PageEnd {...t.end} to="/app?ui=advanced" action={copy.nav.open} />
    </>
  );
}

export function AccuracyPage() {
  const copy = useSiteCopy();
  const t = copy.accuracy;
  return (
    <>
      <PageHead {...t} shape="circle" still="above" />
      <section className="compare">
        <div><h2>{t.compare.heading}</h2><p>{t.compare.text}</p></div>
        <div className="tablewrap" tabIndex={0} role="group" aria-label={t.compare.heading}>
          <table>
            <thead><tr>{t.compare.head.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
            <tbody>{t.compare.rows.map(([city, ...rest]) => <tr key={city}><th scope="row">{city}</th>{rest.map((v, i) => <td key={i}>{v}</td>)}</tr>)}</tbody>
          </table>
          <p>{t.compare.note}</p>
        </div>
      </section>
      <section className="ledger">
        <h2>{t.trust.heading}</h2>
        <dl>{t.trust.items.map((item) => <div key={item.title}><dt>{item.title}</dt><dd>{item.text}</dd></div>)}</dl>
      </section>
      <section className="ledger ledger-shade">
        <h2>{t.missing.heading}</h2>
        <dl>{t.missing.items.map((item) => <div key={item.title}><dt>{item.title}</dt><dd>{item.text}</dd></div>)}</dl>
      </section>
      <PageEnd {...t.end} />
    </>
  );
}

/** Pages that are only headed text. */
export function TextPage({ page }: { page: 'about' | 'privacy' }) {
  const t = useSiteCopy()[page];
  return (
    <>
      <PageHead {...t} shape={page === 'about' ? 'arch' : 'circle'} still={page === 'about' ? 'street' : 'tank'} />
      <section className="ledger">
        <dl>{t.sections.map((s) => <div key={s.title}><dt><h2>{s.title}</h2></dt><dd><Rich text={s.text} /></dd></div>)}</dl>
      </section>
    </>
  );
}
