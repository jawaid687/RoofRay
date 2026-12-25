/** Critique F1-F3: the app and the demo open on Dhaka in taka, and the demo ends on the money. */
import { useSolarStore } from '../src/store/useSolarStore';
import { useGuidanceStore } from '../src/store/useGuidanceStore';
import { usePlanChoices } from '../src/store/usePlanChoices';

export async function runDemoDefaultsTests() {
  let passed = 0;
  let failed = 0;
  const assert = (ok: boolean, name: string) => {
    if (ok) passed++;
    else failed++;
    console.log(`  ${ok ? '✅ PASS' : '❌ FAIL'}: ${name}`);
  };
  const s = () => useSolarStore.getState();
  const initial = useSolarStore.getInitialState();
  assert(initial.location.city === 'Dhaka' && initial.location.country === 'Bangladesh', 'Defaults: opens on Dhaka');
  assert(initial.currency === 'BDT', 'Defaults: money is in taka');

  const before = s();
  const choices = usePlanChoices.getState();
  try {
    s().setCityPreset('sf');
    usePlanChoices.setState({ building: false });
    useGuidanceStore.getState().setActiveSectionTab('planner');
    s().startDemoTour();
    assert(s().location.city === 'Dhaka' && s().currency === 'BDT', 'Demo: switches to Dhaka and taka');
    assert(usePlanChoices.getState().building && usePlanChoices.getState().location, 'Demo: fills both pickers at once');
    for (let i = 0; i < 300 && (s().demoStep !== 6 || s().layoutStatus === 'generating'); i++) await new Promise((r) => setTimeout(r, 100));
    assert(useGuidanceStore.getState().activeSectionTab === 'analytics', 'Demo: ends on Economics');
  } finally {
    s().stopDemoTour();
    s().setCurrency(before.currency);
    useSolarStore.setState(before, true);
    usePlanChoices.setState(choices, true);
    useGuidanceStore.getState().setActiveSectionTab('planner');
  }

  console.log(`\nDemo Defaults Tests: ${passed} passed, ${failed} failed.`);
  return { passed, failed };
}
