import { create } from 'zustand';
import { getProjectPersistence } from './projectPersistence';
import { useSolarStore } from './useSolarStore';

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
    const project = useSolarStore.getState();
    if (get().pending || buildingId === project.selectedBuildingId) return;
    if (project.placedPanels.length === 0) {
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
    if (!getProjectPersistence()?.saveBeforeBuildingSwitch()) {
      set({ saveFailed: true });
      return;
    }
    project.selectBuilding(pending.to);
    cancel();
  },
}));
