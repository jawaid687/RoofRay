/**
 * Whether a location and a building are settled. The app opens on Dhaka, so the location counts as
 * chosen from the start; the building stays blank until the person picks one.
 * A UI preference, kept apart from project data.
 */
import { create } from 'zustand';
import { useSolarStore } from './useSolarStore';

const KEY = 'roofray_plan_choices';
type Kind = 'location' | 'building';

function read(): Record<Kind, boolean> {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    return { location: true, building: saved.building === true };
  } catch {
    return { location: true, building: false };
  }
}

export const usePlanChoices = create<Record<Kind, boolean> & { choose: (kind: Kind) => void }>((set, get) => ({
  ...read(),
  choose: (kind) => {
    if (get()[kind]) return;
    set({ [kind]: true });
    try {
      localStorage.setItem(KEY, JSON.stringify({ location: get().location, building: get().building }));
    } catch {
      // Storage blocked: the choice lasts for this visit.
    }
  },
}));

// Links, the demo and the 3D view choose too.
useSolarStore.subscribe((state, previous) => {
  // The demo plans for the person, so both pickers fill as it starts.
  if (state.isDemoPlaying && !previous.isDemoPlaying) {
    usePlanChoices.getState().choose('location');
    usePlanChoices.getState().choose('building');
  }
  if (state.selectedBuildingId && state.selectedBuildingId !== previous.selectedBuildingId) usePlanChoices.getState().choose('building');
  if (state.location.city !== previous.location.city) usePlanChoices.getState().choose('location');
});

/** A layout on the roof means both were settled, however they got there. */
export function useChosen() {
  const location = usePlanChoices((s) => s.location);
  // A view reset drops the selection, so an earlier choice no longer counts.
  const selected = useSolarStore((s) => s.selectedBuildingId !== null);
  const building = usePlanChoices((s) => s.building) && selected;
  const planned = useSolarStore((s) => s.placedPanels.length > 0);
  return { location: location || planned, building: building || planned, ready: (location && building) || planned };
}
