/** Which workspace tab is open. Shared by the panel, the phone sheet, the Planner and the tour. */
import { create } from 'zustand';
import type { WorkspaceTab } from './uiMode';

interface TabStore {
  tab: WorkspaceTab;
  /** Opens a tab. Whoever is sent to one needs to see it, so a hidden side panel comes back. */
  setTab: (tab: WorkspaceTab) => void;
  /** The side panel beside the 3D view is showing. For this visit only; the phone sheet ignores it. */
  panelOpen: boolean;
  setPanelOpen: (open: boolean) => void;
}

export const useTabStore = create<TabStore>((set) => ({
  tab: 'planner',
  setTab: (tab) => set({ tab, panelOpen: true }),
  panelOpen: true,
  setPanelOpen: (panelOpen) => set({ panelOpen }),
}));
