import { usePreferencesStore, type Theme } from './usePreferencesStore';

/** Keeps the `dark` class on the root element in step with the saved theme. */
export function startTheme(root: HTMLElement) {
  const apply = (theme: Theme) => {
    root.classList.toggle('dark', theme === 'dark');
    // The phone's browser bar
    root.ownerDocument?.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#121513' : '#ffffff');
  };
  apply(usePreferencesStore.getState().theme);
  usePreferencesStore.subscribe((state) => apply(state.theme));
}
