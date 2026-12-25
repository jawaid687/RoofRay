import { usePreferencesStore, type Theme } from './usePreferencesStore';

/** Keeps the `dark` class on the root element in step with the saved theme. */
export function startTheme(root: HTMLElement) {
  const apply = (theme: Theme) => root.classList.toggle('dark', theme === 'dark');
  apply(usePreferencesStore.getState().theme);
  usePreferencesStore.subscribe((state) => apply(state.theme));
}
