/** U6: the four Simple Mode steps reuse the planner's data; only the step shown is tracked here. */
import { hasCustomSettings, shownSimpleStep, simpleStepLimit, useSimpleFlowStore } from '../src/store/simpleFlow';
import { usePlannerStore } from '../src/store/usePlannerStore';
import { useSolarStore } from '../src/store/useSolarStore';

export function runSimpleFlowTests() {
  let passed = 0;
  let failed = 0;
  const assert = (ok: boolean, name: string) => {
    if (ok) passed++;
    else failed++;
    console.log(`${ok ? '✅' : '❌'} ${name}`);
  };

  const limit = (hasBuilding: boolean, analyzed: boolean, hasLayout: boolean) => simpleStepLimit({ hasBuilding, analyzed, hasLayout });
  assert(limit(false, false, false) === 0, 'Simple flow: without a building only Discover is open');
  assert(limit(true, false, false) === 1, 'Simple flow: Design waits for the roof analysis');
  assert(limit(true, true, false) === 2, 'Simple flow: Understand waits for a layout');
  assert(limit(true, true, true) === 3, 'Simple flow: every step opens once a layout exists');
  assert(shownSimpleStep(3, 1) === 1 && shownSimpleStep(1, 3) === 1, 'Simple flow: a step that is no longer reachable falls back, never forward');

  useSimpleFlowStore.getState().setStep(0);
  usePlannerStore.setState({ step: 1 });
  assert(useSimpleFlowStore.getState().step === 2, 'Simple flow: the planner moving to energy (start card, demo) shows Design');
  usePlannerStore.setState({ step: 0 });
  assert(useSimpleFlowStore.getState().step === 0, 'Simple flow: the planner returning to location shows Discover');

  useSimpleFlowStore.getState().setStep(2);
  assert(usePlannerStore.getState().step === 1, 'Simple flow: the planner step follows, so the start card marks the right one');
  useSimpleFlowStore.getState().setStep(1);
  assert(useSimpleFlowStore.getState().step === 1, 'Simple flow: syncing the planner does not pull Analyze back to Discover');
  useSimpleFlowStore.setState({ step: 3 });
  usePlannerStore.setState({ step: 0 });
  useSimpleFlowStore.setState({ step: 3 });
  usePlannerStore.getState().visit(0);
  assert(useSimpleFlowStore.getState().step === 0, 'Simple flow: asking for a step the planner is already on still moves there');

  useSimpleFlowStore.getState().setStep(2);
  useSolarStore.setState({ layoutStatus: 'generating', placedPanels: [] });
  useSolarStore.setState({ layoutStatus: 'generated', placedPanels: [{ id: 'p' } as never] });
  assert(useSimpleFlowStore.getState().step === 3, 'Simple flow: a generated layout leads to Understand');
  useSimpleFlowStore.getState().setStep(2);
  useSolarStore.setState({ layoutStatus: 'generating' });
  useSolarStore.setState({ layoutStatus: 'generated', placedPanels: [] });
  assert(useSimpleFlowStore.getState().step === 2, 'Simple flow: an empty layout stays on Design');

  const initial = useSolarStore.getInitialState();
  assert(!hasCustomSettings(initial, initial), 'Simple flow: defaults are not "custom settings"');
  assert(hasCustomSettings({ ...initial, customElectricityTariff: 9 }, initial), 'Simple flow: an Advanced tariff is reported');
  assert(!hasCustomSettings({ ...initial, optimizationMode: initial.optimizationMode === 'balanced' ? 'max_generation' : 'balanced' } as never, initial), 'Simple flow: the goal is chosen in Simple Mode, so it is not an Advanced setting');

  useSolarStore.setState({ layoutStatus: initial.layoutStatus, placedPanels: [] });
  useSimpleFlowStore.getState().setStep(0);
  usePlannerStore.getState().reset();

  console.log(`\n🧭 Simple flow tests: ${passed} passed, ${failed} failed\n`);
  return { passed, failed };
}
