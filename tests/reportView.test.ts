/** The one-page report: what it says in each case, and that its figures come from the app's results. */
import { readFileSync } from 'node:fs';
import { calculateFinancials } from '../src/calculations/financial';
import { PANEL_TYPES } from '../src/data/panelTypes';
import { translations } from '../src/i18n/translations';
import { aboutNumber, aheadYear, buildReportView, ReportInput } from '../src/utils/reportView';
import { NASA_NOT_LOADED_REASON } from '../src/calculations/yieldModel';
import type { EnergyResult, PlacedPanel } from '../src/types';

const panel = (over: Partial<PlacedPanel> = {}): PlacedPanel => ({
  id: 'p', gridCol: 0, gridRow: 0, localX: 0, localZ: 0, width: 1.72, length: 1.13, orientation: 'landscape', tiltDegrees: 10,
  wattage: 400, exposureScore: 1, annualKWh: 86, unshadedAnnualKWh: 100, ...over,
});
const energy = (over: Partial<EnergyResult> = {}): EnergyResult => ({
  monthlyConsumptionKWh: 950, annualConsumptionKWh: 11400, installedCapacityKW: 10.4, panelCount: 26, annualGenerationKWh: 11821,
  solarCoveragePercent: 100, surplusKWh: 421, deficitKWh: 0, averageCapacityFactorPercent: 13,
  monthlyGenerationKWh: [750, 960, 1249, 1201, 1159, 945, 968, 1016, 957, 1053, 873, 694],
  yieldBasis: 'nasa_power_weather_adjusted', panelsWithoutYieldEstimate: 0, ...over,
});
const money = (tariff: number, e = energy()) =>
  calculateFinancials(e.installedCapacityKW, e.panelCount, PANEL_TYPES[0], e.annualGenerationKWh, e.annualConsumptionKWh, // The costs of these fixtures stay fixed; the BDT defaults moved to market prices on 2027-01-01
  { currency: 'BDT', customElectricityTariff: tariff, customCostPerKW: 85000, customBaseCost: 25000 });
const input = (over: Partial<ReportInput> = {}): ReportInput => ({
  energy: energy(), financial: money(10.5), panels: Array.from({ length: 26 }, () => panel()), layoutStatus: 'generated', weatherFallback: undefined, ...over,
});

export function runReportViewTests() {
  let passed = 0;
  let failed = 0;
  const assert = (ok: boolean, name: string) => {
    if (ok) passed++;
    else failed++;
    console.log(`  ${ok ? '✅ PASS' : '❌ FAIL'}: ${name}`);
  };

  const good = buildReportView(input());
  assert(good.status === 'gain' && good.payback === 7.5 && good.ahead === 9, 'Report: a gain, with the app payback and the year it stays ahead');
  assert(good.net === money(10.5).twentyYearNetSavings && good.cost === 909000, 'Report: money is the financial result, unchanged');
  assert(good.shadeLossPercent === 14, 'Report: shade loss compares the panels with and without shade');
  assert(good.wattage === 400 && good.panelSize?.join() === '1.13,1.72', 'Report: panel size and rating come from the placed panels');
  assert(good.notice === null, 'Report: no notice for a current plan with real weather');

  const cheap = buildReportView(input({ financial: money(5) }));
  assert(cheap.status === 'loss' && (cheap.payback ?? 0) < 20 && cheap.ahead === null, 'Report: a 20-year loss is a loss even when simple payback is under 20 years');
  assert(buildReportView(input({ financial: money(0) })).status === 'no_price', 'Report: a missing price is not shown as a loss');
  const none = energy({ panelCount: 0, installedCapacityKW: 0, annualGenerationKWh: 0, yieldBasis: 'unavailable' });
  assert(buildReportView(input({ energy: none, panels: [], financial: money(10.5, none) })).status === 'no_plan', 'Report: no panels, no figures');
  assert(buildReportView(input({ energy: energy({ panelsWithoutYieldEstimate: 3 }) })).status === 'no_yield', 'Report: panels without an estimate block the money figures');
  assert(buildReportView(input({ energy: energy({ yieldBasis: 'unavailable' }) })).status === 'no_yield', 'Report: an unavailable yield is not shown as a loss');

  assert(buildReportView(input({ layoutStatus: 'outdated' })).notice === 'outdated', 'Report: says when settings changed after the plan');
  const clear = energy({ yieldBasis: 'clear_sky_unadjusted' });
  assert(buildReportView(input({ energy: clear, weatherFallback: 'HTTP 500' })).notice === 'clearSky', 'Report: says when weather data is missing');
  assert(buildReportView(input({ energy: clear, weatherFallback: NASA_NOT_LOADED_REASON })).notice === 'weatherLoading', 'Report: says when weather data is still loading');
  assert(buildReportView(input({ panels: [panel(), panel({ wattage: 550 })] })).wattage === null, 'Report: mixed panels do not claim one rating');
  assert(buildReportView(input({ panels: [panel({ unshadedAnnualKWh: undefined })] })).shadeLossPercent === null, 'Report: no shade figure without the reference');

  const flow = (values: number[]) => values.map((cumulative, i) => ({ year: i + 1, generationKWh: 0, savings: 0, upkeep: 0, cumulative }));
  assert(aheadYear(flow([-5, 1, -2, 3, 4])) === 4, 'Report: "ahead" means it never drops back below zero');
  assert(aheadYear(flow([-5, -1])) === null && aheadYear(undefined) === null, 'Report: no ahead year when there is none');
  assert(aboutNumber(1158999) === 1160000 && aboutNumber(9975) === 9980 && aboutNumber(-74284) === -74300 && aboutNumber(0) === 0, 'Report: "about" figures keep three digits');

  // Little text: the owner asked for a page that does not overwhelm.
  const { en, bn } = translations;
  const words = (v: unknown): number => (typeof v === 'string' ? v.split(/\s+/).length : Object.values(v as object).reduce((a: number, x) => a + words(x), 0));
  const longest = (v: unknown): number => (typeof v === 'string' ? v.split(/\s+/).length : Math.max(...Object.values(v as object).map(longest)));
  assert(longest(en.report) <= 18 && longest(bn.report) <= 18, 'Report: no text is longer than 18 words in either language');
  assert(words(en.report) < 330, 'Report: all its wording together stays short');
  assert(/estimate/i.test(en.report.foot) && /not a quotation/i.test(en.report.foot) && /দরপত্র নয়/.test(bn.report.foot), 'Report: says it is an estimate, not a quotation, in both languages');
  const all = JSON.stringify([en.report, bn.report]);
  assert(!/CapEx|kWp|ROI|Audit|Statutory|engineering|guaranteed|SREDA|IEEE/i.test(all), 'Report: no jargon, false authority or compliance claim');
  const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');
  assert(/@media print[\s\S]*:not\(:has\(\.report-sheet\)\)[\s\S]*display: none/.test(css), 'Report: printing hides the rest of the app');

  console.log(`\nReport View Tests: ${passed} passed, ${failed} failed.`);
  return { passed, failed };
}

if (process.argv[1]?.includes('reportView.test') && runReportViewTests().failed > 0) process.exit(1);
