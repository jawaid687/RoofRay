import { SIMULATION_ASSUMPTIONS } from '../config/assumptions';

/** One month's energy charge in taka, VAT included, under the BERC residential slabs. */
export function monthlyEnergyCharge(kwh: number, tariff = SIMULATION_ASSUMPTIONS.bangladeshResidentialTariff): number {
  if (!(kwh > 0)) return 0;
  let charge = 0;
  if (kwh <= tariff.lifelineMaxKWh) {
    charge = kwh * tariff.lifelineRateBDT;
  } else {
    let from = 0;
    for (const slab of tariff.slabs) {
      if (kwh <= from) break;
      charge += (Math.min(kwh, slab.upToKWh) - from) * slab.rateBDT;
      from = slab.upToKWh;
    }
  }
  return charge * (1 + tariff.vatRate);
}

/**
 * Monthly units (kWh) whose energy charge, VAT included, matches a bill in taka: the inverse of
 * monthlyEnergyCharge. The charge only ever rises with use, so a bisection finds it. Demand charge
 * and meter rent are not in the model, so a bill that includes them reads slightly high.
 */
export function unitsForMonthlyBill(billBDT: number, tariff = SIMULATION_ASSUMPTIONS.bangladeshResidentialTariff): number | null {
  if (!(billBDT > 0)) return null;
  let lo = 0;
  let hi = 100000;
  if (monthlyEnergyCharge(hi, tariff) < billBDT) return hi;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (monthlyEnergyCharge(mid, tariff) < billBDT) lo = mid; else hi = mid;
  }
  return Math.round(hi);
}
