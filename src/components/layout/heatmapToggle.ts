import type { HeatmapMode } from '../../types';

/** The static view to remember after the mode changes to `mode`. */
export function rememberStaticMode(
  mode: HeatmapMode,
  lastStatic: Exclude<HeatmapMode, 'live'>,
): Exclude<HeatmapMode, 'live'> {
  return mode === 'live' ? lastStatic : mode;
}

let lastStaticMode: Exclude<HeatmapMode, 'live'> = 'annual';

/** Remembers the last static view outside the components, which unmount when the sun controls close. */
export function trackStaticMode(mode: HeatmapMode): Exclude<HeatmapMode, 'live'> {
  lastStaticMode = rememberStaticMode(mode, lastStaticMode);
  return lastStaticMode;
}
