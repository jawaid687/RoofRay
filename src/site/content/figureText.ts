import figures from '../figures.json';
import { momentAt } from '../sunClock';

const taka = (n: number) => `৳${n.toLocaleString('en-IN')}`;
const cells = figures.cellShare.filter((v) => v >= 0);

/** Every figure the site's text can use, taken from the engine. Text refers to them as {name}. */
const VALUES: Record<string, string> = {
  panels: String(figures.panels),
  watt: String(figures.wattage),
  kw: String(figures.capacityKW),
  annual: (Math.round(figures.annualKWh / 100) * 100).toLocaleString('en-US'),
  use: String(figures.monthlyUseKWh),
  tariff: `৳${figures.tariff.toFixed(2)}`,
  cost: taka(figures.systemCost),
  savings: taka(Math.round(figures.annualSavings / 1000) * 1000),
  payback: String(figures.paybackYears),
  co2: (figures.co2Kg / 1000).toFixed(1),
  cells: String(figures.cells),
  lowest: String(Math.min(...cells)),
  decemberNoon: String(momentAt(720, 'december').litPercent),
  juneNoon: String(momentAt(720, 'june').litPercent),
};

/** Fills {name} with the engine's figure. Unknown names are left, for the caller's own values. */
export const withFigures = (text: string) => text.replace(/\{(\w+)\}/g, (whole, name: string) => VALUES[name] ?? whole);
