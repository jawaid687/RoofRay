/**
 * What is remembered about the product tour: one versioned record, kept apart from project data.
 * The app has no accounts, so the record belongs to the browser.
 */
export const TOUR_KEY = 'roofray_tour';

/**
 * Raise this only when the tour changes so much that people who already saw it should be offered it
 * again. Editing copy or steps does not need it.
 */
export const TOUR_VERSION = 1;

/** "Not started" is the absence of a record. */
export type TourStatus = 'in_progress' | 'completed' | 'dismissed';
export interface TourRecord {
  version: number;
  status: TourStatus;
}

/** Keys written by the earlier welcome dialog, start card and guides: whoever has one is not new. */
export const LEGACY_KEYS = [
  'roofray_onboarding',
  'roofray_camera_guidance_dismissed',
  ...['planner', 'manual', 'analytics', 'advisor', 'rationale'].map((s) => `roofray_tutorial_${s}_completed`),
];

/** Guides that start by themselves the first time their tool is opened. */
export const FIRST_USE_GUIDES = ['prices', 'manual'] as const;
export type FirstUseGuide = (typeof FIRST_USE_GUIDES)[number];
export const SEEN_KEY = 'roofray_tour_seen';

function storage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function readTourRecord(): TourRecord | null {
  try {
    const value = JSON.parse(storage()?.getItem(TOUR_KEY) ?? 'null');
    const known = ['in_progress', 'completed', 'dismissed'].includes(value?.status);
    return known && typeof value.version === 'number' ? { version: value.version, status: value.status } : null;
  } catch {
    return null;
  }
}

export function writeTourStatus(status: TourStatus): void {
  try {
    storage()?.setItem(TOUR_KEY, JSON.stringify({ version: TOUR_VERSION, status }));
  } catch {
    // Storage blocked or full: the store remembers for this visit.
  }
}

/** True for a new visitor, or one whose tour was cut off (refresh, navigation) before they ended it. */
export function shouldInvite(): boolean {
  if (typeof window === 'undefined') return false;
  const record = readTourRecord();
  if (record) return record.version < TOUR_VERSION || record.status === 'in_progress';
  try {
    return !LEGACY_KEYS.some((key) => storage()?.getItem(key));
  } catch {
    return true;
  }
}

export function readSeenGuides(): FirstUseGuide[] {
  try {
    const saved: unknown = JSON.parse(storage()?.getItem(SEEN_KEY) ?? '[]');
    return Array.isArray(saved) ? FIRST_USE_GUIDES.filter((guide) => saved.includes(guide)) : [];
  } catch {
    return [];
  }
}

export function writeSeenGuides(guides: readonly FirstUseGuide[]): void {
  try {
    storage()?.setItem(SEEN_KEY, JSON.stringify(guides));
  } catch {
    // Storage blocked or full: the store remembers for this visit.
  }
}
