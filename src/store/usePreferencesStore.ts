import { create } from 'zustand';

/** How the workspace is presented. A view setting only: project data lives in the solar store. */
export type UiMode = 'simple' | 'advanced';

export const UI_PREFERENCES_KEY = 'roofray_ui_preferences';

interface PreferenceStorage {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
}

interface PreferencesState {
  uiMode: UiMode;
  setUiMode: (mode: UiMode) => void;
}

const isUiMode = (value: unknown): value is UiMode => value === 'simple' || value === 'advanced';

function readMode(storage: PreferenceStorage | null): UiMode | null {
  try {
    const mode = JSON.parse(storage?.getItem(UI_PREFERENCES_KEY) ?? 'null')?.uiMode;
    return isUiMode(mode) ? mode : null;
  } catch {
    return null;
  }
}

function browserStorage(): PreferenceStorage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

/**
 * `?ui=simple|advanced` sets the view for this visit without overwriting the saved choice
 * (`?mode=` already means the heatmap mode). Blocked storage still switches for the visit.
 */
export function createPreferencesStore(storage: PreferenceStorage | null, search: string) {
  const fromUrl = new URLSearchParams(search).get('ui');
  return create<PreferencesState>((set) => ({
    uiMode: isUiMode(fromUrl) ? fromUrl : readMode(storage) ?? 'simple',
    setUiMode: (uiMode) => {
      set({ uiMode });
      try {
        storage?.setItem(UI_PREFERENCES_KEY, JSON.stringify({ uiMode }));
      } catch {
        // The choice still applies until reload
      }
    },
  }));
}

export const usePreferencesStore = createPreferencesStore(
  browserStorage(),
  typeof window === 'undefined' ? '' : window.location.search
);
