import { CashFlowYear, CostLine, FinancialResult, PanelType, FinancialCustomInputs } from '../types';
import { SIMULATION_ASSUMPTIONS } from '../config/assumptions';
import { formatCurrency } from '../utils/currency';
import { monthlyEnergyCharge } from './tariff';

/**
 * Computes deterministic financial metrics including system capital cost,
 * annual electricity bill savings, payback period, and 20-year net cash return.
 * Supports configurable tariffs, custom turnkey costs, and multi-currency (USD / BDT).
 */
export function calculateFinancials(
  installedCapacityKW: number,
  panelCount: number,
  panelType: PanelType,
  annualGenerationKWh: number,
  annualConsumptionKWh: number,
  customInputs?: FinancialCustomInputs
): FinancialResult {
  const currency = customInputs?.currency || 'USD';
  const isBDT = currency === 'BDT';

  const defaultTariff = isBDT
    ? SIMULATION_ASSUMPTIONS.bangladeshDefaultTariffBDT
    : SIMULATION_ASSUMPTIONS.electricityPricePerKWh;
  const defaultCostPerKW = isBDT
    ? SIMULATION_ASSUMPTIONS.bangladeshCostPerKW_BDT
    : SIMULATION_ASSUMPTIONS.costPerKW;
  const defaultBaseCost = isBDT
    ? SIMULATION_ASSUMPTIONS.bangladeshBaseCostBDT
    : SIMULATION_ASSUMPTIONS.baseInstallationCost;

  // Bangladesh without a typed price: BERC residential slabs with monthly net metering
  const useSlabs = isBDT && customInputs?.customElectricityTariff === undefined;
  const tariff = customInputs?.customElectricityTariff ?? defaultTariff;
  const costPerKW = customInputs?.customCostPerKW ?? defaultCostPerKW;
  const baseInstallationCost = customInputs?.customBaseCost ?? defaultBaseCost;
  const exportCreditRatio = customInputs?.customExportCreditRatio ?? 0.5;

  if (panelCount === 0 || installedCapacityKW <= 0) {
    return {
      totalSystemCost: 0,
      baseInstallationCost: 0,
      equipmentCost: 0,
      annualSavings: 0,
      annualSavingsUSD: 0,
      paybackYears: null,
      twentyYearNetSavings: 0,
      twentyYearNetSavingsUSD: 0,
      roiPercent: 0,
      currency,
      annualSavingsFormatted: formatCurrency(0, currency),
      totalSystemCostFormatted: formatCurrency(0, currency),
      tariffPerKWh: tariff,
      exportCreditRatio,
    };
  }
  
  // Total turnkey system cost: base engineering/permitting + capacity rate
  const totalSystemCost = Math.round(
    baseInstallationCost + installedCapacityKW * costPerKW
  );

  // Equipment cost: panels + inverter/racking. Bangladesh uses local market prices, not dollars converted.
  const panelUnitCost = isBDT
    ? panelType.wattage * SIMULATION_ASSUMPTIONS.bangladeshPanelPricePerWattBDT
    : panelType.cost;
  const balanceCostPerKW = isBDT
    ? SIMULATION_ASSUMPTIONS.bangladeshInverterPerKW_BDT + SIMULATION_ASSUMPTIONS.bangladeshMountingPerKW_BDT
    : 450;
  const equipmentCost = Math.round(panelCount * panelUnitCost + installedCapacityKW * balanceCostPerKW);

  // Installer's parts list, only when the cost is the Bangladesh market price (a typed cost has no parts).
  // Mounting takes the rounding, so the lines add up to the total exactly.
  let costBreakdown: CostLine[] | undefined;
  if (isBDT && customInputs?.customCostPerKW === undefined && customInputs?.customBaseCost === undefined) {
    const A = SIMULATION_ASSUMPTIONS;
    const panelsAmount = Math.round(installedCapacityKW * 1000 * A.bangladeshPanelPricePerWattBDT);
    const inverterAmount = Math.round(installedCapacityKW * A.bangladeshInverterPerKW_BDT);
    costBreakdown = [
      { item: 'panels', quantity: panelCount, unitPrice: Math.round(panelsAmount / panelCount), amount: panelsAmount },
      { item: 'inverter', quantity: installedCapacityKW, unitPrice: A.bangladeshInverterPerKW_BDT, amount: inverterAmount },
      { item: 'mounting', quantity: installedCapacityKW, unitPrice: A.bangladeshMountingPerKW_BDT, amount: totalSystemCost - baseInstallationCost - panelsAmount - inverterAmount },
      { item: 'installation', quantity: 1, unitPrice: baseInstallationCost, amount: baseInstallationCost },
    ];
  }

  // Missing or non-positive tariff prevents misleading payback calculation (PRD & Rule 4.B)
  if (tariff <= 0 || costPerKW <= 0) {
    return {
      totalSystemCost,
      baseInstallationCost,
      equipmentCost,
      annualSavings: 0,
      annualSavingsUSD: 0,
      paybackYears: null,
      twentyYearNetSavings: -totalSystemCost,
      twentyYearNetSavingsUSD: -totalSystemCost,
      roiPercent: -100,
      currency,
      annualSavingsFormatted: formatCurrency(0, currency),
      totalSystemCostFormatted: formatCurrency(totalSystemCost, currency),
      tariffPerKWh: tariff,
    };
  }

  // Annual panel degradation rate: 0.5%/yr (crystalline silicon benchmark)
  const degradationRate = 0.005;

  // Slab model: each month the bill is charged on the net import; surplus earns the export price,
  // ৳10.50/kWh during the incentive and the export share of it afterwards.
  const monthlyUse = annualConsumptionKWh / 12;
  const monthlyGen = customInputs?.monthlyGenerationKWh?.length === 12
    && Math.abs(customInputs.monthlyGenerationKWh.reduce((a, b) => a + b, 0) - annualGenerationKWh) <= Math.max(1, annualGenerationKWh * 0.01)
    ? customInputs.monthlyGenerationKWh
    : new Array(12).fill(annualGenerationKWh / 12);
  const billBefore = monthlyEnergyCharge(monthlyUse);
  const exportPrice = SIMULATION_ASSUMPTIONS.bangladeshExportPriceBDT;
  const incentiveYears = SIMULATION_ASSUMPTIONS.bangladeshExportIncentiveYears;
  const slabSavings = (degradationFactor: number, year: number) => {
    const rate = year <= incentiveYears ? exportPrice : exportPrice * exportCreditRatio;
    return monthlyGen.reduce((sum, g) => {
      const gen = g * degradationFactor;
      return sum + billBefore - monthlyEnergyCharge(Math.max(0, monthlyUse - gen)) + Math.max(0, gen - monthlyUse) * rate;
    }, 0);
  };
  // Flat model: self-consumed generation offsets the tariff; surplus earns the export share of it
  const flatSavings = (degradationFactor: number) => {
    const gen = annualGenerationKWh * degradationFactor;
    return Math.min(gen, annualConsumptionKWh) * tariff + Math.max(0, gen - annualConsumptionKWh) * (tariff * exportCreditRatio);
  };
  const savingsInYear = (year: number) => {
    const factor = Math.pow(1 - degradationRate, year - 1);
    return useSlabs ? slabSavings(factor, year) : flatSavings(factor);
  };
  const shownTariff = useSlabs && monthlyUse > 0 ? Math.round((billBefore / monthlyUse) * 100) / 100 : tariff;

  const annualSavings = Math.round(savingsInYear(1));

  // Payback period in years: Only compute when savings are non-negligible
  const minThreshold = isBDT ? 500 : 50;
  let paybackYears: number | null = null;
  if (annualSavings > minThreshold) {
    paybackYears = Math.round((totalSystemCost / annualSavings) * 10) / 10;
  }

  // 20-Year cumulative lifecycle financial modeling:
  // - Annual panel degradation rate: 0.5%/yr (crystalline silicon benchmark)
  // - Annual operation & maintenance (O&M): 1% of initial CapEx per year
  // - Central inverter replacement at Year 10: 12% of initial CapEx
  const annualOMCost = Math.round(0.01 * totalSystemCost);
  const inverterReplacementCost = Math.round(0.12 * totalSystemCost);

  let cumulativeGrossSavings = 0;
  let cumulativeNetSavings = 0;
  const cashFlow: CashFlowYear[] = [];

  for (let year = 1; year <= 20; year++) {
    const yrGen = annualGenerationKWh * Math.pow(1 - degradationRate, year - 1);
    const yrGrossSavings = savingsInYear(year);

    cumulativeGrossSavings += yrGrossSavings;
    let yrNet = yrGrossSavings - annualOMCost;
    if (year === 10) {
      yrNet -= inverterReplacementCost;
    }
    cumulativeNetSavings += yrNet;
    cashFlow.push({
      year,
      generationKWh: Math.round(yrGen),
      savings: Math.round(yrGrossSavings),
      upkeep: annualOMCost + (year === 10 ? inverterReplacementCost : 0),
      cumulative: Math.round(cumulativeNetSavings - totalSystemCost),
    });
  }

  const twentyYearGrossSavings = Math.round(cumulativeGrossSavings);
  const twentyYearNetSavings = Math.round(cumulativeNetSavings - totalSystemCost);

  const roiPercent = totalSystemCost > 0
    ? Math.round((twentyYearNetSavings / totalSystemCost) * 100)
    : 0;

  return {
    totalSystemCost,
    baseInstallationCost,
    equipmentCost,
    annualSavings,
    annualSavingsUSD: annualSavings,
    paybackYears,
    twentyYearNetSavings,
    twentyYearNetSavingsUSD: twentyYearNetSavings,
    roiPercent,
    currency,
    annualSavingsFormatted: formatCurrency(annualSavings, currency),
    totalSystemCostFormatted: formatCurrency(totalSystemCost, currency),
    tariffPerKWh: shownTariff,
    exportCreditRatio,
    tariffModel: useSlabs ? 'slab' : 'flat',
    monthlyBillBefore: Math.round(useSlabs ? billBefore : monthlyUse * tariff),
    ...(useSlabs ? { exportRatePerKWh: exportPrice, exportIncentiveYears: incentiveYears } : {}),
    ...(costBreakdown ? { costBreakdown } : {}),
    annualOMCost,
    inverterReplacementCost,
    degradationRatePercent: 0.5,
    twentyYearGrossSavings,
    cashFlow,
  };
}
