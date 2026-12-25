/** Which workspace tab is open. Shared by the panel, the phone sheet, the Planner and the tour. */
import { create } from 'zustand';
import type { WorkspaceTab } from './uiMode';

export const useTabStore = create<{ tab: WorkspaceTab; setTab: (tab: WorkspaceTab) => void }>((set) => ({
  tab: 'planner',
  setTab: (tab) => set({ tab }),
}));
