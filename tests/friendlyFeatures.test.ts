import { readFileSync } from 'node:fs';
import { monthlyEnergyCharge, unitsForMonthlyBill } from '../src/calculations/tariff';
import { translations } from '../src/i18n/translations';
import { cityDisplayName } from '../src/i18n/localize';
import { useSolarStore, __setAnalysisWorkerForTests } from '../src/store/useSolarStore';
import { spokenSummary, whatsappShareUrl, whatsappSummary } from '../src/utils/shareSummary';

/** User-friendly features approved by the owner on 2027-01-01 (1 bill in taka, 2 WhatsApp, 3 three sizes, 4 listen, 6 quick start). */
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

  // 2. WhatsApp share: a short summary plus the plan link, in the chosen language
  const figures = { building: 'Apex Lofts', city: 'Dhaka', kw: 10.4, panels: 26, cost: 605760, monthlySaving: 13618, paybackYears: 3.7 };
  const link = 'https://roofray.example/app#plan=abc';
  const enText = whatsappSummary(en, figures, link);
  assert(enText.includes('Apex Lofts') && enText.includes('10.4 kW') && enText.includes('26') && enText.includes('৳6,05,760')
    && enText.includes('৳13,618') && enText.includes('3.7') && enText.endsWith(link), 'WhatsApp: the English summary has size, cost, monthly saving, payback and the link', enText);
  const bnText = whatsappSummary(bn, { ...figures, building: 'এপেক্স লফটস', city: 'ঢাকা' }, link);
  assert(bnText.includes('১০.৪') && bnText.includes('৳৬,০৫,৭৬০') && bnText.endsWith(link), 'WhatsApp: the Bangla summary uses Bangla digits but keeps the link intact', bnText);
  assert(enText.split('\n').length <= 6, 'WhatsApp: the summary is at most six lines');
  assert(cityDisplayName('Dhaka', bn) === 'ঢাকা', 'WhatsApp: a preset city is named in Bangla');
  const url = whatsappShareUrl(enText);
  assert(url.startsWith('https://wa.me/?text=') && decodeURIComponent(url.slice(20)) === enText, 'WhatsApp: the share address is wa.me with the summary encoded');
  const share = read('src/components/ui/WhatsAppShare.tsx');
  assert(share.includes('data-testid="whatsapp-share"') && share.includes('noopener'), 'WhatsApp: the share button opens WhatsApp in a new tab safely');
  assert(read('src/components/ui/SolarReportModal.tsx').includes('<WhatsAppShare') && read('src/components/panels/FinancialSummary.tsx').includes('<WhatsAppShare'),
    'WhatsApp: the button is on the Economics tab and in the report');

  // 3. Three ready-made sizes, computed by the same optimiser and money model as a real layout
  {
    const st = () => useSolarStore.getState();
    __setAnalysisWorkerForTests(null);
    st().selectBuilding('bldg-3');
    st().setCityPreset('dhaka');
    await st().runAnalysisForSelectedBuilding();
    await st().generateSolarLayout();
    const options = st().buildSizeOptions();
    assert(options !== null && options.map((o) => o.id).join() === 'small,medium,full', 'Sizes: Small, Medium and Full roof are offered', JSON.stringify(options?.map((o) => o.id)));
    if (options) {
      assert(options[0].panels <= options[1].panels && options[1].panels <= options[2].panels, 'Sizes: they grow from Small to Full roof',
        options.map((o) => o.panels).join());
      assert(options[2].panels === st().maxPossiblePanels, 'Sizes: Full roof uses every usable panel position');
      assert(options.every((o) => o.cost > 0 && o.monthlySaving > 0 && o.kw > 0), 'Sizes: each has a size, a cost and a monthly saving');
      const full = options[2];
      st().setOptimizationMode(full.mode);
      await st().generateSolarLayout();
      assert(st().financialResult.totalSystemCost === full.cost && st().energyProfile.panelCount === full.panels,
        'Sizes: choosing Full roof gives the same cost and panels the card showed');
      const after = st().buildSizeOptions()!;
      assert(after.find((o) => o.current)?.id === 'full', 'Sizes: the size in use is marked');
    }
    // Later suites share this store: leave it as it started.
    useSolarStore.setState(useSolarStore.getInitialState(), true);
    const ui = read('src/components/panels/SizeOptions.tsx');
    assert(ui.includes('buildSizeOptions') && ui.includes('data-testid="size-option"') && !/calculateFinancials|runOptimization/.test(ui),
      'Sizes: the cards read the store and compute nothing themselves');
    assert(read('src/components/panels/FinancialSummary.tsx').includes('<SizeOptions'), 'Sizes: the cards are on the Economics tab');
    assert(['small', 'medium', 'full', 'use'].every((k) => !!en.sizes?.[k] && !!bn.sizes?.[k]), 'Sizes: labels exist in English and Bangla');
  }

  // 4. Listen: the browser's own voice reads the result; no AI, no cost
  const sayEn = spokenSummary(en, figures);
  assert(sayEn.includes('10.4') && sayEn.includes('6,05,760 taka') && sayEn.includes('13,618 taka') && sayEn.includes('3.7') && !/[৳☀]|kW\b|https?:/.test(sayEn),
    'Listen: the English sentence speaks the figures in words a voice reads well', sayEn);
  const sayBn = spokenSummary(bn, figures);
  assert(sayBn.includes('১০.৪') && sayBn.includes('৬,০৫,৭৬০ টাকা') && !/[৳☀]/.test(sayBn), 'Listen: the Bangla sentence uses Bangla digits and the word taka', sayBn);
  const listen = read('src/components/ui/ListenButton.tsx');
  assert(listen.includes('speechSynthesis') && listen.includes("'bn-BD'") && listen.includes('data-testid="listen"') && !/advisor|gemini|fetch\(/i.test(listen),
    'Listen: the button uses the browser voice in Bangla and calls no server');
  assert(/'speechSynthesis' in window/.test(listen), 'Listen: the button hides where the browser has no voice');
  assert(read('src/components/panels/FinancialSummary.tsx').includes('<ListenButton'), 'Listen: the button is on the Economics tab');

  console.log(`\n📊 User-Friendly Features: ${passed} passed, ${failed} failed\n`);
  return { passed, failed };
}
