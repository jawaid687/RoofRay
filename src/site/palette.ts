/** The site's materials. site.css carries the same values as custom properties. */
export const MATERIAL = {
  concrete: '#bcc3bf',
  concreteLit: '#d8ddd9',
  marble: '#f4f7f5',
  shade: '#17342f',
  lake: '#2d5d55',
  sun: '#ffc629',
  brick: '#9c3f2b',
  brickLit: '#b9543c',
} as const;

/** Straight blend of two #rrggbb colours. */
export function blend(from: string, to: string, share: number): string {
  const part = (c: string, i: number) => parseInt(c.slice(i, i + 2), 16);
  return '#' + [1, 3, 5].map((i) => Math.round(part(from, i) + (part(to, i) - part(from, i)) * share).toString(16).padStart(2, '0')).join('');
}
