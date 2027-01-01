/**
 * What the one-page report says. Every figure comes from the energy and financial results; this
 * only decides which message fits them and reads details off the placed panels.
 */
import { getYieldBasisNote } from '../calculations/yieldModel';
import type { CashFlowYear, EnergyResult, FinancialResult, LayoutStatus, PlacedPanel } from '../types';
import { monthlyBill } from './economicsView';

export interface ReportInput {
  energy: EnergyResult;
  financial: FinancialResult;
  panels: PlacedPanel[];
  layoutStatus: LayoutStatus;
  weatherFallback: string | undefined;
}

export type ReportStatus = 'no_plan' | 'no_yield' | 'no_price' | 'loss' | 'gain';
export type ReportNotice = 'outdated' | 'weatherLoading' | 'clearSky';

/** Three significant digits, for figures introduced with "about". */
export const aboutNumber = (value: number): number => (value ? Number(value.toPrecision(3)) : 0);

/** First year from which the running total, upkeep included, never drops below zero again. */
export function aheadYear(cashFlow: CashFlowYear[] | undefined): number | null {
  let year: number | null = null;
  for (let i = (cashFlow?.length ?? 0) - 1; i >= 0 && cashFlow![i].cumulative >= 0; i--) year = cashFlow![i].year;
  return year;
}

function reportStatus({ energy, financial }: ReportInput): ReportStatus {
  if (energy.panelCount === 0) return 'no_plan';
  if (energy.yieldBasis === 'unavailable' || (energy.panelsWithoutYieldEstimate ?? 0) > 0) return 'no_yield';
  if (!((financial.tariffPerKWh ?? 0) > 0) || !(financial.totalSystemCost > 0) || financial.cashFlow === undefined) return 'no_price';
  return financial.twentyYearNetSavings > 0 ? 'gain' : 'loss';
}

function reportNotice({ energy, layoutStatus, weatherFallback }: ReportInput): ReportNotice | null {
  if (layoutStatus === 'outdated' || layoutStatus === 'generating') return 'outdated';
  const basis = getYieldBasisNote(energy.yieldBasis, weatherFallback);
  if (basis === 'clearSkyLoading') return 'weatherLoading';
  return basis === 'weatherAdjusted' ? null : 'clearSky';
}

export function buildReportView(input: ReportInput) {
  const { energy, financial, panels } = input;
  const first = panels[0];
  const same = (read: (p: PlacedPanel) => number) => panels.every((p) => read(p) === read(first));
  const shortSide = (p: PlacedPanel) => Math.min(p.width, p.length);
  const longSide = (p: PlacedPanel) => Math.max(p.width, p.length);
  const known = panels.length > 0 && panels.every((p) => typeof p.annualKWh === 'number' && (p.unshadedAnnualKWh ?? 0) > 0);
  const sum = (read: (p: PlacedPanel) => number | undefined) => panels.reduce((total, p) => total + (read(p) ?? 0), 0);
  return {
    status: reportStatus(input),
    notice: reportNotice(input),
    net: financial.twentyYearNetSavings,
    cost: financial.totalSystemCost,
    bill: monthlyBill(energy.annualConsumptionKWh, financial.tariffPerKWh ?? 0, financial.annualSavings, financial.monthlyBillBefore),
    payback: financial.paybackYears,
    ahead: aheadYear(financial.cashFlow),
    wattage: first && same((p) => p.wattage) ? first.wattage : null,
    panelSize: first && same(shortSide) && same(longSide) ? ([shortSide(first), longSide(first)] as const) : null,
    tilt: first?.tiltDegrees ?? null,
    shadeLossPercent: known ? Math.max(0, Math.round((1 - sum((p) => p.annualKWh) / sum((p) => p.unshadedAnnualKWh)) * 100)) : null,
  };
}
export type ReportView = ReturnType<typeof buildReportView>;
