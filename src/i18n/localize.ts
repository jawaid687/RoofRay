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
