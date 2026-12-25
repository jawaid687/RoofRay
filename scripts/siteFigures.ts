/**
 * The figures and roof plan the public pages show, worked out by the app itself.
 * Same path as the pitched demo: Dhaka, sample building bldg-3, recorded NASA POWER data.
 * `npx tsx scripts/siteFigures.ts` rewrites src/site/figures.json; tests/site.test.ts checks it is current.
 */
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { useSolarStore } from '../src/store/useSolarStore';
import { parseNasaPowerPayload } from '../src/services/solarResourceService';
import { REFERENCE_LOCATIONS, toNasaPayload } from '../tests/fixtures/solarReferenceData';

const round = (value: number, digits = 0) => Number(value.toFixed(digits));

export async function computeSiteFigures() {
  const before = useSolarStore.getState();
  const s = () => useSolarStore.getState();
  try {
    s().resetFinancialDefaults();
    s().setCityPreset('dhaka');
    s().selectBuilding('bldg-3');
    s().setSolarResource(parseNasaPowerPayload(toNasaPayload(REFERENCE_LOCATIONS.dhaka), s().location.latitude, s().location.longitude));
    s().startDemoTour();
    for (let i = 0; i < 300 && (s().demoStep !== 6 || s().layoutStatus === 'generating'); i++) await new Promise((r) => setTimeout(r, 100));
    const { placedPanels, energyProfile, financialResult, environmentalResult, annualAnalysisResult } = s();
    if (!annualAnalysisResult || !placedPanels.length || !energyProfile || !financialResult || !environmentalResult) throw new Error('The demo did not finish');
    const cells = annualAnalysisResult.cells;
    const best = Math.max(...cells.map((c) => c.annualKWhPerM2));
    const months = Array.from({ length: 12 }, (_, m) => placedPanels.reduce((sum, p) => sum + (p.monthlyKWh?.[m] ?? 0), 0));
    return {
      panels: placedPanels.length,
      wattage: placedPanels[0].wattage,
      capacityKW: energyProfile.installedCapacityKW,
      annualKWh: round(energyProfile.annualGenerationKWh),
      monthlyKWh: months.map((v) => round(v)),
      monthlyUseKWh: 950,
      tariff: financialResult.tariffPerKWh ?? null,
      systemCost: round(financialResult.totalSystemCost),
      annualSavings: round(financialResult.annualSavings),
      paybackYears: financialResult.paybackYears,
      co2Kg: round(environmentalResult.annualCO2ReductionKg),
      cells: cells.length,
      cols: Math.max(...cells.map((c) => c.gridX)) + 1,
      /** Row by row from the north-west corner: share of the best cell in percent, or -1 for equipment and its clearance. */
      cellShare: cells.map((c) => (c.isObstacle ? -1 : round((c.annualKWhPerM2 / best) * 100))),
      layout: placedPanels.map((p) => [round(p.localX, 2), round(p.localZ, 2), round(p.width, 2), round(p.length, 2)]),
    };
  } finally {
    s().stopDemoTour();
    s().setCurrency(before.currency);
    useSolarStore.setState(before, true);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  computeSiteFigures().then((figures) => {
    writeFileSync('src/site/figures.json', JSON.stringify(figures) + '\n');
    const { cellShare, layout, ...summary } = figures;
    console.log(summary, cellShare.length, layout.length, Math.min(...cellShare.filter((v) => v >= 0)));
    process.exit(0);
  });
}
