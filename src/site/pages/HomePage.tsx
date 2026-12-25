import { useEffect, useMemo, useRef, useState } from 'react';
import { useLanguage } from '../../i18n/useLanguage';
import { clockLabel } from '../content/clockLabel';
import { Link } from '../../router/Router';
import { withFigures } from '../content/figureText';
import { useSiteCopy } from '../content/useSiteCopy';
import { ModelView } from '../drawings/ModelView';
import { RoofPlan } from '../drawings/RoofPlan';
import { SitePlan } from '../drawings/SitePlan';
import { Skyline } from '../drawings/Skyline';
import { Still } from '../drawings/Still';
import { SunRanking } from '../drawings/SunRanking';
import { SunTrack } from '../drawings/SunTrack';
import { YearArches } from '../drawings/YearArches';
import { Rich } from '../Rich';
import { showNoon, useSunClock, type Season } from '../sunClock';
import { useDayPlayer } from '../useDayPlayer';
import { usePageTitle } from '../usePageTitle';

/** Runs once, when the section first comes well into view. */
function useOnArrival(arrive: () => void) {
  const section = useRef<HTMLElement>(null);
  useEffect(() => {
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      seen.disconnect();
      arrive();
    }, { rootMargin: '0px 0px -45% 0px' });
    seen.observe(section.current!);
    return () => seen.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return section;
}

function ShadeNow() {
  const { sun, home } = useSiteCopy();
  const language = useLanguage((s) => s.language);
  const moment = useSunClock((s) => s.moment);
  return (
    <p className="shade-now">
      <span>{sun[moment.season]}, {clockLabel(moment.minutes, language)}</span>
      <b>{sun.lit.replace('{percent}', String(moment.litPercent))}</b>
      <span>{withFigures(home.shade.roofCaption)}</span>
    </p>
  );
}

function NoonButtons() {
  const t = useSiteCopy().home.shade;
  const moment = useSunClock((s) => s.moment);
  return (
    <div className="noons">
      {(['december', 'june'] as Season[]).map((s) => (
        <button key={s} type="button" aria-pressed={moment.season === s && moment.minutes === 720} onClick={() => showNoon(s)}>{t[s]}</button>
      ))}
    </div>
  );
}

export function HomePage() {
  const t = useSiteCopy().home;
  const [panels, setPanels] = useState(false);
  const day = useDayPlayer();
  // The heading speaks of noon in December, so the plans show that moment
  const shade = useOnArrival(() => showNoon('december'));
  const spots = useOnArrival(() => setPanels(true));
  const notes = useMemo(() => [{ id: 'bldg-3', text: withFigures(t.notes.roof) }, { id: 'bldg-2', text: t.notes.tower }], [t]);
  usePageTitle(t.title, t.description);
  return (
    <>
      <section className="hero" ref={day}>
        <div className="hero-scene"><ModelView view="home" aside notes={notes} /></div>
        <div className="hero-text">
          <h1 tabIndex={-1}>{t.heading}</h1>
          <p>{t.lead}</p>
          <p className="actions">
            <Link className="button" to="/app">{t.open}</Link>
            <Link className="textlink" to="/app?guide=true">{t.tour}</Link>
          </p>
        </div>
        <div className="hero-day">
          <SunTrack plays />
          <p>{t.sample}</p>
        </div>
      </section>

      <section className="shade" ref={shade}>
        <div className="shade-text">
          <h2>{withFigures(t.shade.heading)}</h2>
          <p>{withFigures(t.shade.text)}</p>
          <NoonButtons />
        </div>
        <figure className="shade-plan"><SitePlan label={t.shade.planLabel} /><figcaption>{t.shade.planCaption}</figcaption></figure>
        <div className="shade-roof"><ShadeNow /><RoofPlan show="now" label={t.shade.roofLabel} /></div>
      </section>

      <section className="spots" ref={spots}>
        <RoofPlan show="year" panels={panels} label={t.spots.label} />
        <div className="spots-text">
          <h2>{withFigures(t.spots.heading)}</h2>
          <p>{t.spots.text}</p>
          <div className="scale"><span>{t.spots.low}</span><i /><span>{t.spots.high}</span></div>
          <button className="button button-stone" type="button" aria-pressed={panels} onClick={() => setPanels(!panels)}>{panels ? t.spots.hide : t.spots.show}</button>
          <figure><SunRanking panels={panels} label={t.spots.rankLabel} /><figcaption>{t.spots.rank}</figcaption></figure>
        </div>
      </section>

      <section className="answer">
        <h2 className="answer-statement"><Rich text={t.answer.statement} /></h2>
        <YearArches />
        <p className="answer-terms"><Rich text={t.answer.terms} /></p>
      </section>

      <section className="doors">
        <h2>{t.doors.heading}</h2>
        <Link to="/how-it-works" className="door door-owner">
          <Still name="tank" />
          <span><b>{t.doors.owner.title}</b>{t.doors.owner.text}<em>{t.doors.owner.link}</em></span>
        </Link>
        <Link to="/installers" className="door door-installer">
          <Still name="panels" />
          <span><b>{t.doors.installer.title}</b>{t.doors.installer.text}<em>{t.doors.installer.link}</em></span>
        </Link>
      </section>

      <section className="limits">
        <h2>{t.limits.heading}</h2>
        <dl>{t.limits.items.map((item) => <div key={item.title}><dt>{item.title}</dt><dd>{item.text}</dd></div>)}</dl>
        <Link className="textlink" to="/accuracy">{t.limits.link}</Link>
      </section>

      <section className="close">
        <h2>{t.close.heading}</h2>
        <p>{t.close.text}</p>
        <Link className="button" to="/app">{t.open}</Link>
        <Skyline />
      </section>
    </>
  );
}
