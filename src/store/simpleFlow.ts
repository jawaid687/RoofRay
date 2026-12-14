/**
 * U6: the four Simple Mode steps. Planning inputs stay in useSolarStore and usePlannerStore; this
 * only remembers which step is shown, following the start card, the demo and layout generation.
 */
import { create } from 'zustand';
import { useSolarStore } from './useSolarStore';
import { usePlannerStore } from './usePlannerStore';

export const SIMPLE_STEPS = { discover: 0, analyze: 1, design: 2, understand: 3 } as const;

export const useSimpleFlowStore = create<{ step: number; setStep: (step: number) => void }>((set) => ({
  step: SIMPLE_STEPS.discover,
  setStep: (step) => set({ step }),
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
  if (state.step === previous.step) return;
  useSimpleFlowStore.getState().setStep(state.step === 0 ? SIMPLE_STEPS.discover : SIMPLE_STEPS.design);
});

useSolarStore.subscribe((state, previous) => {
  if (state.layoutStatus === previous.layoutStatus) return;
  if (state.layoutStatus === 'generated' && state.placedPanels.length > 0) {
    useSimpleFlowStore.getState().setStep(SIMPLE_STEPS.understand);
  }
});
