import { readFileSync } from 'node:fs';
import { SIMULATION_ASSUMPTIONS } from '../src/config/assumptions';
import { calculateFinancials } from '../src/calculations/financial';
import { monthlyEnergyCharge } from '../src/calculations/tariff';
import { PANEL_TYPES } from '../src/data/panelTypes';
import { getDefaultFinancialParams } from '../src/utils/currency';

/**
 * Bangladesh prices (owner-approved 2027-01-01): BERC residential slabs from the June 2026 bill,
 * ৳10.50/kWh net-metering export to 28 Feb 2030, and Dhaka market installation prices.
 */
export function runBangladeshTariffTests() {
  console.log('💡 Starting Bangladesh Tariff & Market Price Test Suite...\n');
  let passed = 0;
  let failed = 0;
  const assert = (condition: boolean, name: string, detail?: string) => {
    if (condition) { console.log(`  ✅ PASS: ${name}`); passed++; }
    else { console.error(`  ❌ FAIL: ${name}${detail ? ` (${detail})` : ''}`); failed++; }
  };
  const near = (a: number, b: number, tol = 0.01) => Math.abs(a - b) <= tol;

  // Slab bill, energy charge with 5% VAT
  assert(near(monthlyEnergyCharge(40), 40 * 4.63 * 1.05), 'Tariff: 50 units or less are all at the lifeline rate', String(monthlyEnergyCharge(40)));
  assert(near(monthlyEnergyCharge(50), 50 * 4.63 * 1.05), 'Tariff: exactly 50 units is lifeline');
  assert(near(monthlyEnergyCharge(60), 60 * 5.26 * 1.05), 'Tariff: 60 units are all in the first slab');
  const at250 = (75 * 5.26 + 125 * 8.5 + 50 * 9.1) * 1.05;
  assert(near(monthlyEnergyCharge(250), at250), 'Tariff: 250 units climb through three slabs', `${monthlyEnergyCharge(250)} vs ${at250}`);
  const at700 = (75 * 5.26 + 125 * 8.5 + 100 * 9.1 + 100 * 9.62 + 200 * 15.01 + 100 * 17.35) * 1.05;
  assert(near(monthlyEnergyCharge(700), at700), 'Tariff: 700 units reach the top slab');
  assert(monthlyEnergyCharge(0) === 0 && monthlyEnergyCharge(-5) === 0, 'Tariff: no use, no energy charge');

  // Market prices, not dollars converted
  const bdt = getDefaultFinancialParams('BDT');
  assert(bdt.costPerKW === 54400 && bdt.baseInstallationCost === 40000, 'Prices: BDT defaults are ৳54,400/kW plus ৳40,000');
  const panel = PANEL_TYPES[0];
  const kw = (10 * panel.wattage) / 1000;
  const f = calculateFinancials(kw, 10, panel, 5000, 4800, { currency: 'BDT' });
  assert(f.totalSystemCost === Math.round(40000 + kw * 54400), 'Prices: total cost uses the BD turnkey rate', String(f.totalSystemCost));
  assert(f.equipmentCost === Math.round(10 * panel.wattage * 22 + kw * 32400), 'Prices: equipment uses ৳22/W panels and ৳32,400/kW inverter and mounting', String(f.equipmentCost));
  const financialSource = readFileSync('src/calculations/financial.ts', 'utf8');
  assert(!/usdToBdtExchangeRate/.test(financialSource), 'Prices: no BDT cost is a dollar price times the exchange rate');

  // Slab savings with monthly netting and the ৳10.50 export price
  const monthlyUse = 400;
  const gen = new Array(12).fill(300);
  gen[4] = 500; // a sunny month that exports 100 kWh
  const annualGen = gen.reduce((s, v) => s + v, 0);
  const r = calculateFinancials(kw, 10, panel, annualGen, monthlyUse * 12, { currency: 'BDT', monthlyGenerationKWh: gen });
  const before = monthlyEnergyCharge(monthlyUse);
  const expected = gen.reduce((s, g) => s + before - monthlyEnergyCharge(Math.max(0, monthlyUse - g)) + Math.max(0, g - monthlyUse) * 10.5, 0);
  assert(r.tariffModel === 'slab', 'Savings: BDT without a typed price uses the slab tariff');
  assert(Math.abs(r.annualSavings - Math.round(expected)) <= 1, 'Savings: bill before minus bill after, month by month, plus export at ৳10.50', `${r.annualSavings} vs ${Math.round(expected)}`);
  assert(r.monthlyBillBefore === Math.round(before), 'Savings: the bill before solar is the slab bill', String(r.monthlyBillBefore));
  assert(near(r.tariffPerKWh ?? 0, Math.round((before / monthlyUse) * 100) / 100), 'Savings: the shown price is the average slab price');
  assert(r.exportRatePerKWh === 10.5, 'Savings: export price is ৳10.50/kWh');
  // Year 4 onward the incentive ends; export falls back to the export share of ৳10.50
  const y3 = r.cashFlow![2].savings;
  const y4 = r.cashFlow![3].savings;
  assert(y4 < y3, 'Savings: export earns less once the incentive ends after year 3', `${y3} → ${y4}`);

  // A typed price keeps the flat model
  const flat = calculateFinancials(kw, 10, panel, annualGen, monthlyUse * 12, { currency: 'BDT', customElectricityTariff: 12, monthlyGenerationKWh: gen });
  assert(flat.tariffModel === 'flat' && flat.tariffPerKWh === 12, 'Flat: a typed price is used as a flat rate');
  // USD unchanged
  const usd = calculateFinancials(kw, 10, panel, annualGen, monthlyUse * 12, { currency: 'USD', monthlyGenerationKWh: gen });
  assert(usd.tariffModel === 'flat' && usd.tariffPerKWh === SIMULATION_ASSUMPTIONS.electricityPricePerKWh, 'Flat: USD keeps its flat rate');

  console.log(`\n💡 Bangladesh tariff tests: ${passed} passed, ${failed} failed\n`);
  return { passed, failed };
}
