import { usePreferencesStore, UiMode } from './usePreferencesStore';
import { useSolarStore } from './useSolarStore';
import { useGuidanceStore } from './useGuidanceStore';

export const WORKSPACE_TABS = ['planner', 'manual', 'analytics', 'rationale', 'advisor'] as const;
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

/** Editing the layout by hand (keys and panel dragging) is hidden in Simple Mode. */
export const manualEditingEnabled = (mode: UiMode): boolean => mode === 'advanced';

/** Moving, rotating and deleting panels belong to Manual Studio; other tabs only look at the roof. */
export const canEditByHand = (): boolean =>
  manualEditingEnabled(usePreferencesStore.getState().uiMode) && useGuidanceStore.getState().activeSectionTab === 'manual';

// A placing tool left on would keep adding panels from another tab's clicks.
useGuidanceStore.subscribe((state, previous) => {
  if (previous.activeSectionTab !== 'manual' || state.activeSectionTab === 'manual') return;
  if (useSolarStore.getState().placementMode !== 'select') useSolarStore.getState().setPlacementMode('select');
});
