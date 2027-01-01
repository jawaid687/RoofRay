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
