/**
 * The single source of truth for the tours. Wording lives in translations.ts under `tour.steps`,
 * keyed by step id. To add a step: give its element a data-tour attribute, add an entry here and
 * its title and body in both languages.
 */
import { useSolarStore } from '../store/useSolarStore';
import { usePlannerStore, PLANNER_STEPS } from '../store/usePlannerStore';
import { useTabStore } from '../store/useTabStore';
import type { WorkspaceTab } from '../store/uiMode';
import type { TourId } from './tourStore';

export type TourStepId = 'roof' | 'view' | 'usage' | 'design' | 'payback' | 'place' | 'turn' | 'undo' | 'suggest';
export type Placement = 'top' | 'bottom' | 'left' | 'right';

export interface TourStep {
  id: TourStepId;
  target: string;
  /** Highlighted when the target is not on screen yet; the step then uses its pendingBody. */
  fallback?: string;
  placement: Placement;
  /** Something that lies over the target; the highlight stops at its top edge. */
  coveredBy?: string;
  /** Where the phone bottom sheet rests during this step. */
  sheet: 'peek' | 'half';
  /** The person may use the highlighted element while the step is open. */
  interactive?: boolean;
  /** Brings the target into view without touching project data. Returns the undo. */
  prepare?: () => () => void;
}

function openTab(tab: WorkspaceTab): () => void {
  const previous = useTabStore.getState().tab;
  useTabStore.getState().setTab(tab);
  return () => useTabStore.getState().setTab(previous);
}

/** Advanced Studio keeps usage and the design button on the Planner's second step. */
function openPlannerEnergy(): () => void {
  const closeTab = openTab('planner');
  const { step } = usePlannerStore.getState();
  if (useSolarStore.getState().selectedBuildingId) usePlannerStore.setState({ step: PLANNER_STEPS.energy });
  return () => {
    usePlannerStore.setState({ step });
    closeTab();
  };
}

const openPlannerLocation = () => {
  const closeTab = openTab('planner');
  const { step } = usePlannerStore.getState();
  usePlannerStore.setState({ step: PLANNER_STEPS.location });
  return () => {
    usePlannerStore.setState({ step });
    closeTab();
  };
};

const PLANNER = '[data-tour="planner"]';
const manual = () => openTab('manual');

export const MAIN_TOUR: readonly TourStep[] = [
  { id: 'roof', target: '[data-tour="building"]', fallback: PLANNER, placement: 'left', sheet: 'half', interactive: true, prepare: openPlannerLocation },
  { id: 'view', target: '[data-tour="roof-view"]', coveredBy: '#workspace-sheet', placement: 'bottom', sheet: 'peek' },
  { id: 'usage', target: '[data-tour="usage"]', fallback: PLANNER, placement: 'left', sheet: 'half', prepare: openPlannerEnergy },
  { id: 'design', target: '[data-tour="design"]', fallback: PLANNER, placement: 'left', sheet: 'half', prepare: openPlannerEnergy },
  { id: 'payback', target: '[data-tour="payback"]', placement: 'bottom', sheet: 'half' },
];

export const MANUAL_TOUR: readonly TourStep[] = [
  { id: 'place', target: '[data-tour="manual-tools"]', fallback: PLANNER, placement: 'left', sheet: 'half', prepare: manual },
  { id: 'turn', target: '[data-tour="manual-orientation"]', fallback: PLANNER, placement: 'left', sheet: 'half', prepare: manual },
  { id: 'suggest', target: '[data-tour="manual-smart"]', fallback: PLANNER, placement: 'left', sheet: 'half', prepare: manual },
  { id: 'undo', target: '[data-tour="manual-history"]', fallback: PLANNER, placement: 'left', sheet: 'half', prepare: manual },
];

export const TOURS: Record<TourId, readonly TourStep[]> = { main: MAIN_TOUR, manual: MANUAL_TOUR };
