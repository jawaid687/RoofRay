/**
 * The single source of truth for the guides. Wording lives in translations.ts under `tour.steps`,
 * keyed by step id. To add a step: give its element a data-tour attribute, add an entry here and
 * its title and body in both languages.
 *
 * A guide leads somewhere, so a step opens the tab it needs and leaves it open.
 */
import { useSyncExternalStore } from 'react';
import { useSolarStore } from '../store/useSolarStore';
import { isPlaceChosen, usePlanChoices } from '../store/usePlanChoices';
import { usePreferencesStore, type UiMode } from '../store/usePreferencesStore';
import { getConsumptionText, getStepError, showPlannerStep, usePlannerStore, PLANNER_STEPS } from '../store/usePlannerStore';
import { useTabStore } from '../store/useTabStore';
import { switchUiMode, type WorkspaceTab } from '../store/uiMode';
import { useTourStore, type TourId } from './tourStore';
import type { FirstUseGuide } from './tourStorage';

export type TourStepId = 'mode' | 'roof' | 'usage' | 'goal' | 'design' | 'bill' | 'results' | 'lifetime' | 'tariff' | 'cost' | 'credit' | 'place' | 'turn' | 'suggest' | 'undo' | 'output' | 'review';
export type TourChoiceId = 'simple' | 'advanced' | 'prices' | 'skipPrices';
export type Placement = 'top' | 'bottom' | 'left' | 'right';

/** Why a step cannot be passed yet; the card says it in words (`tour.waiting`). */
export type TourWait = 'roof' | 'usage' | 'checking' | 'checkFailed' | 'placing' | 'noPanels' | 'layout';

/** What a step may need before it can be passed. Each says what is missing, or null once it is met. */
const NEEDS = {
  roof: (): TourWait | null => (isPlaceChosen() ? null : 'roof'),
  usage: (): TourWait | null => {
    const text = getConsumptionText(usePlannerStore.getState().consumptionDraft, useSolarStore.getState().monthlyConsumptionKWh);
    return getStepError(PLANNER_STEPS.energy, true, text) ? 'usage' : null;
  },
  layout: (): TourWait | null => {
    const { placedPanels, layoutStatus, analysisStatus, analysisErrorMessage } = useSolarStore.getState();
    if (layoutStatus === 'generating') return 'placing';
    if (analysisStatus !== 'analyzed') return analysisErrorMessage ? 'checkFailed' : 'checking';
    if (layoutStatus !== 'generated') return 'layout';
    return placedPanels.length > 0 ? null : 'noPanels';
  },
};

export interface TourStep {
  id: TourStepId;
  target: string;
  /** Highlighted when the target is not on screen yet; the step then uses its pendingBody. */
  fallback?: string;
  placement: Placement;
  /** Where the phone bottom sheet rests during this step. */
  sheet: 'peek' | 'half';
  /** The person may use the highlighted element while the step is open. */
  interactive?: boolean;
  /** Next waits until this is met. */
  needs?: keyof typeof NEEDS;
  /** Buttons shown in place of Next: the step is passed only by picking one. */
  choices?: readonly { id: TourChoiceId; pick: () => void }[];
  /** Offers Finish beside the choices. */
  canFinish?: boolean;
  /** Brings the target into view without touching project data. */
  prepare?: () => void;
  /** Watches, while the step is open, for the person doing what it asks. Returns the unsubscribe. */
  advanceOn?: (done: () => void) => () => void;
  /** Runs as the step is passed, not when the guide is skipped. */
  exit?: () => void;
}

const openTab = (tab: WorkspaceTab) => () => useTabStore.getState().setTab(tab);
const openPlannerLocation = () => showPlannerStep(PLANNER_STEPS.location);
/** Advanced keeps usage, goal and the design button on the Planner's second step. */
const openPlannerEnergy = () => showPlannerStep(PLANNER_STEPS.energy);

const openPrices = () => {
  openTab('analytics')();
  usePlannerStore.getState().setOpen('prices', true);
  useTourStore.getState().markSeen('prices');
};
const openManual = () => {
  openTab('manual')();
  useTourStore.getState().markSeen('manual');
};

const onLayoutGenerated = (done: () => void) =>
  useSolarStore.subscribe((_, previous) => {
    if (previous.layoutStatus === 'generating' && !NEEDS.layout()) done();
  });

const pickMode = (mode: UiMode) => ({
  id: mode,
  pick: () => {
    switchUiMode(mode);
    moveOn();
  },
});

/** Passes over the steps in between. */
const jumpTo = (id: TourStepId) => useTourStore.getState().goTo(openSteps().findIndex((step) => step.id === id));

const PLANNER = '[data-tour="planner"]';
const planner = { fallback: PLANNER, placement: 'left', sheet: 'half', interactive: true } as const;
const manual = { fallback: PLANNER, placement: 'left', sheet: 'half', prepare: openManual } as const;
const economics = { placement: 'left', sheet: 'half', prepare: openTab('analytics') } as const;
const prices = { placement: 'left', sheet: 'half', interactive: true, prepare: openPrices } as const;

const PLAN: readonly TourStep[] = [
  // Phones keep the view switch in the header menu.
  { id: 'mode', target: '[data-tour="ui-mode"]', fallback: '[data-tour="help"]', placement: 'bottom', sheet: 'peek', choices: [pickMode('simple'), pickMode('advanced')] },
  { ...planner, id: 'roof', target: '[data-tour="building"]', needs: 'roof', prepare: openPlannerLocation },
  { ...planner, id: 'usage', target: '[data-tour="usage"]', needs: 'usage', prepare: openPlannerEnergy },
  { ...planner, id: 'goal', target: '[data-tour="goal"]', prepare: openPlannerEnergy },
  { ...planner, id: 'design', target: '[data-tour="design"]', needs: 'layout', prepare: openPlannerEnergy, advanceOn: onLayoutGenerated, exit: openTab('analytics') },
];

const PLACE: TourStep = { ...manual, id: 'place', target: '[data-tour="manual-tools"]' };
const TURN: TourStep = { ...manual, id: 'turn', target: '[data-tour="manual-orientation"]' };
const OUTPUT: TourStep = { ...manual, id: 'output', target: '[data-tour="manual-setbacks"]' };
const MANUAL: readonly TourStep[] = [
  PLACE,
  TURN,
  { ...manual, id: 'suggest', target: '[data-tour="manual-smart"]' },
  { ...manual, id: 'undo', target: '[data-tour="manual-history"]' },
  OUTPUT,
];

const PRICES: readonly TourStep[] = [
  { ...prices, id: 'tariff', target: '[data-tour="price-tariff"]' },
  { ...prices, id: 'cost', target: '[data-tour="price-cost"]' },
  { ...prices, id: 'credit', target: '[data-tour="price-credit"]' },
];

const PRICES_AND_STUDIO: readonly TourStep[] = [
  ...PRICES,
  // A quick run through Manual Studio, then back to the figures.
  PLACE,
  TURN,
  OUTPUT,
  { id: 'review', target: '[data-tour="manual-tab"]', placement: 'bottom', sheet: 'half', prepare: openTab('analytics') },
];

const PLAN_ADVANCED: readonly TourStep[] = [
  ...PLAN,
  { ...economics, id: 'bill', target: '[data-tour="econ-bill"]' },
  { ...economics, id: 'results', target: '[data-tour="econ-savings"]' },
  {
    ...economics,
    id: 'lifetime',
    target: '[data-tour="econ-lifecycle"]',
    canFinish: true,
    choices: [
      { id: 'prices', pick: () => moveOn() },
      { id: 'skipPrices', pick: () => jumpTo('place') },
    ],
  },
  ...PRICES_AND_STUDIO,
];

/** The first-run guide follows the view the person chose. */
export function stepsOf(tour: TourId, mode: UiMode): readonly TourStep[] {
  if (tour === 'manual') return MANUAL;
  if (tour === 'prices') return PRICES;
  if (tour === 'economics') return PRICES_AND_STUDIO;
  return mode === 'advanced' ? PLAN_ADVANCED : PLAN;
}

/** Explains a tool the first time it is opened, unless a guide or the demo is already leading. */
export function startOnce(guide: FirstUseGuide): void {
  const { tour, seen, start } = useTourStore.getState();
  const { isDemoPlaying, demoStep } = useSolarStore.getState();
  if (!tour && !isDemoPlaying && demoStep === 0 && !seen.includes(guide)) start(guide);
}

const openSteps = () => {
  const { tour } = useTourStore.getState();
  return tour ? stepsOf(tour, usePreferencesStore.getState().uiMode) : [];
};

export const currentStep = (): TourStep | null => openSteps()[useTourStore.getState().index] ?? null;

/** What the open step is still waiting for, or null when it can be passed. */
export function waitingFor(): TourWait | null {
  const need = currentStep()?.needs;
  return need ? NEEDS[need]() : null;
}

/** `waitingFor` for a component: reads again when any store it looks at changes. */
export function useWaitingFor(): TourWait | null {
  return useSyncExternalStore(onAnyChange, waitingFor);
}
const onAnyChange = (changed: () => void) => {
  const stops = [useTourStore, usePreferencesStore, useSolarStore, usePlannerStore, usePlanChoices].map((store) => store.subscribe(changed));
  return () => stops.forEach((stop) => stop());
};

function moveOn(): void {
  currentStep()?.exit?.();
  useTourStore.getState().next(openSteps().length);
}

/** Next: to the following step, or the end of the guide. A step that waits, or asks for a choice, stays. */
export function advance(): void {
  const step = currentStep();
  if (step && !step.choices && !waitingFor()) moveOn();
}

/** Previous. Not while panels are being placed: that ends on Economics, wherever the guide is. */
export function back(): void {
  if (waitingFor() !== 'placing') useTourStore.getState().previous();
}

/** The open step and its place in the guide, for rendering. */
export function useTourStep(): { step: TourStep | null; index: number; total: number } {
  const tour = useTourStore((s) => s.tour);
  const index = useTourStore((s) => s.index);
  const mode = usePreferencesStore((s) => s.uiMode);
  const steps = tour ? stepsOf(tour, mode) : [];
  return { step: steps[index] ?? null, index, total: steps.length };
}
