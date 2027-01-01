import { readFileSync } from 'node:fs';
import { calculateFinancials } from '../src/calculations/financial';
import { PANEL_TYPES } from '../src/data/panelTypes';
import { translations } from '../src/i18n/translations';
import { useSolarStore } from '../src/store/useSolarStore';
import { decodePlan, encodePlan, readPlanFromHash, SHARE_HASH_KEY } from '../src/store/shareLink';
import type { PlacedPanel } from '../src/types';

/** Feature 5 (owner-approved 2027-01-01): installer quote sheet and a link that carries the panels. */
export async function runQuoteTests() {
  console.log('🧾 Starting Quote Pack & Share Link Test Suite...\n');
  let passed = 0;
  let failed = 0;
  const assert = (ok: boolean, name: string, detail?: string) => {
    if (ok) { console.log(`  ✅ PASS: ${name}`); passed++; }
    else { console.error(`  ❌ FAIL: ${name}${detail ? ` (${detail})` : ''}`); failed++; }
  };

  // Parts list: the itemised Bangladesh prices add up to the installation cost
  const panel = PANEL_TYPES[0];
  const f = calculateFinancials(10.4, 26, panel, 11821, 11400, { currency: 'BDT' });
  const lines = f.costBreakdown ?? [];
  assert(lines.map((l) => l.item).join() === 'panels,inverter,mounting,installation', 'Quote: panels, inverter, mounting and installation lines', lines.map((l) => l.item).join());
  assert(lines.reduce((s, l) => s + l.amount, 0) === f.totalSystemCost, 'Quote: the lines add up to the installation cost', `${lines.reduce((s, l) => s + l.amount, 0)} vs ${f.totalSystemCost}`);
  const panels = lines.find((l) => l.item === 'panels');
  assert(panels?.quantity === 26 && panels.unitPrice === 400 * 22, 'Quote: 26 panels at ৳8,800 each');
  assert(lines.find((l) => l.item === 'inverter')?.quantity === 10.4, 'Quote: inverter sized to the panels, in kW');
  const typed = calculateFinancials(10.4, 26, panel, 11821, 11400, { currency: 'BDT', customCostPerKW: 60000 });
  assert(typed.costBreakdown === undefined, 'Quote: a typed cost per kW is not split into parts it did not come from');
  assert(calculateFinancials(10.4, 26, panel, 11821, 11400, { currency: 'USD' }).costBreakdown === undefined, 'Quote: no market parts list outside Bangladesh');

  // Share link: the plan goes in the link's #fragment, compressed, and comes back exactly
  const doc = JSON.stringify({ hello: 'world', panels: Array.from({ length: 30 }, (_, i) => ({ id: `p${i}`, x: i * 1.5 })) });
  const code = await encodePlan(doc);
  assert(/^[A-Za-z0-9_-]+$/.test(code), 'Link: the code is URL-safe');
  assert(code.length < doc.length, 'Link: the code is shorter than the plan', `${code.length} vs ${doc.length}`);
  assert((await decodePlan(code)) === doc, 'Link: the plan decodes exactly');
  assert((await decodePlan('not*valid')) === null && (await decodePlan('')) === null, 'Link: a broken code gives nothing');
  assert(readPlanFromHash(`#${SHARE_HASH_KEY}=${code}`) === code && readPlanFromHash('#other=1') === null, 'Link: the plan is read from #plan=');

  // Round trip through the store: the panels come back on the same building
  const s = () => useSolarStore.getState();
  const before = s();
  try {
    s().selectBuilding('bldg-3');
    const placed: PlacedPanel[] = [
      { id: 'a', gridCol: 0, gridRow: 0, localX: 0, localZ: 0, width: 1.72, length: 1.13, orientation: 'landscape', tiltDegrees: 10, wattage: 400, exposureScore: 0.9 },
      { id: 'b', gridCol: 1, gridRow: 0, localX: 2, localZ: 0, width: 1.72, length: 1.13, orientation: 'landscape', tiltDegrees: 10, wattage: 400, exposureScore: 0.9 },
    ];
    s().setPlacedPanelsWithHistory(placed);
    const link = await s().buildShareLink('https://example.test/app');
    assert(link.startsWith('https://example.test/app#plan='), 'Link: built on the app address with #plan=', link.slice(0, 40));
    s().selectBuilding('bldg-1');
    assert(s().placedPanels.length === 0, 'Link: another building clears the roof');
    const opened = await s().openSharedPlan(readPlanFromHash(new URL(link).hash)!);
    assert(opened && s().selectedBuildingId === 'bldg-3' && s().placedPanels.length === 2, 'Link: opening it brings back the building and its panels');
    assert(!(await s().openSharedPlan('broken')), 'Link: a broken link changes nothing and says so');
  } finally {
    useSolarStore.setState(before, true);
  }

  // Both languages; the quote is its own page, so the owner's one-page report stays short
  for (const lang of ['en', 'bn'] as const) {
    const q = translations[lang].quote;
    assert(Object.values(q).every((x) => typeof x === 'string' && x.length > 0), `Copy: quote text exists in ${lang}`);
    assert(q.shareLink.length > 0 && q.shareCopied.length > 0, `Copy: share button text in ${lang}`);
  }
  const app = readFileSync('src/App.tsx', 'utf8');
  assert(/readPlanFromHash/.test(app) && /protectCurrent\('opened_link'\)/.test(readFileSync('src/store/useSolarStore.ts', 'utf8')),
    'Link: the app opens #plan= and keeps the current project as a backup first');

  console.log(`\n🧾 Quote tests: ${passed} passed, ${failed} failed\n`);
  return { passed, failed };
}
