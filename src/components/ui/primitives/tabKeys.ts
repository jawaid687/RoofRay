/**
 * Arrow-key movement in a horizontal tab list (WAI-ARIA tabs pattern). Pure, so it is unit-tested.
 * Returns the index of the tab to focus, or null when the key is not a tab-list key.
 * `current` is the focused tab's index, or -1 when focus is not on a tab.
 */
export function tabIndexForKey(key: string, current: number, count: number): number | null {
  if (count <= 0) return null;
  switch (key) {
    case 'ArrowRight':
      return current < 0 ? 0 : (current + 1) % count;
    case 'ArrowLeft':
      return current < 0 ? count - 1 : (current - 1 + count) % count;
    case 'Home':
      return 0;
    case 'End':
      return count - 1;
    default:
      return null;
  }
}
