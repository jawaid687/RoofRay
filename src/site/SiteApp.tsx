import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { RoofRayLogo } from '../components/ui/RoofRayLogo';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { useLanguage } from '../i18n/useLanguage';
import { Link, useRouter } from '../router/Router';
import { matchRoute, type RouteMatch } from '../router/routes';
import { useSiteCopy } from './content/useSiteCopy';
import { DocsPage } from './docs/DocsPage';
import { HomePage } from './pages/HomePage';
import { AccuracyPage, HowPage, InstallersPage, TextPage } from './pages/InnerPages';
import { MissingPage } from './pages/MissingPage';
import './site.css';

function Page({ route }: { route: RouteMatch }) {
  if (route.kind === 'docs') return <DocsPage slug={route.slug} />;
  if (route.kind !== 'page') return <MissingPage />;
  switch (route.path) {
    case '/': return <HomePage />;
    case '/how-it-works': return <HowPage />;
    case '/installers': return <InstallersPage />;
    case '/accuracy': return <AccuracyPage />;
    case '/about': return <TextPage page="about" />;
    case '/privacy': return <TextPage page="privacy" />;
  }
}

function Header({ path }: { path: string }) {
  const t = useSiteCopy().nav;
  const { language, toggleLanguage } = useLanguage();
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      toggle.current?.focus();
    };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [open]);
  const links: [string, string][] = [['/how-it-works', t.how], ['/installers', t.installers], ['/accuracy', t.accuracy], ['/docs', t.docs]];
  return (
    <header className="sitehead">
      <Link to="/" className="sitehead-logo" aria-label={t.home}><RoofRayLogo size={34} /></Link>
      <ThemeToggle className="sitehead-theme" />
      <button ref={toggle} type="button" className="sitehead-menu" aria-expanded={open} aria-controls="site-nav" onClick={() => setOpen(!open)}>{open ? t.close : t.menu}</button>
      <nav id="site-nav" className={open ? 'is-open' : ''} aria-label={t.label}>
        {links.map(([to, label]) => (
          <Link key={to} to={to} aria-current={path === to ? 'page' : path.startsWith(`${to}/`) ? 'true' : undefined}>{label}</Link>
        ))}
        <button type="button" className="sitehead-language" lang={language === 'en' ? 'bn' : 'en'} aria-label={t.languageLabel} onClick={toggleLanguage}>{t.language}</button>
        <Link to="/app" className="sitehead-open">{t.open}</Link>
      </nav>
    </header>
  );
}

function Footer() {
  const { nav, footer } = useSiteCopy();
  return (
    <footer className="sitefoot">
      <RoofRayLogo size={40} />
      <p>{footer.line}</p>
      <nav aria-label={footer.pages}>
        <Link to="/app">{nav.open}</Link>
        <Link to="/how-it-works">{nav.how}</Link>
        <Link to="/installers">{nav.installers}</Link>
        <Link to="/accuracy">{nav.accuracy}</Link>
        <Link to="/docs">{nav.docs}</Link>
        <Link to="/about">{nav.about}</Link>
        <Link to="/privacy">{nav.privacy}</Link>
        <a href="https://github.com/jawaid687/RoofRay">{footer.source}</a>
      </nav>
      <small>{footer.licence}</small>
    </footer>
  );
}

/** Every page except the planner. */
export default function SiteApp() {
  const { currentPath } = useRouter();
  const t = useSiteCopy().nav;
  const language = useLanguage((s) => s.language);
  const first = useRef(true);
  const path = currentPath.replace(/\/+$/, '') || '/';

  // The page's ground is the site's own, not the planner's, wherever the browser shows it.
  useLayoutEffect(() => {
    document.body.classList.add('site-mode');
    return () => document.body.classList.remove('site-mode');
  }, []);

  // After moving to another page, keyboard and screen reader users start at its heading.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      const y = window.history.state?.y;
      if (y !== undefined) window.scrollTo(0, y);
      else if (window.location.hash) document.getElementById(decodeURIComponent(window.location.hash.slice(1)))?.scrollIntoView();
    } else document.querySelector<HTMLElement>('main h1')?.focus({ preventScroll: true });
  }, [path]);

  return (
    <div className={`site site-${language}`}>
      <a className="skip" href="#content">{t.skip}</a>
      <Header path={path} />
      <main id="content" key={path.startsWith('/docs') ? '/docs' : path}><Page route={matchRoute(currentPath)} /></main>
      <Footer />
    </div>
  );
}
