/** One meaning per colour: the 3D roof, its key and the Why Plan bar all read from here. */
export const ROOF_COLORS = {
  excellent: '#1faa4b',
  good: '#ffd21f',
  low: '#e53935',
  blocked: '#6b7280',
} as const;

/** The scale never starts above this share, so panels that are all close to the best stay green. */
const SCALE_START_CEILING = 0.9;

/** Where the colour scale starts (red): the lowest share on this roof. */
export function scaleStart(shares: readonly number[]): number {
  return shares.reduce((low, share) => Math.min(low, share), SCALE_START_CEILING);
}

/** A share of the best (0..1) as a colour blended red → yellow → green between `start` and 100%. */
export function shareColour(share: number, start: number): string {
  const t = Math.max(0, Math.min(1, (share - start) / (1 - start || 1)));
  const [from, to, x] = t < 0.5 ? [ROOF_COLORS.low, ROOF_COLORS.good, t * 2] : [ROOF_COLORS.good, ROOF_COLORS.excellent, t * 2 - 1];
  return '#' + [1, 3, 5]
    .map((i) => {
      const a = parseInt(from.slice(i, i + 2), 16);
      const b = parseInt(to.slice(i, i + 2), 16);
      return Math.round(a + (b - a) * x).toString(16).padStart(2, '0');
    })
    .join('');
}
