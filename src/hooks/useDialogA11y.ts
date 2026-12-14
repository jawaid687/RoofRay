import { useEffect, useRef } from 'react';
import { FOCUSABLE_SELECTOR, onDialogKey } from './dialogFocus';

/**
 * Keyboard behaviour shared by every modal dialog.
 * While `isOpen`: focus moves into the dialog, Tab and Shift+Tab stay inside it, Escape calls
 * `onClose`. When it closes, focus returns to the element that opened it.
 * Attach the returned ref to the element that has role="dialog".
 */
export function useDialogA11y<T extends HTMLElement = HTMLDivElement>(isOpen: boolean, onClose: () => void) {
  const dialogRef = useRef<T>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const dialog = dialogRef.current;

    const focusables = () =>
      dialog ? Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)) : [];

    const first = focusables()[0];
    if (first) first.focus();
    else dialog?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (!dialog) return;
      const items = focusables();
      const action = onDialogKey(e.key, e.shiftKey, items.length, items.indexOf(document.activeElement as HTMLElement));
      if (action.type === 'none') return;
      e.preventDefault();
      if (action.type === 'close') {
        e.stopPropagation();
        onCloseRef.current();
      } else if (action.index < 0) {
        dialog.focus();
      } else {
        items[action.index].focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      if (opener && opener.isConnected) opener.focus();
    };
  }, [isOpen]);

  return dialogRef;
}
