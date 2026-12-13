/**
 * Which panel a finger tap has opened for inspection (view state only). Mouse users keep the hover
 * card, so nothing here is set from a mouse.
 */
import { create } from 'zustand';
import { useSolarStore } from '../store/useSolarStore';

interface PanelInspectState {
  panelId: string | null;
}

export const usePanelInspect = create<PanelInspectState>(() => ({ panelId: null }));

export function inspectPanel(panelId: string): void {
  useSolarStore.getState().setSelectedPanelIds([panelId]);
  usePanelInspect.setState({ panelId });
}

export function clearPanelSelection(): void {
  if (useSolarStore.getState().selectedPanelIds.length > 0) useSolarStore.getState().setSelectedPanelIds([]);
  usePanelInspect.setState({ panelId: null });
}

/**
 * With a card open, a tap on another building only puts the card away: selecting that building would
 * discard the layout the user was reading. Returns true when the tap was used up that way.
 */
export function dismissInspectedFirst(): boolean {
  const { panelId } = usePanelInspect.getState();
  if (!panelId || !useSolarStore.getState().selectedPanelIds.includes(panelId)) return false;
  clearPanelSelection();
  return true;
}
