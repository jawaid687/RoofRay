import { useLanguage } from '../src/i18n/useLanguage';
import { ManualLayoutPanel } from '../src/components/panels/ManualLayoutPanel';
import { showRoofSunMap } from '../src/components/planner/RoofCheck';
import { SunKey, chooseRoofColours } from '../src/components/ui/HeatmapLegend';
import { usePlanChoices } from '../src/store/usePlanChoices';
import { usePanelYieldView } from '../src/three/panelYieldView';
import { readFileSync as readSrc } from 'node:fs';
import { createElement as h } from 'react';
import { renderToStaticMarkup as toHtml } from 'react-dom/server';
import { SunControlsBody } from '../src/components/layout/ViewportControls';
import { createElement, type FunctionComponent } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PiggyBank } from 'lucide-react';
import { ChartCard, Legend, Stat } from '../src/components/charts';
import { FinancialSummary } from '../src/components/panels/FinancialSummary';
import { RecommendationCard } from '../src/components/panels/RecommendationCard';
import { DetailViews } from '../src/components/analytics/DetailViews';
import { usePreferencesStore } from '../src/store/usePreferencesStore';
/** Graphical redesign: Bangla digits, tab flow, chart maths, tab naming and the jump to Economics. */
import { toBanglaDigits, createDigitSwapper } from '../src/utils/digits';
import { donutArcs, signedScale, nextTab, previousTab, TAB_FLOW } from '../src/utils/visualData';
import { translations } from '../src/i18n/translations';
import { useSolarStore } from '../src/store/useSolarStore';
import { usePlannerStore } from '../src/store/usePlannerStore';
import { useTabStore } from '../src/store/useTabStore';
import { generateSolarRecommendation } from '../src/calculations/recommendation';
import { __setAnalysisWorkerForTests } from '../src/store/useSolarStore';

export async function runVisualUiTests() {
  // These checks read the English screen text; the app itself starts in Bangla.
  const startedIn = { language: useLanguage.getInitialState().language, t: useLanguage.getInitialState().t };
  Object.assign(useLanguage.getInitialState(), { language: 'en', t: translations.en });
  useLanguage.getState().setLanguage('en');
  let passed = 0;
  let failed = 0;
  const assert = (ok: boolean, name: string) => {
    if (ok) passed++;
    else failed++;
    console.log(`  ${ok ? '✅ PASS' : '❌ FAIL'}: ${name}`);
  };

  assert(toBanglaDigits('22 panels, 9.9 kW, ৳1,23,456') === '২২ panels, ৯.৯ kW, ৳১,২৩,৪৫৬', 'Digits become Bangla');
  assert(toBanglaDigits('CO2 and H2O, 40 t') === 'CO2 and H2O, ৪০ t', 'Digits inside names such as CO2 are kept');
  const swapper = createDigitSwapper<object>();
  const node = { value: '6.7 years' };
  const write = (v: string) => (node.value = v);
  swapper.toBangla(node, node.value, write);
  swapper.toBangla(node, node.value, write);
  assert(node.value === '৬.৭ years', 'Screen text is rewritten in Bangla digits once');
  swapper.restore(node, node.value, write);
  assert(node.value === '6.7 years', 'English digits come back');
  swapper.toBangla(node, node.value, write);
  node.value = '8 years';
  swapper.restore(node, node.value, write);
  assert(node.value === '8 years', 'Text rewritten by the app is never overwritten with a stale original');

  // What a reader sees without hovering: the markup with attributes and tags removed.
  const visible = (html: string) => html.replace(/<[^>]*>/g, ' ');
  const stat = renderToStaticMarkup(createElement(Stat, { icon: PiggyBank, title: 'Yearly savings', value: '৳100', note: 'Off your bill' }));
  assert(['Yearly savings', '৳100', 'Off your bill'].every((t) => visible(stat).includes(t)) && !stat.includes('<button'), 'A figure card shows title, value and description, with no info button');
  const chart = renderToStaticMarkup(createElement(ChartCard, { icon: PiggyBank, title: 'Your roof', note: 'Sun on each part', children: null }));
  assert(visible(chart).includes('Your roof') && visible(chart).includes('Sun on each part') && !chart.includes('<button'), 'A chart card shows title and description, with no info button');
  const legend = renderToStaticMarkup(createElement(Legend, { items: [{ color: '#fff', label: 'Excellent sun' }] }));
  assert(visible(legend).includes('Excellent sun'), 'Colour keys are labelled');

  const arcs = donutArcs([3, 1]);
  assert(arcs.length === 2 && arcs[0].length === 75 && arcs[1].start === 75, 'Donut arcs share 100 units');
  assert(donutArcs([0, 0]).every((a) => a.length === 0), 'An empty donut does not divide by zero');

  const scale = signedScale([-100, 0, 300]);
  assert(scale.zero === 25 && scale.bar(-100).bottom === 0 && scale.bar(-100).height === 25 && scale.bar(300).height === 75, 'Signed bars grow from a shared zero line');
  assert(signedScale([0, 0]).bar(0).height === 0, 'All-zero bars are flat');

  assert(TAB_FLOW.join() === 'planner,analytics,rationale,advisor', 'Tabs flow Planner, Economics, Why Plan, chat');
  assert(nextTab('planner') === 'analytics' && nextTab('advisor') === null && previousTab('analytics') === 'planner' && nextTab('manual') === null, 'Next and previous follow the flow');

  for (const lang of ['en', 'bn'] as const) {
    const name = translations[lang].app.aiAdvisorTab;
    assert(!/advisor|উপদেষ্টা/i.test(name) && name.length > 0, `${lang}: the chat tab has its new name`);
    assert(Object.keys(translations[lang].visual).length === Object.keys(translations.en.visual).length, `${lang}: every chart hint exists`);
  }

  __setAnalysisWorkerForTests(null);
  usePlannerStore.getState().reset();
  useTabStore.getState().setTab('planner');
  useSolarStore.getState().selectBuilding(useSolarStore.getState().buildings[0].id);
  await useSolarStore.getState().runAnalysisForSelectedBuilding();
  await usePlannerStore.getState().generate();
  assert(useSolarStore.getState().placedPanels.length > 0, 'A layout was generated');
  assert(useTabStore.getState().tab === 'analytics', 'Generating a layout opens Economics');

  // Economics, rendered from the generated layout. Server rendering reads a store's initial state,
  // so point that at the live state while rendering.
  const economics = (mode: 'simple' | 'advanced', view: FunctionComponent = FinancialSummary) => {
    usePreferencesStore.getState().setUiMode(mode);
    const stores = [useSolarStore, usePreferencesStore] as { getState: () => object; getInitialState: () => object }[];
    const saved = stores.map((store) => ({ ...store.getInitialState() }));
    stores.forEach((store) => Object.assign(store.getInitialState(), store.getState()));
    const html = renderToStaticMarkup(createElement(view));
    stores.forEach((store, i) => Object.assign(store.getInitialState(), saved[i]));
    return html;
  };
  const previousMode = usePreferencesStore.getState().uiMode;
  const cards = (html: string) => (html.match(/data-card=/g) ?? []).length;
  const simple = economics('simple');
  const advanced = economics('advanced');
  const why = economics('simple', RecommendationCard);
  const sections = (['monthly', 'panels', 'roof', 'cashFlow', 'assumptions'] as const).map((id) => ({
    id,
    html: economics('advanced', () => createElement(DetailViews, { initialOpen: id, part: id === 'assumptions' ? 'assumptions' : 'rest' })),
  }));
  const rest = economics('advanced', () => createElement(DetailViews, { part: 'rest' }));
  usePreferencesStore.getState().setUiMode(previousMode);
  const at = (text: string) => advanced.indexOf(text);
  assert(at('Assumptions and sources') > at('Money over 20 years') && at('Assumptions and sources') < at('Solar share'), 'Assumptions and sources sit right after the money over 20 years');
  assert(!rest.includes('Assumptions and sources') && simple.split('Assumptions and sources').length === 2, 'They appear once, in Simple too');
  for (const { id, html } of sections) {
    assert(html.includes('data-testid="detail-views"') && !html.includes('<table') && html.includes(`data-graphic="${id}"`), `Details "${id}" opens to graphics, not a table`);
  }
  assert(/aria-pressed="false"/.test(sections[1].html), 'A panel can still be picked from its energy column');
  assert(!/data-testid="info"/.test(why), 'Why Plan has no info buttons');
  const solar = useSolarStore.getState();
  const plan = generateSolarRecommendation(solar.getSelectedBuilding()!, solar.analysisResults[solar.selectedBuildingId!], solar.energyProfile, solar.financialResult, solar.environmentalResult, solar.getCurrentPanelType(), solar.optimizationMode, solar.maxPossiblePanels, solar.placedPanels, 'en');
  const briefs = [...plan.brief.keyPoints, ...plan.brief.exclusions, ...plan.brief.technicalHighlights];
  assert(plan.brief.keyPoints.length === plan.keyPoints.length && plan.brief.exclusions.length === plan.exclusions.length && plan.brief.technicalHighlights.length === plan.technicalHighlights.length, 'Every reason has a short version');
  assert(briefs.every((r) => r.name.split(' ').length <= 3 && r.note.split(' ').length <= 6), 'Short versions stay short');
  assert(briefs.every((r) => visible(why).includes(r.name) && visible(why).includes(r.note.replace("'", '&#x27;'))), 'Each reason is described on screen');
  // A payback that was never calculated must not be described as slow or long.
  const moneyFor = (language: 'en' | 'bn') =>
    generateSolarRecommendation(solar.getSelectedBuilding()!, solar.analysisResults[solar.selectedBuildingId!], solar.energyProfile, { ...solar.financialResult, paybackYears: null }, solar.environmentalResult, solar.getCurrentPanelType(), solar.optimizationMode, solar.maxPossiblePanels, solar.placedPanels, language);
  assert(moneyFor('en').brief.keyPoints[2].note === 'Payback not available', 'No payback figure reads as not available');
  assert(!/slow|long-term/i.test(JSON.stringify(moneyFor('en'))), 'No payback figure is not called slow or long-term');
  assert(!/অনেক সময়|দীর্ঘমেয়াদে/.test(JSON.stringify(moneyFor('bn'))), 'The same holds in Bangla');
  // Twelve since 2027-01-01: the loan and power-cut backup figures joined the money cards (owner-approved features).
  assert(cards(simple) === 12, `Simple Economics shows the same twelve cards as Advanced (got ${cards(simple)})`);
  assert(cards(advanced) === 12, `Advanced Economics shows twelve cards (got ${cards(advanced)})`);
  assert(!/data-testid="info"/.test(simple + advanced), 'Economics has no info buttons');
  assert(['Yearly savings', 'Setup cost', 'Money over 20 years', 'Solar share', 'Pays back in'].every((t) => visible(simple).includes(t)), 'Simple cards are labelled, with the payback time on screen');
  assert(!simple.includes('<input') && !simple.includes('<details') && advanced.includes('<input'), 'Simple has no drop-down cards; Advanced edits prices');

  // The result says what to install: size, panel count and energy a year.
  const installed = useSolarStore.getState().energyProfile;
  assert(['System size', 'Panels', 'Energy a year', `${installed.installedCapacityKW} kW`, `${Math.round(installed.annualGenerationKWh).toLocaleString()} kWh`].every((t) => visible(simple).includes(t)), 'Simple Economics names the system size, panel count and yearly energy');
  assert(visible(simple).indexOf('System size') < visible(simple).indexOf('Yearly savings'), 'What to install comes before the money');

  // The sun player: the day and the year side by side, each with a play button and a timeline.
  const sunCardAt = (wide: boolean) => {
    const env = globalThis as { window?: unknown };
    const before = env.window;
    env.window = { matchMedia: () => ({ matches: wide }) };
    const stores = [useSolarStore, usePlanChoices] as { getState: () => object; getInitialState: () => object }[];
    const saved = stores.map((store) => ({ ...store.getInitialState() }));
    stores.forEach((store) => Object.assign(store.getInitialState(), store.getState()));
    const html = toHtml(h(SunControlsBody, {}));
    stores.forEach((store, i) => Object.assign(store.getInitialState(), saved[i]));
    env.window = before;
    return html;
  };
  const ranges = (html: string) => html.match(/type="range"[^>]*aria-label="[^"]+"/g) ?? [];
  const before = { ...useSolarStore.getState() };
  useSolarStore.setState({ isPlayingDay: false, isPlayingYear: false });
  const bar = sunCardAt(true);
  assert(ranges(bar).length === 2 && ['Time of day', 'Day of year', 'Play Day', 'Play Year'].every((name) => bar.includes(`aria-label="${name}"`)), 'The day and the year are both in view, each with its own named button and timeline');
  assert(bar === sunCardAt(false) && !bar.includes('id="sun-menu-card"') && !bar.includes('id="sun-key"'), 'The colour key and the settings wait behind their buttons at every width');
  useSolarStore.setState({ isPlayingYear: true });
  const yearBar = sunCardAt(true);
  assert(yearBar.includes('aria-label="Play Day"') && yearBar.includes('aria-label="Pause"') && !yearBar.includes('aria-label="Play Year"'), 'Only the button of the timeline that is moving says Pause');
  useSolarStore.setState({ isPlayingDay: before.isPlayingDay, isPlayingYear: before.isPlayingYear });
  assert(/isSelected && buildingChosen && \(\s*<RoofHeatmap/.test(readSrc('src/three/BuildingMesh.tsx', 'utf8')), 'No roof is coloured before a building is chosen');

  const card = toHtml(h(SunControlsBody, { onMinimize: () => {} }));
  assert(/data-testid="sun-key-button"[^>]*aria-expanded="false"[^>]*aria-label="Colour key"/.test(card) && /data-testid="sun-menu-button"[^>]*aria-expanded="false"[^>]*aria-label="View settings"/.test(card), 'An i button holds the colour key and a menu button the settings, both closed at first');
  assert(card.includes('data-testid="sun-minimize"'), 'The sun card can be minimised');
  assert(!/<(HeatmapLegend|LegendChip)/.test(readSrc('src/App.tsx', 'utf8')), 'No colour key floats over the 3D view');
  assert(!readSrc('src/three/Compass.tsx', 'utf8').includes('depthTest={false}'), 'Compass letters are hidden by buildings in front of them');

  // One switch chooses what colours the roof: the panels' yield or the yearly sun exposure.
  const stores = [useSolarStore, usePanelYieldView] as any[];
  chooseRoofColours('panels');
  assert(usePanelYieldView.getState().enabled && !useSolarStore.getState().showHeatmap, 'Panel colours replace the roof colouring');
  chooseRoofColours('exposure');
  assert(!usePanelYieldView.getState().enabled && useSolarStore.getState().showHeatmap && useSolarStore.getState().heatmapMode === 'annual', 'Exposure replaces the panel colours with the yearly view');
  const kept = stores.map((store) => ({ ...store.getInitialState() }));
  stores.forEach((store) => Object.assign(store.getInitialState(), store.getState()));
  Object.assign(useSolarStore.getInitialState(), { selectedBuildingId: 'bldg-3', placedPanels: [{ id: 'p', annualKWh: 400 }] });
  const key = toHtml(h(SunKey));
  const brief = toHtml(h(SunKey, { compact: true }));
  Object.assign(useSolarStore.getInitialState(), { showHeatmap: false });
  Object.assign(usePanelYieldView.getInitialState(), { enabled: true });
  const panelKey = visible(toHtml(h(SunKey)));
  stores.forEach((store, n) => Object.assign(store.getInitialState(), kept[n]));
  assert(/Total\s+400\s+kWh/.test(panelKey) && !panelKey.includes('Σ'), 'The roof total is said in words, with its unit');
  assert((key.match(/aria-pressed="true"/g) ?? []).length === 1 && (key.match(/aria-pressed="false"/g) ?? []).length === 1, 'The switch has two sides with one selected');
  assert(['Excellent sun', 'Good sun', 'Blocked by objects'].every((t) => brief.includes(t)) && !brief.includes('Annual Average') && !brief.includes('Recommended Zone') && key.includes('Annual Average'), 'The key that opens by itself is short, so it does not cover the roof');

  // A reloaded layout, before its analysis has run again.
  const opening = useSolarStore.getInitialState();
  const openingKept = { ...opening };
  Object.assign(opening, { selectedBuildingId: 'bldg-3', placedPanels: [{ id: 'p' }] });
  const reloaded = visible(toHtml(h(SunKey, { compact: true })));
  Object.assign(opening, openingKept);
  assert(reloaded.includes('Excellent sun') && !/Lit by Sun|In Shadow/.test(reloaded), 'After a reload Roof sun opens on the yearly key, not the shade of this moment');
  assert(!reloaded.includes('%'), 'The yearly key shows no percentages before the roof has been analysed');

  // Coming back to the Planner must not wipe the panel colours of a generated layout.
  useSolarStore.setState({ placedPanels: [{ id: 'p', annualKWh: 400 }] as any });
  chooseRoofColours('panels');
  showRoofSunMap();
  assert(usePanelYieldView.getState().enabled, 'The roof check leaves a layout\'s panel colours alone');
  useSolarStore.setState({ placedPanels: [] });

  assert(key.includes('data-testid="colour-switch"') && /mx-auto/.test(key) && /data-testid="switch-thumb"[^>]*transition-transform/.test(key), 'The colour switch is centred and slides between its two sides');
  assert(!/toggleHeatmap\b|<Layers/.test(readSrc('src/components/layout/ViewportControls.tsx', 'utf8')), 'The sun card has no show/hide heatmap button');

  // Manual Studio: every control stays, the prose goes.
  useSolarStore.setState({ placedPanels: [{ id: 'panel-x-1', localX: 0, localZ: 0, width: 1.13, length: 1.72, exposureScore: 0.9, annualKWh: 400, orientation: 'portrait', wattage: 400 }] as any, selectedPanelIds: ['panel-x-1'] });
  const studio = economics('advanced', ManualLayoutPanel);
  useSolarStore.setState({ placedPanels: [], selectedPanelIds: [] });
  usePreferencesStore.getState().setUiMode(previousMode);
  const words = visible(studio).trim().split(/\s+/).length;
  assert(words <= 55, `Manual Studio is light on text (${words} words)`);
  assert(['manual-tools', 'manual-select-mode', 'manual-place-mode', 'manual-orientation', 'manual-history', 'manual-smart', 'manual-setbacks'].every((id) => studio.includes(`data-tour="${id}"`)), 'Every Manual Studio control is still there');
  assert(!studio.includes('panel-x-1') && !/Analyzes annual|Ctrl\+Z:/.test(visible(studio)), 'No panel ID, description or shortcut list on screen');

  console.log(`\n📊 Visual UI tests: ${passed} passed, ${failed} failed\n`);
  Object.assign(useLanguage.getInitialState(), startedIn);
  useLanguage.getState().setLanguage(startedIn.language);
  return { passed, failed };
}
