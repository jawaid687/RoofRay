/** Public pages: addresses, figures that match the engine, English and Bangla parity, honest claims. */
import { readFileSync, readdirSync } from 'node:fs';
import { matchRoute, SITE_PATHS } from '../src/router/routes';
import { computeSiteFigures } from '../scripts/siteFigures';
import { siteCopy } from '../src/site/content/copy';
import { ARTICLES, DOC_GROUPS } from '../src/site/docs/articles';
import { COLONY_BUILDINGS, COLONY_HOUSES } from '../src/data/colony';
import { noteShift, openingFaces, openingOutline, shadowOnRoof, shadowOutline } from '../src/site/geometry';
import { searchArticles } from '../src/site/docs/search';
import { nextMinute, useSunClock } from '../src/site/sunClock';
import { RANKED } from '../src/site/drawings/SunRanking';

/** Every path in a value, with array lengths, so two languages can be compared by shape. */
function shape(value: unknown, path = ''): string[] {
  if (Array.isArray(value)) return [`${path}[${value.length}]`, ...value.flatMap((v, i) => shape(v, `${path}.${i}`))];
  if (value && typeof value === 'object') return Object.entries(value).flatMap(([k, v]) => shape(v, `${path}.${k}`));
  return [path];
}
function strings(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  return value && typeof value === 'object' ? Object.values(value).flatMap(strings) : [];
}

export async function runSiteTests() {
  let passed = 0;
  let failed = 0;
  const assert = (ok: boolean, name: string, detail = '') => {
    if (ok) passed++;
    else failed++;
    console.log(`${ok ? '✅' : '❌'} ${name}${ok || !detail ? '' : `: ${detail}`}`);
  };

  // Addresses
  assert(matchRoute('/app').kind === 'app' && matchRoute('/app/').kind === 'app', 'Site: /app opens the planner');
  assert(matchRoute('/').kind === 'page' && matchRoute('/apple').kind === 'missing', 'Site: only real addresses match');
  assert(SITE_PATHS.every((p) => matchRoute(p).kind === 'page' && matchRoute(p + '/').kind !== 'missing'), 'Site: every page matches, with or without a closing slash');
  const doc = matchRoute('/docs/shade');
  assert(doc.kind === 'docs' && doc.slug === 'shade' && matchRoute('/docs').kind === 'docs', 'Site: documentation addresses carry the article');

  // Figures
  const saved = JSON.parse(readFileSync('src/site/figures.json', 'utf8'));
  assert(JSON.stringify(await computeSiteFigures()) === JSON.stringify(saved), 'Site: the figures shown are the ones the app works out now', 'run npx tsx scripts/siteFigures.ts');
  assert(saved.layout.length === saved.panels && saved.cellShare.length === saved.cells, 'Site: the drawn roof has the stated panels and cells');

  // Shadow plan
  const box = { x: 0, z: 0, width: 10, length: 10, height: 10 };
  const s = shadowOutline(box, [0, Math.SQRT1_2, Math.SQRT1_2]);
  assert(Math.min(...s.map((p) => p[1])) < -14.9 && Math.max(...s.map((p) => p[1])) === 5, 'Site: with the sun 45° high in the south, a 10 m box throws a 10 m shadow north');
  assert(shadowOutline(box, [1, 0, 0]).length === 0, 'Site: no shadow is drawn once the sun is down');
  const low = shadowOnRoof({ ...box, height: 10 }, 4, [0, Math.SQRT1_2, Math.SQRT1_2]);
  const ground = shadowOutline({ ...box, height: 6 }, [0, Math.SQRT1_2, Math.SQRT1_2]);
  assert(JSON.stringify(low) === JSON.stringify(ground), 'Site: on a roof, only the part of a neighbour above that roof throws shade');
  assert(shadowOnRoof({ ...box, height: 4 }, 4, [0, Math.SQRT1_2, Math.SQRT1_2]).length === 0, 'Site: a neighbour no taller than the roof does not shade it');
  const faces = openingFaces(openingOutline('circle'), [-9, -5], [-0.6, 0.6, 0.5]);
  assert(faces.every((f, i) => i === 0 || f.quad[0] !== faces[i - 1].quad[1] || Math.abs(f.light - faces[i - 1].light) < 0.03), 'Site: the light runs smoothly round a circular opening');

  // The front page's day plays from the start, for everyone, and can be stopped
  assert(useSunClock.getState().playing, 'Site: the day is playing when someone arrives');
  let at = { minutes: 480, season: 'december' as 'december' | 'june' };
  const seasons = [at.season];
  for (let i = 0; i < 60 * 70; i++) {
    at = nextMinute(at.minutes, at.season, 1000 / 60);
    if (at.season !== seasons.at(-1)) seasons.push(at.season);
  }
  assert(seasons.join() === 'december,june,december,june' || seasons.join() === 'december,june,december', 'Site: it runs through December, then June, and starts again', seasons.join());
  assert(at.minutes > 300 && at.minutes < 1140, 'Site: the sun stays between sunrise and sunset');
  const [home, track, player] = ['pages/HomePage.tsx', 'drawings/SunTrack.tsx', 'useDayPlayer.ts'].map((f) => readFileSync(`src/site/${f}`, 'utf8'));
  assert(!player.includes('prefersStill') && /setPlaying\(!playing\)/.test(track), 'Site: the day plays whatever the motion setting, and has a pause button');
  assert(!/shape="(circle|triangle|arch)"/.test(home), 'Site: nothing on the front page is cut to a circle, triangle or arch');
  assert(RANKED.length === saved.cellShare.filter((v: number) => v >= 0).length && RANKED.every((c, i) => i === 0 || c.share >= RANKED[i - 1].share), 'Site: the ranking shows every open spot once, from least to most sun');

  // The front page on narrow windows, on phones and without 3D
  assert(noteShift(100, 240, 1024) === 0 && 850 + noteShift(850, 240, 1024) + 240 <= 1024, 'Site: a note pinned near the right edge moves in until all of it shows');
  const css = readFileSync('src/site/site.css', 'utf8');
  const phone = css.split('@media (max-width: 480px) {')[1]?.split('\n}')[0] ?? '';
  assert(/\.suntrack-plays \.suntrack-now[^}]*white-space: nowrap/.test(css) && /\.suntrack-plays \.suntrack-season[^}]*grid-column: 1 \/ -1/.test(phone), 'Site: on phones the time stays on one line, so the page does not jump as the day plays');
  assert(/\.close::before[^}]*top: 4rem/.test(phone), 'Site: on phones the closing sun always stands above its heading');
  assert(/\.hero-scene \.model-plan \{[^}]*height: 100%/.test(css), 'Site: without 3D the whole plan fits in the first screen');
  assert(!/\.model-plan svg/.test(css), 'Site: plan styles leave the small drawings inside it alone, which cut shadows at each roof');

  // What the text says about the buildings, against the planner's own list
  const said = [...strings(siteCopy), ...['learn', 'tasks', 'reference'].map((f) => readFileSync(`src/site/docs/text/${f}.ts`, 'utf8'))].join('\n');
  assert(COLONY_BUILDINGS.length === 30 && COLONY_HOUSES.length === 22, 'Site: there are still 30 buildings, 22 of them houses', 'update the numbers in src/site/content/copy.ts and docs/text');
  assert(!/(one of|on|the) eight sample buildings|seven other buildings|আটটি নমুনা ভবনে|আটটি নমুনা ভবনের একটি|সাতটি ভবন/.test(said), 'Site: no text says there are only eight buildings to choose');
  const treesShade = COLONY_BUILDINGS.some((b) => b.trees?.length);
  assert(!treesShade || !/[Tt]rees[^.|]*do not (reduce|change)|গাছ[^।|]*(ধরা হয় না|প্রভাব নেই)/.test(said), 'Site: no text says trees are left out, now that they shade');

  // First visit is in Bangla, and the public pages have their own light/dark switch
  const readSource = (file: string) => readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const store = readSource('src/i18n/useLanguage.ts');
  assert(/savedLang === 'bn' \|\| savedLang === 'en' \? savedLang : 'bn'/.test(store) && /<html lang="bn">/.test(readSource('index.html')), 'Site: a first visit is in Bangla, and a saved choice still wins');
  assert(readSource('src/site/SiteApp.tsx').includes('<ThemeToggle'), 'Site: the header has a light/dark switch');
  const siteCss = readSource('src/site/site.css');
  assert(/--concrete: #ffffff;/.test(siteCss) && /:root:not\(\.dark\) \.site :is\(\.shade, \.answer[^{]*\{[^}]*background: var\(--concrete\)/.test(siteCss), 'Site: in light mode every band under the first screen is white');
  assert(/\.site :is\(\.close, \.sitefoot\) \{[^}]*--shade: #21322c/.test(siteCss) && /:root\.dark \.site \{/.test(siteCss), 'Site: dark mode leaves the closing section as it was');
  assert(/:root\.dark \.site \.prose pre \{[^}]*background: var\(--concrete-lit\); color: var\(--ink\)/.test(siteCss), 'Site: code boxes stay readable in dark mode');
  const lightBands = /:root:not\(\.dark\) \.site :is\(([^{]*)\) \{[^}]*background: var\(--concrete\)/.exec(siteCss)?.[1] ?? '';
  assert(['.handover', '.ledger-shade', '.steps > li:nth-child(2)', '.steps > .steps-answer'].every((band) => lightBands.includes(band)), 'Site: the inner pages have no dark bands in light mode');
  assert(/:root\.dark \.site :is\(\.docfigure, \.model-plan, \.shade-plan, \.steps\) \.siteplan \{ background:/.test(siteCss), 'Site: the plan drawings are not a light slab in dark mode');
  // The theme is set before the first paint, by the same rule as the store
  const boot = /<script data-boot="theme">([\s\S]*?)<\/script>/.exec(readSource('index.html'))?.[1] ?? '';
  const booted = (saved: string | null, search: string, blocked = false) => {
    let dark = false; let bar = '#ffffff';
    const doc = { documentElement: { classList: { add: () => { dark = true; } } }, querySelector: () => ({ setAttribute: (_: string, v: string) => { bar = v; } }) };
    const storage = { getItem: () => { if (blocked) throw new Error('blocked'); return saved; } };
    new Function('document', 'localStorage', 'location', boot)(doc, storage, { search });
    return dark + ' ' + bar;
  };
  assert(boot !== '' && booted('{"theme":"dark"}', '') === 'true #121513' && booted(null, '') === 'false #ffffff' && booted('{"theme":"dark"}', '?theme=light') === 'false #ffffff' && booted(null, '?theme=dark') === 'true #121513' && booted('not json', '') === 'false #ffffff' && booted(null, '?theme=dark', true) === 'true #121513', 'Site: the saved theme is applied before the first paint');
  assert(/<meta name="theme-color" content="#ffffff"/.test(readSource('index.html')) && readSource('src/store/startTheme.ts').includes('theme-color'), 'Site: the browser bar follows the theme');
  assert(/:root:not\(\.dark\) \.site \.prose aside \{ background: var\(--concrete-lit\)/.test(siteCss), 'Site: docs side notes are light in light mode');
  // Dark mode: the bands sit on the system page colour, parted by the seam line, not on greens of their own
  const darkBands = /:root\.dark \.site :is\(([^{]*)\) \{ background: var\(--concrete\); \}/.exec(siteCss)?.[1] ?? '';
  assert(['.shade', '.answer', '.handover', '.ledger-shade', '.steps > li:nth-child(2)', '.steps > .steps-answer', '.pageend'].every((band) => darkBands.includes(band)), 'Site: in dark mode the bands use the page colour');
  assert(readSource('src/site/drawings/YearArches.tsx').includes('className="arch-empty"') && /:root\.dark \.site \.arch-empty \{ fill: var\(--concrete-lit\); \}/.test(siteCss), 'Site: unfilled parts of the yearly chart stay quiet in dark mode');
  assert(/:root:not\(\.dark\) \.site \.arch-empty \{ fill: var\(--concrete-lit\); \}/.test(siteCss) && /:root:not\(\.dark\) \.site \.arch-use \{ stroke: var\(--ink\); \}/.test(siteCss) && readSource('src/site/drawings/YearArches.tsx').includes('className="arch-use"'), 'Site: in light mode the chart has pale unfilled parts and a line that still shows');
  assert(/:is\(\.shade-now b, \.answer-statement strong\) \{[^}]*text-decoration-color: var\(--sun\)/.test(siteCss) && !/:is\(\.shade-now b, \.answer-statement strong\) \{[^}]*gradient/.test(siteCss), 'Site: figures are underlined, not painted over');
  assert(/:root:not\(\.dark\) \.site \.shade-plan svg \{ background: var\(--concrete-lit\); \}/.test(siteCss), 'Site: the December map is not a dark slab in light mode');
  assert(/:root:not\(\.dark\) \.site :is\(\.spots, \.doors\) \{ background: #f7fbf9; \}/.test(siteCss), 'Site: alternate light sections carry the palette surface');
  assert(/:root\.dark \.site \{[^}]*--primary: #fbc044;[^}]*--on-primary: #19201d;/.test(siteCss), 'Site: the main button is yellow in dark mode');
  assert(![siteCopy.en.arches.caption, siteCopy.bn.arches.caption].some((c) => /white|সাদা/i.test(c)), 'Site: the chart caption names no line colour, which differs by theme');

  // Both languages
  assert(shape(siteCopy.en).join() === shape(siteCopy.bn).join(), 'Site: English and Bangla pages have the same parts');
  for (const a of ARTICLES) {
    assert(a.en.blocks.map((b) => b.type).join() === a.bn.blocks.map((b) => b.type).join(), `Docs: ${a.slug} has the same parts in both languages`);
    assert(shape(a.en).join() === shape(a.bn).join(), `Docs: ${a.slug} has the same rows and lists in both languages`);
  }
  const untranslated = [...strings(siteCopy.bn), ...ARTICLES.flatMap((a) => [a.bn.title, a.bn.summary])].map((t) => t.replace(/\{\w+\}/g, '')).filter((t) => /[A-Za-z]{4}/.test(t) && !/[\u0980-\u09ff]/.test(t) && !/^(\/|https?:|RoofRay|GitHub|English$|PVGIS$)/.test(t));
  assert(untranslated.length === 0, 'Site: no English sentence is left in the Bangla pages', untranslated.slice(0, 3).join(' | '));

  // Documentation
  const slugs = ARTICLES.map((a) => a.slug);
  assert(new Set(slugs).size === slugs.length && DOC_GROUPS.flatMap((g) => g.slugs).join() === slugs.join(), 'Docs: each article is in the menu once, in reading order');
  const text = JSON.stringify([siteCopy, ARTICLES]);
  const links = [...text.matchAll(/\]\((\/[^)#]*)/g)].map((m) => m[1]);
  const dead = links.filter((l) => { const r = matchRoute(l.split('?')[0]); return r.kind === 'missing' || (r.kind === 'docs' && r.slug !== null && !slugs.includes(r.slug)); });
  assert(links.length > 10 && dead.length === 0, 'Docs: every internal link has a page', dead.join(', '));
  assert(searchArticles('payback', 'en')[0]?.slug === 'money' && searchArticles('ছায়া', 'bn').length > 0 && searchArticles('zzzz', 'en').length === 0, 'Docs: search finds articles in both languages');

  // Claims
  assert(!/digital twin|ডিজিটাল টুইন|IEEE|82%|bank-grade|production-grade|real-time weather|net.metering ready/i.test(text), 'Site: no claim the app cannot back');
  assert(!/82% performance ratio|-0\.38%/.test(text) && /Faiman/.test(text) && /Martin–Ruiz/.test(text), 'Docs: the energy model is named as it is built');
  assert(/bypass/i.test(text) && /flat tariff|one flat rate/i.test(text) && /sample building/i.test(text), 'Docs: the main limits are stated');
  const sources = (readdirSync('src/site', { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f)).map((f) => readFileSync(`src/site/${f}`, 'utf8')).join('\n');
  assert(sources.includes('/app?guide=true') && !sources.includes('tour=true'), 'Site: the guided tour link opens the guide');

  console.log(`\nSite tests: ${passed} passed, ${failed} failed\n`);
  return { passed, failed };
}
