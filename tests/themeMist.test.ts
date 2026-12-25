/** Morning mist theme: blended green/yellow/red roof data and the estimated monthly bill. */
import { getYieldShare } from '../src/three/panelYieldView';
import { ROOF_COLORS, shareColour, scaleStart } from '../src/utils/roofColors';
import { monthlyBill } from '../src/utils/economicsView';

export function runThemeMistTests() {
  let passed = 0;
  let failed = 0;
  const assert = (ok: boolean, name: string) => {
    if (ok) passed++;
    else failed++;
    console.log(`  ${ok ? '✅ PASS' : '❌ FAIL'}: ${name}`);
  };

  assert(shareColour(1, 0.8) === ROOF_COLORS.excellent, 'the best is green');
  assert(shareColour(0.9, 0.8) === ROOF_COLORS.good, 'halfway up the scale is yellow');
  assert(shareColour(0.8, 0.8) === ROOF_COLORS.low, 'the bottom of the scale is red');
  assert(new Set([0.85, 0.86, 0.87].map((s) => shareColour(s, 0.8))).size === 3, 'each percentage gets its own colour');
  assert(scaleStart([0.6, 0.99]) === 0.6, 'the scale starts at the lowest share on the roof');
  assert(scaleStart([0.98, 0.99]) === 0.9, 'near-equal panels do not turn red');
  assert(getYieldShare(45, 50) === 0.9 && getYieldShare(undefined, 50) === 0, 'panel share is measured against the best panel');

  const bill = monthlyBill(12000, 10, 90000);
  assert(bill.now === 10000 && bill.withSolar === 2500, 'bill is monthly use × tariff, less a twelfth of savings');
  assert(monthlyBill(1200, 10, 90000).withSolar === 0, 'bill with solar never goes below zero');

  console.log(`\nMorning Mist Tests: ${passed} passed, ${failed} failed.`);
  return { passed, failed };
}
