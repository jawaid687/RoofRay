import { getHouseNumber } from '../data/colony';
import { getRoofPlanes } from '../simulation/roofShape';
import type { Building } from '../types';
import { TranslationSchema, translations } from './translations';

type StoreMessageKey = keyof TranslationSchema['planner']['storeMessages'];

/** Values of the {placeholders} when `message` was written from `template`, otherwise null. */
function matchTemplate(template: string, message: string): Record<string, string> | null {
  const pattern = template
    .replace(/[.*+?^$()|[\]\\]/g, '\\$&')
    .replace(/\{(\w+)\}/g, '(?<$1>.+?)');
  const match = new RegExp(`^${pattern}$`).exec(message);
  return match ? { ...match.groups } : null;
}

/** The solar store writes its status messages in English. Show them in the active language. */
export function localizeStoreMessage(message: string, t: TranslationSchema): string {
  const english = translations.en.planner.storeMessages;
  for (const key of Object.keys(english) as StoreMessageKey[]) {
    const values = matchTemplate(english[key], message);
    if (values) {
      return t.planner.storeMessages[key].replace(/\{(\w+)\}/g, (_, name: string) => values[name]);
    }
  }
  return message;
}

/** A custom location is stored as "Custom (lat°, lon°)". */
export function localizeCity(city: string, t: TranslationSchema): string {
  return city.replace(/^Custom(?= \()/, t.planner.expert.customCity);
}

/** The colony's houses are numbered in the active language; the eight buildings have names in each language. */
export function localizeBuildingName(building: Building, t: TranslationSchema): string {
  const number = getHouseNumber(building);
  if (number === undefined) return t.colony.buildingNames[building.id] ?? building.name;
  return t.colony.house.replace('{n}', number.toLocaleString(t.colony.locale));
}

/** The kind of roof, with its slope. */
export function describeRoof(building: Building, t: TranslationSchema): string {
  const slopes = [...new Set(getRoofPlanes(building).map((p) => Math.round(p.tiltDeg)))].sort((a, b) => a - b);
  const name = t.colony.roofs[building.roofType];
  return slopes.length === 0 ? name : `${name}, ${slopes.map((s) => `${s.toLocaleString(t.colony.locale)}°`).join(' / ')}`;
}

/** Compass word for a slope's direction. */
export function describeDirection(azimuthDeg: number, t: TranslationSchema): string {
  return [t.report.northward, t.colony.east, t.report.south, t.colony.west][Math.round(azimuthDeg / 90) % 4];
}

/**
 * A Solar Buddy request the server refused, or that never reached it, in the active language.
 * `code` is the server's error code; neither it nor the status means a network failure.
 */
export function localizeAdvisorError(code: string | undefined, status: number | undefined, t: TranslationSchema): string {
  const errors = t.aiAdvisor.errors;
  if (code === 'DAILY_QUOTA_EXCEEDED') return errors.dailyLimit;
  if (code === 'RATE_LIMIT_EXCEEDED' || status === 429) return errors.busy;
  if (code === undefined && status === undefined) return errors.offline;
  return errors.failed;
}
