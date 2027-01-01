/**
 * Presentation mapping for the Economics dashboard. Every figure comes from the financial and energy
 * results; nothing here models tariffs, degradation, upkeep or price changes.
 */
import { CurrencyCode, FinancialResult } from '../types';
import { formatCurrency } from './currency';

/** The span of the engine's lifetime figures, and the longest timeline drawn. */
export const LIFETIME_YEARS = 20;

/** Money with a leading minus sign for losses; a dash when there is no figure. */
export function formatMoney(amount: number | null | undefined, currency: CurrencyCode): string {
  if (typeof amount !== 'number' || !Number.isFinite(amount)) return '—';
  const text = formatCurrency(Math.abs(amount), currency);
  return amount < 0 && Math.round(amount) !== 0 ? `−${text}` : text;
}

/**
 * An average month's electricity bill before and after solar, from first-year savings. The bill before is
 * the engine's (slab tariff in Bangladesh); without it, the flat tariff times the use.
 */
export function monthlyBill(annualConsumptionKWh: number, tariffPerKWh: number, annualSavings: number, billBefore?: number) {
  const now = typeof billBefore === 'number' && Number.isFinite(billBefore) ? billBefore : Math.round((annualConsumptionKWh / 12) * tariffPerKWh);
  return { now, withSolar: Math.max(0, now - Math.round(annualSavings / 12)) };
}

/** The installation cost split into the fixed fee and the part that scales with system size. */
export function investmentBreakdown(financial: FinancialResult) {
  const { totalSystemCost: total, baseInstallationCost: base } = financial;
  if (!(total > 0) || !(base >= 0) || base > total) return null;
  return { total, base, capacity: total - base };
}

export interface PaybackTimeline {
  status: 'within' | 'beyond' | 'unavailable';
  /** Last year drawn. */
  horizon: number;
  breakEven: number | null;
  /** First-year savings repeated: the definition of simple payback, not a forecast. */
  points: { year: number; saved: number }[];
}

export function paybackTimeline(financial: FinancialResult): PaybackTimeline {
  const { totalSystemCost: cost, annualSavings: savings, paybackYears } = financial;
  if (paybackYears === null || !(cost > 0) || !(savings > 0)) {
    return { status: 'unavailable', horizon: 0, breakEven: null, points: [] };
  }
  const beyond = paybackYears > LIFETIME_YEARS;
  const horizon = beyond ? LIFETIME_YEARS : Math.min(LIFETIME_YEARS, Math.max(5, Math.ceil(paybackYears * 1.6)));
  const points = Array.from({ length: horizon + 1 }, (_, year) => ({ year, saved: savings * year }));
  return { status: beyond ? 'beyond' : 'within', horizon, breakEven: beyond ? null : paybackYears, points };
}

/** The engine's 20-year totals, arranged so that gross − installation − upkeep = net. */
export function lifetimeBreakdown(financial: FinancialResult) {
  const { twentyYearGrossSavings: gross, twentyYearNetSavings: net, totalSystemCost: installation } = financial;
  if (typeof gross !== 'number' || !(installation > 0)) return null;
  return { gross, installation, upkeep: gross - installation - net, net };
}

export interface MonthEnergy {
  generation: number;
  consumption: number | null;
  /** generation − consumption: positive is a surplus, negative a shortfall. */
  difference: number | null;
}

/**
 * Twelve months of generation beside the entered monthly use. The Planner holds one monthly figure,
 * so every month is compared with that same figure; no seasonal demand is made up.
 */
export function monthlyEnergy(generation: number[] | undefined, monthlyUse: number): MonthEnergy[] | null {
  if (!generation || generation.length !== 12 || !generation.every((v) => Number.isFinite(v) && v >= 0)) return null;
  const consumption = Number.isFinite(monthlyUse) && monthlyUse > 0 ? monthlyUse : null;
  return generation.map((value) => ({
    generation: value,
    consumption,
    difference: consumption === null ? null : value - consumption,
  }));
}

export function chartMaximum(months: MonthEnergy[]): number {
  return Math.max(1, ...months.map((m) => Math.max(m.generation, m.consumption ?? 0)));
}

/** Replaces {name} placeholders in a translated string. */
export function fillText(text: string, values: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (match, key) => (key in values ? String(values[key]) : match));
}
