import { create } from 'zustand';
import { getProjectPersistence } from './projectPersistence';
import { useSolarStore } from './useSolarStore';
import { usePlanChoices } from './usePlanChoices';
import { usePlannerStore } from './usePlannerStore';

/** Opens a kept plan and works out its yearly figures again. False when nothing was changed. */
export function openPlan(id: string, keepDemoPlan = false): boolean {
  const session = getProjectPersistence();
  if (session?.openSavedPlan(id, keepDemoPlan) !== 'restored') return false;
  // A number typed for the previous plan is not this plan's.
  usePlannerStore.setState({ consumptionDraft: null });
  void session.resumeAnalysis();
  return true;
}

/** The latest plan kept for a building in the chosen city. A plan for another city stays in the list. */
function planToReturnTo(buildingId: string) {
  const { city } = useSolarStore.getState().location;
  return getProjectPersistence()?.savedPlans().find((plan) => plan.buildingId === buildingId && plan.city === city);
}

interface BuildingSwitchState {
  pending: { from: string | null; to: string } | null;
  saveFailed: boolean;
  request(buildingId: string): void;
  cancel(): void;
  confirm(): void;
}

/** Only interactive selection goes through this confirmation. */
export const useBuildingSwitch = create<BuildingSwitchState>((set, get) => ({
  pending: null,
  saveFailed: false,
  request: (buildingId) => {
    // Picking the building the engine already holds still counts as picking it.
    usePlanChoices.getState().choose('building');
    const project = useSolarStore.getState();
    if (get().pending || buildingId === project.selectedBuildingId) return;
    if (project.placedPanels.length > 0 && project.selectedBuildingId === null && getProjectPersistence()?.projectBuildingId() === buildingId) {
      project.reselectBuilding(buildingId);
      return;
    }
    if (project.placedPanels.length === 0) {
      const plan = planToReturnTo(buildingId);
      if (plan && openPlan(plan.id)) return;
      project.selectBuilding(buildingId);
      return;
    }
    set({ pending: { from: project.selectedBuildingId, to: buildingId }, saveFailed: false });
  },
  cancel: () => set({ pending: null, saveFailed: false }),
  confirm: () => {
    const { pending, cancel } = get();
    if (!pending) return;
    const project = useSolarStore.getState();
    if (project.selectedBuildingId !== pending.from) {
      cancel();
      return;
    }
    // Coming back to a building continues its plan; opening it keeps the one being left.
    const plan = planToReturnTo(pending.to);
    if (plan) {
      if (openPlan(plan.id, true)) cancel();
      else set({ saveFailed: true });
      return;
    }
    if (!getProjectPersistence()?.saveBeforeBuildingSwitch()) {
      set({ saveFailed: true });
      return;
    }
    project.selectBuilding(pending.to);
    cancel();
  },
}));
