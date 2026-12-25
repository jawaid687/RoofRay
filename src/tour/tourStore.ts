/** Lifecycle of the tour and its invitation. One tour at a time. */
import { create } from 'zustand';
import { readSeenGuides, readTourRecord, shouldInvite, writeSeenGuides, writeTourStatus, type FirstUseGuide } from './tourStorage';

/** `main` is the first-run guide; `economics` covers prices, rates and Manual Studio; the others one each. */
export type TourId = 'main' | 'economics' | FirstUseGuide;

interface TourState {
  tour: TourId | null;
  index: number;
  /** The steps shown before this one, so Previous retraces the way even past a jump. */
  trail: readonly number[];
  /** Whether the first-run invitation is on offer. */
  invite: boolean;
  /** Tools already explained, so their guide does not start by itself again. */
  seen: readonly FirstUseGuide[];
  markSeen: (guide: FirstUseGuide) => void;
  start: (tour: TourId) => void;
  next: (stepCount: number) => void;
  goTo: (index: number) => void;
  previous: () => void;
  /** The person ended the tour where it offers to end. */
  finish: () => void;
  /** The person ended the tour early: Skip, Close or Escape. */
  skip: () => void;
  /** The tour was torn down without the person choosing to end it. */
  interrupt: () => void;
  dismissInvite: () => void;
  /** The person reached a layout without the tour, so there is nothing left to invite them to. */
  completeInvite: () => void;
}

const CLOSED = { tour: null, index: 0, trail: [] };

export const useTourStore = create<TourState>((set, get) => {
  // Only the main tour is remembered, and a replay never downgrades "completed" or reopens the question.
  const remember = (status: 'completed' | 'dismissed') => {
    if (readTourRecord()?.status !== 'completed') writeTourStatus(status);
  };
  const end = (status: 'completed' | 'dismissed') => {
    if (get().tour === 'main') remember(status);
    set(CLOSED);
  };

  return {
    ...CLOSED,
    invite: shouldInvite(),
    seen: readSeenGuides(),
    markSeen: (guide) => {
      if (get().seen.includes(guide)) return;
      const seen = [...get().seen, guide];
      set({ seen });
      writeSeenGuides(seen);
    },

    start: (tour) => {
      if (get().tour) return;
      const status = readTourRecord()?.status;
      if (tour === 'main' && status !== 'completed' && status !== 'dismissed') writeTourStatus('in_progress');
      set({ tour, index: 0, trail: [], invite: tour === 'main' ? false : get().invite });
    },
    next: (stepCount) => {
      if (!get().tour) return;
      if (get().index + 1 >= stepCount) end('completed');
      else get().goTo(get().index + 1);
    },
    goTo: (index) => {
      const { tour, index: from, trail } = get();
      if (tour) set({ index, trail: [...trail, from] });
    },
    previous: () => {
      const { trail } = get();
      set({ index: trail.at(-1) ?? 0, trail: trail.slice(0, -1) });
    },
    finish: () => end('completed'),
    skip: () => end('dismissed'),
    interrupt: () => set(CLOSED),
    dismissInvite: () => {
      remember('dismissed');
      set({ invite: false });
    },
    completeInvite: () => {
      if (!get().invite) return;
      remember('completed');
      set({ invite: false });
    },
  };
});
