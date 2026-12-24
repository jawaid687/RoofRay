import { create } from 'zustand';

/** How the workspace is presented. A view setting only: project data lives in the solar store. */
export type UiMode = 'simple' | 'advanced';

export type Theme = 'light' | 'dark';

export const UI_PREFERENCES_KEY = 'roofray_ui_preferences';

interface PreferenceStorage {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
}

interface PreferencesState {
  uiMode: UiMode;
  setUiMode: (mode: UiMode) => void;
  theme: Theme;
  toggleTheme: () => void;
}

const isUiMode = (value: unknown): value is UiMode => value === 'simple' || value === 'advanced';
const isTheme = (value: unknown): value is Theme => value === 'light' || value === 'dark';

function readSaved(storage: PreferenceStorage | null): { uiMode?: unknown; theme?: unknown } {
  try {
    return JSON.parse(storage?.getItem(UI_PREFERENCES_KEY) ?? 'null') ?? {};
  } catch {
    return {};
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
 * `?ui=simple|advanced` and `?theme=light|dark` set the view for this visit without overwriting the
 * saved choice (`?mode=` already means the heatmap mode). Blocked storage still switches for the visit.
 */
export function createPreferencesStore(storage: PreferenceStorage | null, search: string) {
  const url = new URLSearchParams(search);
  const saved = readSaved(storage);
  const pick = <T,>(valid: (v: unknown) => v is T, values: unknown[], fallback: T): T => values.find(valid) ?? fallback;
  // Only the preference being changed is written, so a URL override never becomes the saved choice.
  const save = (change: { uiMode?: UiMode; theme?: Theme }) => {
    try {
      storage?.setItem(UI_PREFERENCES_KEY, JSON.stringify({ ...readSaved(storage), ...change }));
    } catch {
      // The choice still applies until reload
    }
  };
  return create<PreferencesState>((set, get) => ({
    uiMode: pick(isUiMode, [url.get('ui'), saved.uiMode], 'simple'),
    setUiMode: (uiMode) => {
      set({ uiMode });
      save({ uiMode });
    },
    theme: pick(isTheme, [url.get('theme'), saved.theme], 'light'),
    toggleTheme: () => {
      const theme: Theme = get().theme === 'light' ? 'dark' : 'light';
      set({ theme });
      save({ theme });
    },
  }));
}

export const usePreferencesStore = createPreferencesStore(
  browserStorage(),
  typeof window === 'undefined' ? '' : window.location.search
);
