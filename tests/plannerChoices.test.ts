import { useLanguage } from '../src/i18n/useLanguage';
import { translations } from '../src/i18n/translations';
import { usePlannerStore } from '../src/store/usePlannerStore';
import { RoofCheck } from '../src/components/planner/RoofCheck';
/** Planner redesign: nothing is pre-picked, lists show names only, and other tabs point back to it. */
import { createElement, type FunctionComponent } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { usePlanChoices } from '../src/store/usePlanChoices';
import { useSolarStore } from '../src/store/useSolarStore';
import { usePreferencesStore } from '../src/store/usePreferencesStore';
import { LocationPicker } from '../src/components/panels/LocationTimeCard';
import { BuildingPicker } from '../src/components/panels/BuildingInspector';
import { SimpleFlow } from '../src/components/planner/SimpleFlow';
import { PlanFirst } from '../src/components/panels/PlanFirst';
import { SolarPlanner } from '../src/components/planner/SolarPlanner';

export function runPlannerChoiceTests() {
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

  const stores = [useSolarStore, usePreferencesStore, usePlanChoices, usePlannerStore] as unknown as { getState: () => object; getInitialState: () => object }[];
  const render = (view: FunctionComponent<any>, props: object = {}) => {
    const saved = stores.map((store) => ({ ...store.getInitialState() }));
    stores.forEach((store) => Object.assign(store.getInitialState(), store.getState()));
    const html = renderToStaticMarkup(createElement(view, props));
    stores.forEach((store, i) => Object.assign(store.getInitialState(), saved[i]));
    return html;
  };
  const mode = usePreferencesStore.getState().uiMode;
  const panels = useSolarStore.getState().placedPanels;
  useSolarStore.setState({ placedPanels: [] });
  usePlanChoices.setState({ location: false, building: false });

  usePreferencesStore.getState().setUiMode('simple');
  const blankPlace = render(LocationPicker);
  const blankBuilding = render(BuildingPicker, { error: null });
  assert(/<option value="" selected="">Choose a location/.test(blankPlace), 'No location is pre-picked');
  assert(/<option value="" selected="">Choose a building/.test(blankBuilding), 'No building is pre-picked');
  assert(!/°/.test(blankPlace) && !/\d+m ×/.test(blankBuilding), 'Lists show names only');
  assert(/>Dhaka</.test(blankPlace) && />San Francisco</.test(blankPlace), 'Locations are plain place names');
  const blankFlow = render(SimpleFlow);
  assert(blankFlow.includes('Choose a building to start') && !blankFlow.includes('planner-consumption'), 'Before choosing, the page says what to choose');

  usePlanChoices.getState().choose('location');
  usePlanChoices.getState().choose('building');
  const place = render(LocationPicker);
  const building = render(BuildingPicker, { error: null });
  assert(!/°/.test(place), 'Simple shows no coordinates');
  assert(/Roof area/.test(building) && /m²/.test(building) && !/Height/.test(building), 'A chosen building shows its roof area in one line');
  const flow = render(SimpleFlow);
  // Bangladesh asks for the taka bill first (owner-approved 2027-01-01); either field is the use question.
  const asksUse = (html: string) => html.includes('planner-consumption') || html.includes('planner-bill');
  assert(asksUse(flow) && flow.includes('data-testid="generate-layout"') && flow.includes('planner-location'), 'Choosing, checking and designing are on one page');

  usePreferencesStore.getState().setUiMode('advanced');
  assert(/23\.\d+°|37\.\d+°/.test(render(LocationPicker)), 'Advanced shows coordinates once chosen');

  // The planner asks the browser how wide it is; give it an answer for this render only.
  const host = globalThis as unknown as { window?: unknown };
  const realWindow = host.window;
  host.window = { matchMedia: () => ({ matches: true, addEventListener() {}, removeEventListener() {} }) };
  const planner = render(SolarPlanner);
  host.window = realWindow;
  const stepOne = planner.match(/<section[^>]*data-step="0"[\s\S]*?<\/section>/)![0];
  assert(!/type="date"|type="range"/.test(stepOne), 'Advanced step 1 has no date or time simulation');
  assert(!/Annual Analysis|Astronomical|World|Obstacles \(/.test(stepOne), 'Advanced step 1 drops the analysis, readout and geometry panels');
  assert(stepOne.includes('data-testid="roof-check"') && stepOne.includes('planner-location') && stepOne.includes('planner-building'), 'It keeps the place, the building and a short roof check');
  const words = stepOne.replace(/<option[\s\S]*?<\/option>|<[^>]*>/g, ' ').trim().split(/\s+/).length;
  assert(words <= 60, `Step 1 is light on text (${words} words)`);
  assert((planner.match(/<section/g) ?? []).length === 2, 'The Advanced planner has two steps');
  const stepTwo = () => render(SolarPlanner).match(/<section[^>]*data-step="1"[\s\S]*?<\/section>/)![0];
  host.window = { matchMedia: () => ({ matches: true, addEventListener() {}, removeEventListener() {} }) };
  const second = stepTwo();
  host.window = realWindow;
  const goals = (html: string) => (html.match(/data-choice="goal"/g) ?? []).length;
  assert(asksUse(second) && goals(second) === 4, 'Step 2 asks for electricity use and the goal');
  assert(!second.includes('data-choice="panel"'), 'There is one panel size, so none to choose');
  usePlanChoices.setState({ location: true, building: true });
  usePreferencesStore.getState().setUiMode('simple');
  assert(goals(render(SimpleFlow)) === 4, 'Simple mode offers the goal too');
  usePreferencesStore.getState().setUiMode('advanced');
  usePlanChoices.setState({ location: false, building: false });

  // Resetting the view clears the selected building: nothing may still be reported about it.
  const before = useSolarStore.getState().selectedBuildingId;
  usePlanChoices.getState().choose('location');
  usePlanChoices.getState().choose('building');
  useSolarStore.setState({ selectedBuildingId: null });
  assert(render(RoofCheck) === '', 'No roof result without a selected building');
  useSolarStore.setState({ selectedBuildingId: before });
  assert(render(PlanFirst, { onGo: () => {} }).includes('Finish your plan in the Planner first'), 'Other tabs ask for the plan first');

  usePreferencesStore.getState().setUiMode(mode);
  useSolarStore.setState({ placedPanels: panels });
  console.log(`\n🧭 Planner choice tests: ${passed} passed, ${failed} failed\n`);
  Object.assign(useLanguage.getInitialState(), startedIn);
  useLanguage.getState().setLanguage(startedIn.language);
  return { passed, failed };
}
