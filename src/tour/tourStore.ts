/** Lifecycle of the tour and its invitation. One tour at a time. */
import { create } from 'zustand';
import { readTourRecord, shouldInvite, writeTourStatus } from './tourStorage';

/** `main` is the first-run tour; `manual` is the optional Manual Studio walkthrough. */
export type TourId = 'main' | 'manual';

interface TourState {
  tour: TourId | null;
  index: number;
  /** Whether the first-run invitation is on offer. */
  invite: boolean;
  start: (tour: TourId) => void;
  next: (stepCount: number) => void;
  previous: () => void;
  /** The person ended the tour early: Skip, Close or Escape. */
  skip: () => void;
  /** The tour was torn down without the person choosing to end it. */
  interrupt: () => void;
  dismissInvite: () => void;
  /** The person reached a layout without the tour, so there is nothing left to invite them to. */
  completeInvite: () => void;
}

export const useTourStore = create<TourState>((set, get) => {
  // Only the main tour is remembered, and a replay never downgrades "completed" or reopens the question.
  const remember = (status: 'completed' | 'dismissed') => {
    if (readTourRecord()?.status !== 'completed') writeTourStatus(status);
  };
  const end = (status: 'completed' | 'dismissed') => {
    if (get().tour === 'main') remember(status);
    set({ tour: null, index: 0 });
  };

  return {
    tour: null,
    index: 0,
    invite: shouldInvite(),

    start: (tour) => {
      if (get().tour) return;
      const status = readTourRecord()?.status;
      if (tour === 'main' && status !== 'completed' && status !== 'dismissed') writeTourStatus('in_progress');
      set({ tour, index: 0, invite: false });
    },
    next: (stepCount) => {
      if (!get().tour) return;
      if (get().index + 1 >= stepCount) end('completed');
      else set({ index: get().index + 1 });
    },
    previous: () => set({ index: Math.max(0, get().index - 1) }),
    skip: () => end('dismissed'),
    interrupt: () => set({ tour: null, index: 0 }),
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
