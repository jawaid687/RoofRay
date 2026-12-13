import { create } from 'zustand';
import { TutorialSectionKey } from '../config/tutorialContent';

export type OnboardingStatus = 'completed' | 'dismissed';

export const ONBOARDING_KEY = 'roofray_onboarding';
export const START_CARD_STEP_COUNT = 3;
const TUTORIAL_SECTIONS: TutorialSectionKey[] = ['planner', 'manual', 'analytics', 'advisor', 'rationale'];
const getTutorialKey = (s: TutorialSectionKey) => `roofray_tutorial_${s}_completed`;
// Keys written by the earlier welcome dialog and tab guides: whoever has one is not a new user.
const EARLIER_ONBOARDING_KEYS = ['roofray_camera_guidance_dismissed', ...TUTORIAL_SECTIONS.map(getTutorialKey)];

function readStorage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function readOnboardingStatus(): OnboardingStatus | null {
  try {
    const value = readStorage()?.getItem(ONBOARDING_KEY);
    return value === 'completed' || value === 'dismissed' ? value : null;
  } catch {
    return null;
  }
}

/** True only for someone who has neither closed the start card nor used the earlier onboarding. */
export function shouldShowStartCard(): boolean {
  if (typeof window === 'undefined') return false;
  // With storage blocked nothing is known about earlier visits, so the card is shown and closing it
  // lasts only until the page is reloaded.
  const storage = readStorage();
  if (!storage) return true;
  try {
    return readOnboardingStatus() === null && !EARLIER_ONBOARDING_KEYS.some((key) => storage.getItem(key));
  } catch {
    return true;
  }
}

function writeStorage(key: string, value: string) {
  try {
    readStorage()?.setItem(key, value);
  } catch {
    // ignore
  }
}

interface GuidanceState {
  // Start card: the one first-run introduction
  isStartCardOpen: boolean;
  startCardStep: number;
  openStartCard: () => void;
  closeStartCard: (status: OnboardingStatus) => void;
  setStartCardStep: (step: number) => void;

  // Optional section guides, opened from Guide & Help
  activeTutorial: TutorialSectionKey | null;
  tutorialStepIndex: number;
  startSectionTutorial: (section: TutorialSectionKey) => void;
  nextTutorialStep: (totalSteps: number) => void;
  prevTutorialStep: () => void;
  skipTutorial: () => void;
  finishTutorial: () => void;

  // Guide & Help Modal
  isHelpModalOpen: boolean;
  openHelpModal: () => void;
  closeHelpModal: () => void;

  // Section Tab Navigation hook callback
  activeSectionTab: TutorialSectionKey;
  setActiveSectionTab: (tab: TutorialSectionKey) => void;

  // Query completion status
  isSectionCompleted: (section: TutorialSectionKey) => boolean;

  // Tab change trigger hook
  notifyTabChange: (newTab: TutorialSectionKey) => void;
}

export const useGuidanceStore = create<GuidanceState>((set, get) => {
  const endTutorial = () => {
    const current = get().activeTutorial;
    if (current) writeStorage(getTutorialKey(current), 'true');
    set({ activeTutorial: null, tutorialStepIndex: 0 });
  };

  return {
    isStartCardOpen: shouldShowStartCard(),
    startCardStep: 0,
    activeTutorial: null,
    tutorialStepIndex: 0,
    isHelpModalOpen: false,
    activeSectionTab: 'planner',

    openStartCard: () => {
      set({ isStartCardOpen: true, startCardStep: 0, activeTutorial: null, tutorialStepIndex: 0, isHelpModalOpen: false });
    },

    closeStartCard: (status) => {
      // Looking at the introduction again must not turn "completed" back into "dismissed".
      if (readOnboardingStatus() !== 'completed') writeStorage(ONBOARDING_KEY, status);
      set({ isStartCardOpen: false });
    },

    setStartCardStep: (step) => set({ startCardStep: Math.min(Math.max(step, 0), START_CARD_STEP_COUNT - 1) }),

    startSectionTutorial: (section) => {
      // A guide and the start card never share the screen.
      set({
        activeTutorial: section,
        tutorialStepIndex: 0,
        activeSectionTab: section,
        isHelpModalOpen: false,
        isStartCardOpen: false,
      });
    },

    nextTutorialStep: (totalSteps: number) => {
      const current = get().tutorialStepIndex;
      if (current + 1 < totalSteps) {
        set({ tutorialStepIndex: current + 1 });
      } else {
        get().finishTutorial();
      }
    },

    prevTutorialStep: () => {
      const current = get().tutorialStepIndex;
      if (current > 0) {
        set({ tutorialStepIndex: current - 1 });
      }
    },

    skipTutorial: endTutorial,
    finishTutorial: endTutorial,

    openHelpModal: () => set({ isHelpModalOpen: true }),
    closeHelpModal: () => set({ isHelpModalOpen: false }),

    setActiveSectionTab: (tab: TutorialSectionKey) => {
      set({ activeSectionTab: tab });
    },

    isSectionCompleted: (section: TutorialSectionKey) => {
      try {
        return !!readStorage()?.getItem(getTutorialKey(section));
      } catch {
        return false;
      }
    },

    // Guides never open on their own; leaving a section only closes the guide that belongs to it.
    notifyTabChange: (newTab: TutorialSectionKey) => {
      const { activeTutorial } = get();
      set(
        activeTutorial && activeTutorial !== newTab
          ? { activeSectionTab: newTab, activeTutorial: null, tutorialStepIndex: 0 }
          : { activeSectionTab: newTab }
      );
    },
  };
});
