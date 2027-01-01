import type { CurrencyCode } from '../types';
import type { TranslationSchema } from '../i18n/translations';
import { formatCurrency } from './currency';
import { toBanglaDigits } from './digits';
import { fillText } from './economicsView';

export interface ShareFigures {
  building: string;
  city: string;
  kw: number;
  panels: number;
  cost: number;
  monthlySaving: number;
  paybackYears: number | null;
  currency?: CurrencyCode;
}

/** A few lines a family can read in a chat: size, cost, monthly saving, payback, then the plan link. */
export function whatsappSummary(t: TranslationSchema, f: ShareFigures, link: string): string {
  const currency = f.currency ?? 'BDT';
  const text = fillText(t.quote.waSummary, {
    building: f.building,
    city: f.city,
    kw: Math.round(f.kw * 10) / 10,
    panels: f.panels,
    cost: formatCurrency(f.cost, currency),
    saving: formatCurrency(f.monthlySaving, currency),
    years: f.paybackYears ?? '—',
  });
  // Bangla digits in the message, but never inside the link, which must stay a working address.
  const bangla = /[\u0980-\u09FF]/.test(t.quote.waSummary);
  return `${bangla ? toBanglaDigits(text) : text}\n${link}`;
}

export function whatsappShareUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

/** Money as a voice should say it: the number, then the word for the currency. */
function spokenMoney(t: TranslationSchema, amount: number, currency: CurrencyCode): string {
  const n = Math.round(amount).toLocaleString(currency === 'BDT' ? 'en-IN' : 'en-US');
  return `${n} ${currency === 'BDT' ? t.listen.taka : t.listen.dollars}`;
}

/** One or two sentences for the browser's speech voice: no symbols, units in words. */
export function spokenSummary(t: TranslationSchema, f: ShareFigures): string {
  const currency = f.currency ?? 'BDT';
  const text = fillText(f.paybackYears !== null ? t.listen.summary : t.listen.summaryNoPayback, {
    kw: Math.round(f.kw * 10) / 10,
    cost: spokenMoney(t, f.cost, currency),
    saving: spokenMoney(t, f.monthlySaving, currency),
    years: f.paybackYears ?? '',
  });
  return /[\u0980-\u09FF]/.test(t.listen.summary) ? toBanglaDigits(text) : text;
}
