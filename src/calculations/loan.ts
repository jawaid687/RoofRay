import type { LoanResult, LoanTerms } from '../types';

/**
 * A fixed-rate loan for the installation, paid monthly, set against first-year bill savings.
 * Returns null when there is nothing to finance or the terms cannot give a figure.
 */
export function calculateLoan(totalSystemCost: number, annualSavings: number, terms: LoanTerms): LoanResult | null {
  const months = Math.round(terms.years * 12);
  if (!(totalSystemCost > 0) || !(months > 0) || !(terms.ratePercent >= 0)) return null;
  const downShare = Math.min(100, Math.max(0, terms.downPaymentPercent)) / 100;
  const downPayment = Math.round(totalSystemCost * downShare);
  const principal = totalSystemCost - downPayment;
  const r = terms.ratePercent / 100 / 12;
  const exact = principal <= 0 ? 0 : r === 0 ? principal / months : (principal * r) / (1 - Math.pow(1 + r, -months));
  const monthlyPayment = Math.round(exact);
  const monthlySavings = Math.round(annualSavings / 12);
  return {
    ...terms,
    principal,
    downPayment,
    monthlyPayment,
    monthlySavings,
    monthlyNet: monthlySavings - monthlyPayment,
    totalInterest: Math.max(0, Math.round(exact * months - principal)),
  };
}
