import { usePreferencesStore, UiMode } from './usePreferencesStore';
import { useSolarStore } from './useSolarStore';
import { useTabStore } from './useTabStore';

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
    const { tab, setTab } = useTabStore.getState();
    if (!isTabVisible(tab, mode)) setTab(resolveTab(tab, mode));
  }
  usePreferencesStore.getState().setUiMode(mode);
  // The two views differ in the panel, so a hidden one comes back to show the change.
  useTabStore.getState().setPanelOpen(true);
}

/** Editing the layout by hand (keys and panel dragging) is hidden in Simple Mode. */
export const manualEditingEnabled = (mode: UiMode): boolean => mode === 'advanced';

/** The sun path is an engineering aid: Simple neither draws it nor offers its switch. */
export const sunPathVisible = (mode: UiMode, switchedOn: boolean): boolean => mode === 'advanced' && switchedOn;

/** Moving, rotating and deleting panels belong to Manual Studio; other tabs only look at the roof. */
export const canEditByHand = (): boolean =>
  manualEditingEnabled(usePreferencesStore.getState().uiMode) && useTabStore.getState().tab === 'manual';

// A placing tool left on would keep adding panels from another tab's clicks.
useTabStore.subscribe((state, previous) => {
  if (previous.tab !== 'manual' || state.tab === 'manual') return;
  if (useSolarStore.getState().placementMode !== 'select') useSolarStore.getState().setPlacementMode('select');
});
