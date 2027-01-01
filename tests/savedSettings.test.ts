import { useSolarStore } from '../src/store/useSolarStore';
import { parseProjectDocument } from '../src/store/projectPersistence';
import { PANEL_TYPES } from '../src/data/panelTypes';
import { SIMULATION_ASSUMPTIONS as A } from '../src/config/assumptions';

/** Open item (2027-01-01): the loan and power-cut settings are saved with the project and come back with it. */
export function runSavedSettingsTests() {
  console.log('💾 Starting Saved Loan/Backup Settings Test Suite...\n');
  let passed = 0;
  let failed = 0;
  const assert = (ok: boolean, name: string, detail?: string) => {
    if (ok) { console.log(`  ✅ PASS: ${name}`); passed++; }
    else { console.error(`  ❌ FAIL: ${name}${detail ? ` (${detail})` : ''}`); failed++; }
  };
  const st = () => useSolarStore.getState();
  const ctx = { buildings: st().buildings, panelTypes: PANEL_TYPES };

  st().setLoanTerms({ ratePercent: 7, years: 8, downPaymentPercent: 20 });
  st().setBackupSettings({ batteryKWh: 10, essentialLoadW: 800 });
  const saved = st().exportProjectState();
  const doc = JSON.parse(saved);
  assert(doc.financialParams?.loan?.ratePercent === 7 && doc.financialParams?.loan?.years === 8 && doc.financialParams?.loan?.downPaymentPercent === 20,
    'Save: the loan terms are written with the project', JSON.stringify(doc.financialParams?.loan));
  assert(doc.financialParams?.backup?.batteryKWh === 10 && doc.financialParams?.backup?.essentialLoadW === 800,
    'Save: the battery and load are written with the project', JSON.stringify(doc.financialParams?.backup));

  st().setLoanTerms({ ratePercent: 3, years: 2, downPaymentPercent: 0 });
  st().setBackupSettings({ batteryKWh: 2, essentialLoadW: 100 });
  assert(st().importProjectState(saved), 'Open: the saved project is accepted');
  assert(st().loanTerms.ratePercent === 7 && st().loanTerms.years === 8 && st().loanTerms.downPaymentPercent === 20, 'Open: the loan terms come back');
  assert(st().backupSettings.batteryKWh === 10 && st().backupSettings.essentialLoadW === 800, 'Open: the battery and load come back');

  // A project saved before this change has none: the example values apply, not the last project's
  delete doc.financialParams.loan;
  delete doc.financialParams.backup;
  assert(st().importProjectState(JSON.stringify(doc)), 'Open: an older project without them is accepted');
  assert(st().loanTerms.ratePercent === A.loanInterestRatePercent && st().loanTerms.years === A.loanTermYears && st().backupSettings.batteryKWh === A.backupBatteryKWh,
    'Open: an older project gets the example loan and battery');

  // Bad values are ignored with a warning, never applied
  const bad = JSON.parse(saved);
  bad.financialParams.loan = { ratePercent: -4, years: 'x', downPaymentPercent: 500 };
  bad.financialParams.backup = { batteryKWh: Infinity, essentialLoadW: -1 };
  const parsed = parseProjectDocument(JSON.stringify(bad), ctx);
  assert(parsed.ok && parsed.project.financial.loan === null && parsed.project.financial.backup === null && parsed.warnings.length > 0,
    'Open: out-of-range loan or battery values are ignored with a warning');

  useSolarStore.setState(useSolarStore.getInitialState(), true);
  console.log(`\n💾 Saved settings tests: ${passed} passed, ${failed} failed\n`);
  return { passed, failed };
}
