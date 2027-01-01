import { readFileSync } from 'node:fs';
import { SIMULATION_ASSUMPTIONS } from '../src/config/assumptions';
import { calculateBackup } from '../src/calculations/backup';
import { useSolarStore } from '../src/store/useSolarStore';
import { translations } from '../src/i18n/translations';

/** Feature 2 (owner-approved 2027-01-01): hours of backup during a power cut. No battery price. */
export function runBackupTests() {
  console.log('🔋 Starting Load-Shedding Backup Test Suite...\n');
  let passed = 0;
  let failed = 0;
  const assert = (ok: boolean, name: string, detail?: string) => {
    if (ok) { console.log(`  ✅ PASS: ${name}`); passed++; }
    else { console.error(`  ❌ FAIL: ${name}${detail ? ` (${detail})` : ''}`); failed++; }
  };
  const A = SIMULATION_ASSUMPTIONS;
  assert(A.backupBatteryKWh === 5 && A.backupUsableShare === 0.9 && A.backupInverterEfficiency === 0.95 && A.backupEssentialLoadW === 500,
    'Backup: example is a 5 kWh battery, 90% usable, 95% inverter, 500 W of essentials');

  const b = calculateBackup(3650, { batteryKWh: 5, essentialLoadW: 500 })!;
  assert(Math.abs(b.hours - 8.55) < 0.01, 'Backup: hours = battery × usable × inverter ÷ load', String(b.hours));
  assert(b.usableKWh === 4.5 && b.dailySolarKWh === 10, 'Backup: usable energy and an average day of solar');
  assert(b.refillsPerDay === 2.2, 'Backup: an average day refills the battery about 2.2 times', String(b.refillsPerDay));
  assert(calculateBackup(3650, { batteryKWh: 5, essentialLoadW: 0 }) === null, 'Backup: no load, no figure');
  assert(calculateBackup(3650, { batteryKWh: 0, essentialLoadW: 500 }) === null, 'Backup: no battery, no figure');
  assert(calculateBackup(0, { batteryKWh: 5, essentialLoadW: 500 }) === null, 'Backup: no solar, no figure');

  const s = useSolarStore.getState();
  assert(typeof s.setBackupSettings === 'function' && s.backupSettings.batteryKWh === 5, 'Store: backup settings start at the example');

  for (const lang of ['en', 'bn'] as const) {
    const c = translations[lang].economics;
    assert([c.backupTitle, c.backupHours, c.backupDetail, c.backupRefill, c.backupNote, c.backupSettings, c.backupBattery, c.backupLoad]
      .every((x) => typeof x === 'string' && x.length > 0), `Copy: backup text exists in ${lang}`);
    assert(!/৳|\$|price|cost|দাম/i.test(c.backupHours + c.backupDetail + c.backupRefill), `Copy: no battery price in ${lang}`);
    assert(/hybrid|হাইব্রিড/i.test(c.backupNote), `Copy: says a hybrid inverter and battery are needed (${lang})`);
  }
  const ui = readFileSync('src/components/panels/FinancialSummary.tsx', 'utf8');
  assert(/energy\.backup/.test(ui) && !/calculateBackup/.test(ui), 'UI: the card shows energy.backup and does not compute its own');

  console.log(`\n🔋 Backup tests: ${passed} passed, ${failed} failed\n`);
  return { passed, failed };
}
