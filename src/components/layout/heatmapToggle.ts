import type { HeatmapMode } from '../../types';

/**
 * The quick heatmap button in the viewport switches between Live and the last static view the user
 * chose (Annual or Monthly), so pressing it twice returns to the same view and never drops Monthly
 * silently. The full three-way switch stays in the planner's location card.
 */
export function nextQuickHeatmapMode(current: HeatmapMode, lastStatic: Exclude<HeatmapMode, 'live'>): HeatmapMode {
  return current === 'live' ? lastStatic : 'live';
}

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
