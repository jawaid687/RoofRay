/**
 * P2.5: the Economics dashboard only re-arranges the financial and energy results. These checks hold
 * the mapping to the engine's own figures; the rendered page is covered by the browser check.
 */
import * as fs from 'fs';
import * as path from 'path';
import { translations } from '../src/i18n/translations';
import { calculateFinancials } from '../src/calculations/financial';
import {
  chartMaximum,
  fillText,
  formatMoney,
  investmentBreakdown,
  lifetimeBreakdown,
  monthlyEnergy,
  paybackTimeline,
} from '../src/utils/economicsView';
import type { CurrencyCode, FinancialResult, PanelType } from '../src/types';

function leafKeys(value: unknown, key = ''): [string, string][] {
  if (typeof value === 'string') return [[key, value]];
  return Object.entries(value as Record<string, unknown>).flatMap(([k, v]) => leafKeys(v, key ? `${key}.${k}` : k));
}

export function runEconomicsTests() {
  console.log('💰 Starting P2.5 Economics Dashboard Tests...\n');

  let passed = 0;
  let failed = 0;
  function assert(condition: boolean, testName: string) {
    if (condition) {
      passed++;
      console.log(`  ✅ ${testName}`);
    } else {
      failed++;
      console.log(`  ❌ ${testName}`);
    }
  }

  // Formatting
  assert(formatMoney(1234567, 'BDT') === '৳12,34,567', 'Taka uses the existing lakh grouping');
  assert(formatMoney(1234567, 'USD') === '$1,234,567', 'Dollars use the existing grouping');
  assert(formatMoney(-2500, 'USD') === '−$2,500' && formatMoney(-2500, 'BDT') === '−৳2,500', 'Losses lead with a minus sign');
  assert(formatMoney(0, 'USD') === '$0' && formatMoney(-0.2, 'USD') === '$0', 'Zero has no sign');
  assert(formatMoney(99.6, 'USD') === '$100', 'Amounts are rounded as before');
  assert(
    formatMoney(undefined, 'USD') === '—' && formatMoney(NaN, 'BDT') === '—' && formatMoney(Infinity, 'USD') === '—',
    'A missing figure shows a dash, not zero'
  );
  assert(fillText('{a} of {b}', { a: 1 }) === '1 of {b}', 'Unknown placeholders are left in place');

  // Against the engine
  const panel = { cost: 180 } as PanelType;
  const engine = (currency: CurrencyCode, tariff?: number, generation = 9000, consumption = 11400) =>
    calculateFinancials(6.3, 14, panel, generation, consumption, { currency, customElectricityTariff: tariff });

  for (const currency of ['USD', 'BDT'] as CurrencyCode[]) {
    const result = engine(currency);
    const investment = investmentBreakdown(result)!;
    assert(
      investment.total === result.totalSystemCost && investment.base + investment.capacity === investment.total,
      `${currency}: the cost breakdown adds up to the installation cost`
    );
    const lifetime = lifetimeBreakdown(result)!;
    assert(
      lifetime.gross === result.twentyYearGrossSavings &&
        lifetime.net === result.twentyYearNetSavings &&
        lifetime.gross - lifetime.installation - lifetime.upkeep === lifetime.net,
      `${currency}: gross savings less installation and upkeep equals the engine's net benefit`
    );
    assert(
      Math.abs(lifetime.upkeep - (20 * result.annualOMCost! + result.inverterReplacementCost!)) <= 2,
      `${currency}: upkeep is the engine's maintenance plus one inverter, within rounding`
    );
    const timeline = paybackTimeline(result);
    assert(
      timeline.status === 'within' && timeline.breakEven === result.paybackYears,
      `${currency}: the break-even marker is the engine's payback period`
    );
    assert(
      timeline.points[0].saved === 0 &&
        timeline.points.every((p) => p.saved === result.annualSavings * p.year) &&
        timeline.horizon <= 20 &&
        timeline.horizon >= result.paybackYears!,
      `${currency}: the timeline repeats first-year savings and reaches break-even within 20 years`
    );
  }

  // Missing, zero and negative
  const none = calculateFinancials(0, 0, panel, 0, 11400);
  assert(
    investmentBreakdown(none) === null && lifetimeBreakdown(none) === null && paybackTimeline(none).status === 'unavailable',
    'With no panels there is nothing to chart'
  );
  const free = engine('USD', 0);
  assert(paybackTimeline(free).status === 'unavailable' && lifetimeBreakdown(free) === null, 'A zero tariff gives no payback and no 20-year figures');
  const slow = engine('USD', 0.02);
  assert(
    slow.paybackYears! > 20 && paybackTimeline(slow).status === 'beyond' && paybackTimeline(slow).breakEven === null,
    'A payback over 20 years is shown as not reached, with no break-even marker'
  );
  assert(lifetimeBreakdown(slow)!.net < 0, 'A loss over 20 years stays negative');
  const custom = { ...engine('USD'), paybackYears: null } as FinancialResult;
  assert(paybackTimeline(custom).points.length === 0, 'No payback from the engine means no invented series');

  // Monthly
  const generation = [500, 600, 800, 900, 1000, 950, 900, 880, 800, 700, 550, 480];
  const months = monthlyEnergy(generation, 750)!;
  assert(months.length === 12 && months.every((m, i) => m.generation === generation[i]), 'Each month keeps its own generation, in order');
  assert(months.every((m) => m.consumption === 750), 'Use is the entered monthly figure, with no made-up seasons');
  assert(months[0].difference === -250 && months[4].difference === 250, 'Shortfall is negative and surplus positive');
  assert(chartMaximum(months) === 1000 && chartMaximum(monthlyEnergy(generation, 2000)!) === 2000, 'The chart scales to the larger series');
  for (const use of [0, -5, NaN]) {
    const only = monthlyEnergy(generation, use)!;
    assert(only.every((m) => m.consumption === null && m.difference === null), `Monthly use of ${use} shows generation only`);
  }
  assert(
    monthlyEnergy(undefined, 750) === null && monthlyEnergy([1, 2], 750) === null && monthlyEnergy([...generation.slice(1), NaN], 750) === null,
    'Missing or incomplete monthly generation is not charted'
  );
  assert(chartMaximum(monthlyEnergy(new Array(12).fill(0), 0)!) === 1, 'All-zero months do not divide by zero');

  // Languages
  const en = leafKeys(translations.en.economics);
  const bn = new Map(leafKeys(translations.bn.economics));
  assert(en.length === bn.size && en.every(([k]) => bn.has(k)), 'English and Bangla have the same economics strings');
  assert(en.every(([, v]) => v.length > 0) && [...bn.values()].every((v) => /[ঀ-৿]/.test(v)), 'Every economics string is filled in, and the Bangla ones are Bangla');
  const placeholders = (v: string) => (v.match(/\{\w+\}/g) ?? []).sort().join();
  assert(en.every(([k, v]) => placeholders(v) === placeholders(bn.get(k)!)), 'Placeholders match between languages');
  assert(translations.en.economics.months.length === 12 && translations.bn.economics.monthsShort.length === 12, 'Both languages name twelve months');

  // Responsive and engine-only rendering
  const read = (file: string) => fs.readFileSync(path.resolve('src/components', file), 'utf-8');
  const monthly = read('economics/MonthlyEnergyChart.tsx');
  const payback = read('economics/PaybackChart.tsx');
  const page = read('panels/FinancialSummary.tsx');
  assert(monthly.includes('flex-1 min-w-0') && !/w-\[\d{3,}px\]|min-w-\[\d{3,}px\]/.test(monthly + payback + page), 'Charts flex to their column with no fixed widths');
  assert(!/calculateFinancials|Math\.pow|degradationRate\s*=/.test(monthly + payback + page), 'The dashboard does not recompute the financial model');

  // Bill before and after (owner, 2027-01-02): two big numbers side by side, almost no text.
  const billBlock = page.slice(page.indexOf('data-testid="monthly-bill"'), page.indexOf('data-testid="system-summary"'));
  assert(billBlock.includes('data-testid="bill-now"') && billBlock.includes('data-testid="bill-with-solar"') && (billBlock.match(/text-3xl/g) ?? []).length === 2,
    'The bill shows "now" and "with solar" as two equally big numbers');
  assert(!/<p[\s>]/.test(billBlock) && billBlock.includes('title={'), 'The bill has no note line; the basis of the estimate is its tooltip');
  for (const lang of ['en', 'bn'] as const) {
    const e = translations[lang].economics;
    const words = [e.billTitle, e.billNow, e.billWithSolar].join(' ').split(/\s+/).length;
    assert(words <= 6 && !/[()]/.test(e.billNow + e.billWithSolar), `${lang}: the bill labels are a few words, with no bracketed asides`);
  }

  console.log(`\n💰 Economics tests: ${passed} passed, ${failed} failed\n`);
  return { passed, failed };
}
