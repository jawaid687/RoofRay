/**
 * U6: the four Simple Mode steps. Planning inputs stay in useSolarStore and usePlannerStore; this
 * only remembers which step is shown, following the start card, the demo and layout generation.
 */
import { create } from 'zustand';
import { useSolarStore } from './useSolarStore';
import { usePlannerStore } from './usePlannerStore';

export const SIMPLE_STEPS = { discover: 0, analyze: 1, design: 2, understand: 3 } as const;

/** The planner step behind each Simple step, which the start card reads. */
const PLANNER_STEP_FOR = [0, 0, 1, 2];
let syncingPlanner = false;

export const useSimpleFlowStore = create<{ step: number; setStep: (step: number) => void }>((set) => ({
  step: SIMPLE_STEPS.discover,
  setStep: (step) => {
    set({ step });
    syncingPlanner = true;
    usePlannerStore.setState({ step: PLANNER_STEP_FOR[step] });
    syncingPlanner = false;
  },
}));

/** The furthest step there is something to show for. */
export function simpleStepLimit(has: { hasBuilding: boolean; analyzed: boolean; hasLayout: boolean }): number {
  if (!has.hasBuilding) return SIMPLE_STEPS.discover;
  if (!has.analyzed) return SIMPLE_STEPS.analyze;
  return has.hasLayout ? SIMPLE_STEPS.understand : SIMPLE_STEPS.design;
}

export const shownSimpleStep = (step: number, limit: number): number => Math.min(step, limit);

/** Settings only Advanced Studio edits; if any differs from its default, Simple Mode says so. */
const ADVANCED_ONLY = [
  'selectedPanelTypeId',
  'optimizationMode',
  'panelOrientation',
  'customElectricityTariff',
  'customCostPerKW',
  'customBaseCost',
  'customGridEmissionFactor',
  'customExportCreditRatio',
] as const;

type Settings = Record<(typeof ADVANCED_ONLY)[number], unknown>;
export const hasCustomSettings = (state: Settings, initial: Settings): boolean =>
  ADVANCED_ONLY.some((key) => state[key] !== initial[key]);

// The planner's three steps (location, energy, review) map onto Discover and Design.
usePlannerStore.subscribe((state, previous) => {
  if (syncingPlanner || (state.step === previous.step && state.visitCount === previous.visitCount)) return;
  useSimpleFlowStore.setState({ step: state.step === 0 ? SIMPLE_STEPS.discover : SIMPLE_STEPS.design });
});

useSolarStore.subscribe((state, previous) => {
  if (state.layoutStatus === previous.layoutStatus) return;
  if (state.layoutStatus === 'generated' && state.placedPanels.length > 0) {
    useSimpleFlowStore.setState({ step: SIMPLE_STEPS.understand });
  }
});
