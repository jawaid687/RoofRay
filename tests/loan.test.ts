import { readFileSync } from 'node:fs';
import { SIMULATION_ASSUMPTIONS } from '../src/config/assumptions';
import { calculateLoan } from '../src/calculations/loan';
import { useSolarStore } from '../src/store/useSolarStore';
import { translations } from '../src/i18n/translations';

/** Feature 3 (owner-approved 2027-01-01): monthly loan payment next to monthly bill savings. */
export function runLoanTests() {
  console.log('🏦 Starting Loan Payment Test Suite...\n');
  let passed = 0;
  let failed = 0;
  const assert = (ok: boolean, name: string, detail?: string) => {
    if (ok) { console.log(`  ✅ PASS: ${name}`); passed++; }
    else { console.error(`  ❌ FAIL: ${name}${detail ? ` (${detail})` : ''}`); failed++; }
  };

  const A = SIMULATION_ASSUMPTIONS;
  assert(A.loanInterestRatePercent === 5.5 && A.loanTermYears === 5 && A.loanDownPaymentPercent === 0,
    'Loan: example terms are 5.5% a year, 5 years, no down payment');

  // Standard amortisation: ৳6,00,000 at 5.5% over 5 years is ৳11,460.6 a month
  const l = calculateLoan(600000, 120000, { ratePercent: 5.5, years: 5, downPaymentPercent: 0 })!;
  assert(Math.abs(l.monthlyPayment - 11461) <= 1, 'Loan: monthly payment follows the standard formula', String(l.monthlyPayment));
  assert(l.monthlySavings === 10000 && l.monthlyNet === l.monthlySavings - l.monthlyPayment, 'Loan: savings are first-year savings / 12, net is savings minus payment');
  assert(Math.abs(l.totalInterest - (l.monthlyPayment * 60 - 600000)) <= 60, 'Loan: total interest is payments minus principal', String(l.totalInterest));
  const zero = calculateLoan(600000, 120000, { ratePercent: 0, years: 5, downPaymentPercent: 0 })!;
  assert(zero.monthlyPayment === 10000 && zero.totalInterest === 0, 'Loan: 0% interest splits the cost evenly');
  const down = calculateLoan(600000, 120000, { ratePercent: 5.5, years: 5, downPaymentPercent: 20 })!;
  assert(down.downPayment === 120000 && down.principal === 480000, 'Loan: a down payment comes off the amount borrowed');
  assert(calculateLoan(0, 0, { ratePercent: 5.5, years: 5, downPaymentPercent: 0 }) === null, 'Loan: no system, no loan');
  assert(calculateLoan(600000, 120000, { ratePercent: 5.5, years: 0, downPaymentPercent: 0 }) === null, 'Loan: a zero-year term gives no figure');

  // The store computes it once, from the same cost and savings every screen reads
  const s = useSolarStore.getState();
  assert(typeof s.setLoanTerms === 'function' && s.loanTerms.ratePercent === 5.5, 'Store: loan terms start at the example terms');

  // Both languages, and the screen reads the store's figure
  for (const lang of ['en', 'bn'] as const) {
    const c = translations[lang].economics;
    assert([c.loanTitle, c.loanPayment, c.loanSavings, c.loanKeep, c.loanExtra, c.loanNote, c.loanRate, c.loanYears, c.loanDown].every((x) => typeof x === 'string' && x.length > 0),
      `Copy: loan text exists in ${lang}`);
  }
  const ui = readFileSync('src/components/panels/FinancialSummary.tsx', 'utf8');
  assert(/financial\.loan/.test(ui) && !/calculateLoan/.test(ui), 'UI: the card shows financial.loan and does not compute its own');

  console.log(`\n🏦 Loan tests: ${passed} passed, ${failed} failed\n`);
  return { passed, failed };
}
