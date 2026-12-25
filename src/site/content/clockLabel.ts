import type { Language } from '../../i18n/translations';

/** "2:30 pm" in English; in Bangla the part of the day comes first, as it is spoken. */
export function clockLabel(minutes: number, language: Language, short = false): string {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  const time = `${h % 12 || 12}${short && m === 0 ? '' : `:${String(m).padStart(2, '0')}`}`;
  if (language === 'en') return `${time} ${h < 12 ? 'am' : 'pm'}`;
  const part = h < 6 ? 'ভোর' : h < 12 ? 'সকাল' : h < 15 ? 'দুপুর' : h < 18 ? 'বিকেল' : 'সন্ধ্যা';
  return short ? `${time}টা` : `${part} ${time}`;
}
