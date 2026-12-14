import { usePreferencesStore, UiMode } from './usePreferencesStore';
import { useSolarStore } from './useSolarStore';
import { useGuidanceStore } from './useGuidanceStore';

export const WORKSPACE_TABS = ['planner', 'manual', 'analytics', 'advisor', 'rationale'] as const;
export type WorkspaceTab = (typeof WORKSPACE_TABS)[number];

/** Simple hides only the engineering tools; every other tab is shared by both views. */
export const isTabVisible = (tab: WorkspaceTab, mode: UiMode): boolean => mode === 'advanced' || tab !== 'manual';
export const visibleTabs = (mode: UiMode): WorkspaceTab[] => WORKSPACE_TABS.filter((tab) => isTabVisible(tab, mode));
export const resolveTab = (tab: WorkspaceTab, mode: UiMode): WorkspaceTab => (isTabVisible(tab, mode) ? tab : 'planner');

/**
 * Switch between Simple and Advanced. Project data is never touched. Going to Simple also puts away
 * what would otherwise stay active with no control on screen: manual placement and the Manual tab.
 */
export function switchUiMode(mode: UiMode): void {
  if (mode === 'simple') {
    if (useSolarStore.getState().placementMode !== 'select') useSolarStore.getState().setPlacementMode('select');
    const { activeSectionTab, notifyTabChange } = useGuidanceStore.getState();
    if (!isTabVisible(activeSectionTab, mode)) notifyTabChange(resolveTab(activeSectionTab, mode));
  }
  usePreferencesStore.getState().setUiMode(mode);
}

/** Orientation, delete and select-all keys edit the layout by hand, which Simple Mode hides. */
export const editingShortcutsEnabled = (mode: UiMode): boolean => mode === 'advanced';
