/**
 * Navigation state of the two-step Planner. The planning inputs themselves stay in
 * useSolarStore; this store only remembers where the user is, what is expanded, and the text
 * of the one field that can hold an invalid value while it is being typed.
 */

import { create } from 'zustand';
import { useSolarStore } from './useSolarStore';
import { useGuidanceStore } from './useGuidanceStore';
import { PANEL_TYPES } from '../data/panelTypes';

export const PLANNER_STEP_COUNT = 2;
export const PLANNER_STEPS = { location: 0, energy: 1 } as const;
export const MIN_MONTHLY_KWH = 100;
export const MAX_MONTHLY_KWH = 25000;

export type PlannerError = 'building' | 'consumption';
export type PlannerSectionKey = 'location' | 'analysis';

/** Typed text of the consumption field, valid only while the stored value is still `forValue`. */
interface ConsumptionDraft {
  text: string;
  forValue: number;
  touched: boolean;
}

interface PlannerState {
  step: number;
  /** Counts requests to show a step, so a view can react even when the step is unchanged. */
  visitCount: number;
  /** Highest step reached with Continue; earlier steps count as completed. */
  furthestStep: number;
  /** Step whose Continue was refused, so its error is shown beside the field. */
  attemptedStep: number | null;
  open: Record<PlannerSectionKey, boolean>;
  consumptionDraft: ConsumptionDraft | null;
  next: () => void;
  back: () => void;
  goTo: (step: number) => void;
  /** Jumps to a step from outside the Planner, stopping at the first earlier step that does not validate. */
  visit: (step: number) => void;
  toggle: (key: PlannerSectionKey) => void;
  typeConsumption: (text: string) => void;
  blurConsumption: () => void;
  choosePreset: (kwh: number) => void;
  generate: () => Promise<void>;
  reset: () => void;
}

export function parseMonthlyKWh(text: string): number | null {
  const value = Number(text.trim() || NaN);
  return Number.isFinite(value) && value >= MIN_MONTHLY_KWH && value <= MAX_MONTHLY_KWH
    ? Math.round(value)
    : null;
}

/** The consumption field shows the typed text unless the store has changed since it was typed. */
export function getConsumptionText(draft: ConsumptionDraft | null, storedKWh: number): string {
  return draft && draft.forValue === storedKWh ? draft.text : String(storedKWh);
}

export function getStepError(step: number, hasBuilding: boolean, consumptionText: string): PlannerError | null {
  if (step === PLANNER_STEPS.location && !hasBuilding) return 'building';
  if (step === PLANNER_STEPS.energy && parseMonthlyKWh(consumptionText) === null) return 'consumption';
  return null;
}

function currentStepError(step: number): PlannerError | null {
  const solar = useSolarStore.getState();
  const text = getConsumptionText(usePlannerStore.getState().consumptionDraft, solar.monthlyConsumptionKWh);
  return getStepError(step, !!solar.getSelectedBuilding(), text);
}

/** First step before `target` that does not validate, or null when the way is clear. */
function firstBlockedStep(target: number): number | null {
  for (let step = 0; step < target; step++) {
    if (currentStepError(step)) return step;
  }
  return null;
}

const initialState = {
  step: 0,
  visitCount: 0,
  furthestStep: 0,
  attemptedStep: null,
  open: { location: false, analysis: false },
  consumptionDraft: null,
};

export const usePlannerStore = create<PlannerState>((set, get) => ({
  ...initialState,

  next: () => {
    const { step, furthestStep } = get();
    if (currentStepError(step)) {
      set({ attemptedStep: step });
      return;
    }
    const target = Math.min(step + 1, PLANNER_STEP_COUNT - 1);
    set({ step: target, furthestStep: Math.max(furthestStep, target), attemptedStep: null });
  },

  visit: (target) => {
    const blocked = firstBlockedStep(target);
    const step = blocked ?? target;
    set((s) => ({ step, visitCount: s.visitCount + 1, furthestStep: Math.max(s.furthestStep, step), attemptedStep: blocked }));
  },

  back: () => set((s) => ({ step: Math.max(0, s.step - 1), attemptedStep: null })),

  goTo: (target) => {
    const { step, furthestStep } = get();
    if (target < step) {
      set({ step: target, attemptedStep: null });
      return;
    }
    if (target > furthestStep) return;
    const blocked = firstBlockedStep(target);
    set(blocked === null ? { step: target, attemptedStep: null } : { step: blocked, attemptedStep: blocked });
  },

  toggle: (key) => set((s) => ({ open: { ...s.open, [key]: !s.open[key] } })),

  typeConsumption: (text) => {
    const value = parseMonthlyKWh(text);
    const solar = useSolarStore.getState();
    if (value !== null && value !== solar.monthlyConsumptionKWh) solar.setMonthlyConsumption(value);
    set((s) => ({
      consumptionDraft: {
        text,
        forValue: useSolarStore.getState().monthlyConsumptionKWh,
        touched: s.consumptionDraft?.touched ?? false,
      },
    }));
  },

  blurConsumption: () => {
    const draft = get().consumptionDraft;
    if (!draft) return;
    set({ consumptionDraft: parseMonthlyKWh(draft.text) === null ? { ...draft, touched: true } : null });
  },

  choosePreset: (kwh) => {
    useSolarStore.getState().setMonthlyConsumption(kwh);
    set({ consumptionDraft: null });
  },

  generate: async () => {
    const blocked = firstBlockedStep(PLANNER_STEP_COUNT);
    if (blocked !== null) {
      set({ step: blocked, attemptedStep: blocked });
      return;
    }
    const solar = useSolarStore.getState();
    // The button is disabled in these states; this also covers a second click in the same frame.
    if (!solar.getSelectedBuilding() || solar.analysisStatus !== 'analyzed' || solar.layoutStatus === 'generating') return;
    const previousPanels = solar.placedPanels;
    // One panel size is offered. A project saved with another keeps it until the user generates anew.
    if (solar.selectedPanelTypeId !== PANEL_TYPES[0].id) solar.setSelectedPanelType(PANEL_TYPES[0].id);
    await solar.generateSolarLayout();

    // A first layout the user asked for is where the introduction leads, so it closes and leaves the
    // roof in view. Only this button does that: the demo and manual placement do not come through here.
    const { layoutStatus, placedPanels } = useSolarStore.getState();
    const guidance = useGuidanceStore.getState();
    if (layoutStatus !== 'generated' || placedPanels === previousPanels || placedPanels.length === 0) return;
    if (guidance.isStartCardOpen) guidance.closeStartCard('completed');
    // The plan is ready, so move on to what it earns.
    useGuidanceStore.getState().notifyTabChange('analytics');
  },

  reset: () => set(initialState),
}));

/** Opens the Planner tab at a step, stopping at an earlier step that still needs an answer. */
export function showPlannerStep(step: number) {
  useGuidanceStore.getState().notifyTabChange('planner');
  usePlannerStore.getState().visit(step);
}

// The guided demo fills in the plan by itself, so the Planner follows it from step to step.
const DEMO_STEP_TO_PLANNER_STEP = [0, 0, 0, 0, 1, 1, 1];
useSolarStore.subscribe((state, previous) => {
  if (state.demoStep === previous.demoStep || state.demoStep === 0) return;
  const step = DEMO_STEP_TO_PLANNER_STEP[state.demoStep] ?? 0;
  usePlannerStore.setState((s) => ({ step, furthestStep: Math.max(s.furthestStep, step), attemptedStep: null }));
});

// The spotlight tutorial points at controls on the first step, which must therefore be visible.
useGuidanceStore.subscribe((state, previous) => {
  const changed = state.activeTutorial !== previous.activeTutorial || state.tutorialStepIndex !== previous.tutorialStepIndex;
  if (changed && state.activeTutorial === 'planner') usePlannerStore.setState((s) => ({ step: 0, visitCount: s.visitCount + 1, attemptedStep: null }));
});
