import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { useLanguage } from '../../i18n/useLanguage';
import { Link, useRouter } from '../../router/Router';
import { withFigures } from '../content/figureText';
import { useSiteCopy } from '../content/useSiteCopy';
import { Opening } from '../drawings/Opening';
import { RoofPlan } from '../drawings/RoofPlan';
import { SitePlan } from '../drawings/SitePlan';
import { SunTrack } from '../drawings/SunTrack';
import { MissingPage } from '../pages/MissingPage';
import { Rich } from '../Rich';
import { usePageTitle } from '../usePageTitle';
import { ARTICLES, DOC_GROUPS, type Article } from './articles';
import type { Block } from './parse';
import { searchArticles } from './search';

function Search() {
  const t = useSiteCopy().docs;
  const language = useLanguage((s) => s.language);
  const { currentPath } = useRouter();
  const [query, setQuery] = useState('');
  const results = useMemo(() => searchArticles(query, language), [query, language]);
  useEffect(() => setQuery(''), [currentPath]);
  return (
    <search className="docsearch">
      <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.search} aria-label={t.searchLabel} />
      <div role="status">{query.trim() && !results.length && <p>{t.none.replace('{query}', query.trim())}</p>}</div>
      {results.length > 0 && (
        <ul aria-label={t.results}>
          {results.slice(0, 7).map((a) => (
            <li key={a.slug}><Link to={`/docs/${a.slug}`}><b>{a[language].title}</b><span>{withFigures(a[language].summary)}</span></Link></li>
          ))}
        </ul>
      )}
    </search>
  );
}

function Menu({ current }: { current: string | null }) {
  const t = useSiteCopy().docs;
  const language = useLanguage((s) => s.language);
  return DOC_GROUPS.map((group, i) => (
    <Fragment key={i}>
      <h2>{t.groups[i]}</h2>
      <ul>
        {group.slugs.map((slug) => (
          <li key={slug}><Link to={`/docs/${slug}`} aria-current={slug === current ? 'page' : undefined}>{ARTICLES.find((a) => a.slug === slug)![language].title}</Link></li>
        ))}
      </ul>
    </Fragment>
  ));
}

function Drawing({ name }: { name: string }) {
  const t = useSiteCopy();
  if (name === 'siteplan') {
    return (
      <div className="docfigure">
        <SitePlan label={t.home.shade.planLabel} />
        <SunTrack />
      </div>
    );
  }
  const panels = name === 'panelplan';
  return <div className="docfigure docfigure-roof"><RoofPlan show="year" panels={panels} label={withFigures(panels ? t.how.panelLabel : t.home.spots.label)} /></div>;
}

function BlockView({ block }: { block: Block }) {
  switch (block.type) {
    case 'heading': return <h2 id={block.id}><a href={`#${block.id}`}>{block.text}</a></h2>;
    case 'text': return <p><Rich text={block.text} /></p>;
    case 'note': return <aside><p><Rich text={block.text} /></p></aside>;
    case 'code': return <pre tabIndex={0}><code>{block.text}</code></pre>;
    case 'drawing': return <Drawing name={block.text} />;
    case 'list': return <ul>{block.items.map((item, i) => <li key={i}><Rich text={item} /></li>)}</ul>;
    case 'steps': return <ol>{block.items.map((item, i) => <li key={i}><Rich text={item} /></li>)}</ol>;
    case 'table':
      return (
        <div className="tablewrap" tabIndex={0} role="group" aria-label={block.head.join(', ')}>
          <table>
            <thead><tr>{block.head.map((h, i) => <th key={i} scope="col">{h}</th>)}</tr></thead>
            <tbody>{block.rows.map((row, r) => <tr key={r}>{row.map((cell, c) => (c ? <td key={c}><Rich text={cell} /></td> : <th key={c} scope="row"><Rich text={cell} /></th>))}</tr>)}</tbody>
          </table>
        </div>
      );
  }
}

function ArticleView({ article }: { article: Article }) {
  const t = useSiteCopy().docs;
  const language = useLanguage((s) => s.language);
  const { title, summary, blocks } = article[language];
  usePageTitle(`${title} · RoofRay`, summary);
  const at = ARTICLES.indexOf(article);
  const headings = blocks.filter((b) => b.type === 'heading');
  return (
    <div className="docarticle">
      <article className="prose">
        <h1 tabIndex={-1}>{title}</h1>
        <p className="prose-lead"><Rich text={summary} /></p>
        {blocks.map((block, i) => <BlockView key={i} block={block} />)}
        <nav className="docturn" aria-label={`${t.previous} / ${t.next}`}>
          {ARTICLES[at - 1] && <Link to={`/docs/${ARTICLES[at - 1].slug}`} rel="prev"><span>{t.previous}</span>{ARTICLES[at - 1][language].title}</Link>}
          {ARTICLES[at + 1] && <Link to={`/docs/${ARTICLES[at + 1].slug}`} rel="next"><span>{t.next}</span>{ARTICLES[at + 1][language].title}</Link>}
        </nav>
      </article>
      {headings.length > 1 && (
        <nav className="doctoc" aria-label={t.onPage}>
          <h2>{t.onPage}</h2>
          <ul>{headings.map((h) => h.type === 'heading' && <li key={h.id}><a href={`#${h.id}`}>{h.text}</a></li>)}</ul>
        </nav>
      )}
    </div>
  );
}

function DocsHome() {
  const t = useSiteCopy().docs;
  const language = useLanguage((s) => s.language);
  usePageTitle(`${t.title} · RoofRay`, t.description);
  return (
    <div className="dochome">
      <header>
        <h1 tabIndex={-1}>{t.title}</h1>
        <p>{t.lead}</p>
        <Link className="button" to="/docs/first-plan">{t.start}</Link>
      </header>
      <Opening shape="triangle" depth={[-8, -5]} className="dochome-opening" still="above" />
      {DOC_GROUPS.map((group, i) => (
        <section key={i}>
          <h2>{t.groups[i]}</h2>
          <ul>
            {group.slugs.map((slug) => {
              const a = ARTICLES.find((x) => x.slug === slug)!;
              return <li key={slug}><Link to={`/docs/${slug}`}><b>{a[language].title}</b><span>{withFigures(a[language].summary)}</span></Link></li>;
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

export function DocsPage({ slug }: { slug: string | null }) {
  const t = useSiteCopy().docs;
  const menu = useRef<HTMLDetailsElement>(null);
  useEffect(() => { if (menu.current) menu.current.open = false; }, [slug]);
  const article = ARTICLES.find((a) => a.slug === slug);
  if (slug && !article) return <MissingPage />;
  return (
    <div className="docs">
      <div className="docside">
        <Search />
        <nav className="docmenu" aria-label={t.menu}><Menu current={slug} /></nav>
        <details className="docmenu-small" ref={menu}><summary>{t.menu}</summary><nav className="docmenu" aria-label={t.menu}><Menu current={slug} /></nav></details>
      </div>
      {article ? <ArticleView key={article.slug} article={article} /> : <DocsHome />}
    </div>
  );
}
