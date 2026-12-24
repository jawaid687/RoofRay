const BANGLA = '০১২৩৪৫৬৭৮৯';

/** Western digits to Bangla ones. Digits that belong to a name (CO2, H2O) stay as they are. */
export const toBanglaDigits = (text: string): string =>
  text.replace(/[A-Za-z]*\d+/g, (run) => (/^\d/.test(run) ? run.replace(/\d/g, (d) => BANGLA[Number(d)]) : run));

/**
 * Rewrites a piece of on-screen text in Bangla digits and remembers the original, so that English
 * can be put back. A value written since the last rewrite counts as a new original.
 */
export function createDigitSwapper<K extends object>() {
  const swapped = new WeakMap<K, { original: string; shown: string }>();
  return {
    toBangla(key: K, value: string, write: (text: string) => void) {
      if (swapped.get(key)?.shown === value) return;
      const shown = toBanglaDigits(value);
      if (shown === value) return void swapped.delete(key);
      swapped.set(key, { original: value, shown });
      write(shown);
    },
    restore(key: K, value: string, write: (text: string) => void) {
      const record = swapped.get(key);
      if (record?.shown === value) write(record.original);
      swapped.delete(key);
    },
  };
}
