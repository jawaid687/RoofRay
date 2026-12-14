/** Pure focus-trap helpers for dialogs. No DOM access, so they are unit-tested directly. */

/** Elements a keyboard user can reach with Tab. Disabled and tabindex="-1" elements are skipped. */
export const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

/**
 * Where Tab or Shift+Tab should move focus inside a dialog with `count` focusable elements.
 * `activeIndex` is the index of the focused element in that list, or -1 when focus is outside it.
 * Returns the index to focus, or null when the browser's own movement is fine.
 */
export function nextTrapIndex(count: number, activeIndex: number, shift: boolean): number | null {
  if (count <= 0) return null;
  if (activeIndex < 0) return shift ? count - 1 : 0;
  if (shift && activeIndex === 0) return count - 1;
  if (!shift && activeIndex === count - 1) return 0;
  return null;
}

/** A backdrop click closes the dialog only when the click landed on the backdrop itself. */
export function isBackdropClick(target: unknown, currentTarget: unknown): boolean {
  return target !== null && target === currentTarget;
}

export type DialogKeyAction = { type: 'close' } | { type: 'focus'; index: number } | { type: 'none' };

/** What a key press inside an open dialog should do. Pure, so Escape and Tab wrapping are unit-tested. */
export function onDialogKey(key: string, shiftKey: boolean, focusableCount: number, activeIndex: number): DialogKeyAction {
  if (key === 'Escape') return { type: 'close' };
  if (key !== 'Tab') return { type: 'none' };
  // With nothing focusable, Tab must not leave the dialog: park focus on the dialog itself (index -1).
  if (focusableCount <= 0) return { type: 'focus', index: -1 };
  const index = nextTrapIndex(focusableCount, activeIndex, shiftKey);
  return index === null ? { type: 'none' } : { type: 'focus', index };
}

/**
 * Whether the app-wide keyboard shortcuts (Delete, Q/E/T, R, H, Space, Ctrl+Z ...) may act on a key press.
 * They must not fire while a modal dialog is open or while the user types in a field.
 */
export function shouldHandleGlobalShortcut(
  target: { tagName?: string; isContentEditable?: boolean } | null,
  hasOpenModal: boolean,
): boolean {
  if (hasOpenModal) return false;
  if (!target) return true;
  if (target.isContentEditable) return false;
  return !['INPUT', 'SELECT', 'TEXTAREA'].includes((target.tagName ?? '').toUpperCase());
}
