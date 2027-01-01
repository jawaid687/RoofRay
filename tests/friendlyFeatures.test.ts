import { readFileSync } from 'node:fs';
import { monthlyEnergyCharge, unitsForMonthlyBill } from '../src/calculations/tariff';
import { translations } from '../src/i18n/translations';

/** User-friendly features approved by the owner on 2027-01-01 (bill in taka; WhatsApp, Listen and three sizes later removed). */
export async function runFriendlyFeaturesTests() {
  console.log('🤝 Starting User-Friendly Features Test Suite...\n');
  let passed = 0;
  let failed = 0;
  const assert = (ok: boolean, name: string, detail?: string) => {
    if (ok) { console.log(`  ✅ PASS: ${name}`); passed++; }
    else { console.error(`  ❌ FAIL: ${name}${detail ? ` (${detail})` : ''}`); failed++; }
  };
  const read = (p: string) => readFileSync(p, 'utf8');
  const en = translations.en as any;
  const bn = translations.bn as any;

  // 1. Bill in taka → units, the inverse of the BERC slab charge
  for (const kwh of [40, 120, 250, 350, 500, 800, 2400]) {
    const back = unitsForMonthlyBill(monthlyEnergyCharge(kwh));
    assert(back !== null && Math.abs(back - kwh) <= 1, `Bill: ৳ bill for ${kwh} kWh converts back to ${kwh} kWh`, String(back));
  }
  assert(unitsForMonthlyBill(0) === null && unitsForMonthlyBill(-5) === null && unitsForMonthlyBill(NaN) === null,
    'Bill: an empty or negative bill gives no units');
  const a = unitsForMonthlyBill(2000)!, b = unitsForMonthlyBill(3000)!;
  assert(b > a, 'Bill: a higher bill means more units');
  const card = read('src/components/panels/EnergyDemandCard.tsx');
  assert(card.includes('unitsForMonthlyBill') && card.includes('data-testid="bill-input"'),
    'Bill: the usage step offers a taka bill field that converts with the slab tariff');
  assert(!!en.energyDemand.billMode && !!bn.energyDemand.billMode && !!en.energyDemand.unitsMode && !!bn.energyDemand.unitsMode,
    'Bill: the bill and units labels exist in English and Bangla');

  assert(card.includes('billError') && !!en.energyDemand.billError && !!bn.energyDemand.billError,
    'Bill: an out-of-range bill gets an error in taka, not in kWh');

  // WhatsApp, Listen and the three sizes were removed at the owner's request (2027-01-01)
  assert(!/WhatsAppShare|ListenButton|speechSynthesis|SizeOptions/.test(read('src/components/panels/FinancialSummary.tsx') + read('src/components/ui/SolarReportModal.tsx')),
    'Removed: no WhatsApp, Listen or size cards are left on screen');

  console.log(`\n📊 User-Friendly Features: ${passed} passed, ${failed} failed\n`);
  return { passed, failed };
}
