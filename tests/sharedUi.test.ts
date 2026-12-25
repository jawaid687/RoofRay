import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  SHEET_FLICK_VELOCITY,
  clampSheetHeight,
  cycleSheetSnap,
  getSheetHeights,
  settleSheet,
  stepSheetSnap,
} from '../src/components/ui/primitives/sheetSnap';
import { tabIndexForKey } from '../src/components/ui/primitives/tabKeys';
import { panelDetailRows } from '../src/components/ui/panelDetailRows';
import { translations } from '../src/i18n/translations';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel: string) => fs.readFileSync(path.join(root, rel), 'utf-8');

export function runSharedUiTests() {
  console.log('🧩 Starting U3 shared UI parts tests...\n');
  let passed = 0;
  let failed = 0;
  function assert(condition: boolean, name: string, detail?: string) {
    if (condition) {
      passed++;
      console.log(`  ✅ ${name}`);
    } else {
      failed++;
      console.error(`  ❌ FAIL: ${name}${detail ? ` (${detail})` : ''}`);
    }
  }

  // Sheet heights
  const h = getSheetHeights(844, 56);
  assert(h.peek === 140 && h.half === 422 && h.full === 788, 'Sheet: 390×844 phone has peek 140, half 50%, full below the header', JSON.stringify(h));
  const tiny = getSheetHeights(200, 56);
  assert(tiny.peek <= tiny.half && tiny.half <= tiny.full && tiny.full === 144, 'Sheet: heights stay ordered on a very short screen', JSON.stringify(tiny));
  assert(clampSheetHeight(h, 50) === h.peek && clampSheetHeight(h, 2000) === h.full && clampSheetHeight(h, 300) === 300, 'Sheet: drag height is clamped between peek and full');

  // Settling after a drag: nearest snap when slow
  assert(settleSheet(h, 'peek', 30, 0) === 'peek', 'Sheet: a short slow drag returns to its snap');
  assert(settleSheet(h, 'peek', 200, 0) === 'half', 'Sheet: a slow drag past the midpoint settles on the nearer snap');
  assert(settleSheet(h, 'half', 350, 0) === 'full', 'Sheet: a long slow drag up reaches full');
  assert(settleSheet(h, 'full', -600, 0) === 'peek', 'Sheet: a long slow drag down reaches peek');
  assert(settleSheet(h, 'half', 5000, 0) === 'full' && settleSheet(h, 'half', -5000, 0) === 'peek', 'Sheet: drags beyond the ends settle on the end snaps');
  // Flicks move one snap in the flick direction from where the sheet is
  assert(settleSheet(h, 'peek', 20, SHEET_FLICK_VELOCITY + 0.1) === 'half', 'Sheet: an upward flick from peek goes to half');
  assert(settleSheet(h, 'half', -20, -(SHEET_FLICK_VELOCITY + 0.1)) === 'peek', 'Sheet: a downward flick from half goes to peek');
  assert(settleSheet(h, 'full', 0, SHEET_FLICK_VELOCITY + 1) === 'full', 'Sheet: an upward flick at full stays at full');
  assert(settleSheet(h, 'peek', 300, -(SHEET_FLICK_VELOCITY + 0.1)) === 'half', 'Sheet: a downward flick above half settles on half, not past it');
  assert(settleSheet(h, 'peek', 20, SHEET_FLICK_VELOCITY - 0.01) === 'peek', 'Sheet: a drag just under flick speed uses the nearest snap');

  // Keyboard
  assert(cycleSheetSnap('peek') === 'half' && cycleSheetSnap('half') === 'full' && cycleSheetSnap('full') === 'peek', 'Sheet: the handle button cycles peek, half, full');
  assert(stepSheetSnap('peek', 1) === 'half' && stepSheetSnap('full', 1) === 'full' && stepSheetSnap('half', -1) === 'peek' && stepSheetSnap('peek', -1) === 'peek', 'Sheet: arrow keys step one snap and stop at the ends');

  // Tabs keyboard
  assert(tabIndexForKey('ArrowRight', 0, 5) === 1 && tabIndexForKey('ArrowRight', 4, 5) === 0, 'Tabs: ArrowRight moves to the next tab and wraps');
  assert(tabIndexForKey('ArrowLeft', 0, 5) === 4 && tabIndexForKey('ArrowLeft', 3, 5) === 2, 'Tabs: ArrowLeft moves to the previous tab and wraps');
  assert(tabIndexForKey('Home', 3, 5) === 0 && tabIndexForKey('End', 1, 5) === 4, 'Tabs: Home and End jump to the first and last tab');
  assert(tabIndexForKey('Enter', 1, 5) === null && tabIndexForKey('ArrowDown', 1, 5) === null && tabIndexForKey('ArrowRight', 0, 0) === null, 'Tabs: other keys and empty lists are left alone');
  assert(tabIndexForKey('ArrowRight', -1, 5) === 0 && tabIndexForKey('ArrowLeft', -1, 5) === 4, 'Tabs: focus outside the list enters at an end');

  // Panel details rows
  const t = translations.en;
  const panel = { annualKWh: 612.4, unshadedAnnualKWh: 680 } as Parameters<typeof panelDetailRows>[0];
  const rows = panelDetailRows(panel, t, { systemSavings: 1000, systemKWh: 6124, currency: 'USD' });
  assert(rows.length === 3 && rows[0].label === t.panelYield.energy && rows[0].value === `612 ${t.common.kwhPerYear}`, 'Panel details: energy row', JSON.stringify(rows[0]));
  assert(rows[1].label === t.panelYield.shadingLoss && rows[2].label === t.panelYield.savingsShare && rows[2].value.endsWith('/yr') && rows[2].value.includes('100'), 'Panel details: shading loss and savings share rows', JSON.stringify(rows.slice(1)));
  const empty = panelDetailRows({} as Parameters<typeof panelDetailRows>[0], t, { systemSavings: 0, systemKWh: 0, currency: 'USD' });
  assert(empty[0].value === '—' && empty[2].value === '—', 'Panel details: missing kWh shows a dash');

  // Wiring
  const controlPanel = read('src/components/panels/ControlPanel.tsx');
  assert(controlPanel.includes('<Tabs') && !controlPanel.includes("onClick={() => handleTabChange('planner')}") && controlPanel.includes('role="tabpanel"'), 'ControlPanel uses the shared Tabs and a labelled tab panel');
  const tabs = read('src/components/ui/primitives/Tabs.tsx');
  assert(tabs.includes('role="tablist"') && tabs.includes('role="tab"') && tabs.includes('aria-selected') && tabs.includes('tabIndexForKey'), 'Tabs has tablist, tab, aria-selected and arrow-key roving focus');
  const inspect = read('src/components/ui/PanelInspectCard.tsx');
  const mesh = read('src/three/SolarPanelMesh.tsx');
  assert(inspect.includes('<PanelDetails') && mesh.includes('<PanelDetails') && !mesh.includes('t.panelYield.savingsShare'), 'Hover card and inspect card share PanelDetails');
  const ghost = read('src/three/PanelGhost.tsx');
  const englishInGhost = ['Invalid Placement', 'Annual Exposure', 'Annual Yield', 'Sunlight Now', 'Lit by Sun', 'In Shadow', 'Tap to place', 'Click to place', 'Placement blocked', 'Keep panels', 'obstacle buffer', 'Overlaps existing'];
  const leftovers = englishInGhost.filter((s) => ghost.includes(s));
  assert(leftovers.length === 0 && ghost.includes('useLanguage'), 'Placement hover card text comes from translations', leftovers.join(','));
  const dialog = read('src/components/ui/primitives/Dialog.tsx');
  assert(dialog.includes('useDialogA11y') && dialog.includes('role="dialog"') && dialog.includes('aria-modal="true"') && dialog.includes('isBackdropClick'), 'Dialog wraps the shared focus, Escape and backdrop handling');
  const sheet = read('src/components/ui/primitives/Sheet.tsx');
  assert(sheet.includes('aria-expanded') && sheet.includes('onPointerDown') && sheet.includes('safe-area-inset-bottom') && sheet.includes('settleSheet'), 'Sheet drags from its handle, exposes aria-expanded and pads for the safe area');
  assert(!/onPointerDown/.test(sheet.split('data-sheet-body')[1] ?? ''), 'Sheet body has no drag handlers, so it scrolls normally');
  const button = read('src/components/ui/primitives/Button.tsx');
  assert(button.includes('focus-visible:outline') && read('src/index.css').includes('.ui-touch-target'), 'Buttons have a visible focus ring and a coarse-pointer touch size');

  // Palette "Marble & Ink": the text/fill pairs stay readable in both themes
  const css = read('src/index.css');
  const light = css.split(':root.dark')[0], dark = css.split(':root.dark')[1]?.split('\n}')[0] ?? '';
  const lum = (rgb: number[]) => rgb.map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
  const pairs = [['on-action', 'color-action'], ['on-action', 'color-action-hover'], ['on-accent', 'color-accent'], ['color-text-primary', 'color-bg'], ['color-text-muted', 'color-surface-2']];
  for (const [theme, block] of [['light', light], ['dark', dark]]) {
    for (const [ink, fill] of pairs) {
      const [a, b] = [ink, fill].map((n) => block.match(new RegExp(`--${n}: (\\d+) (\\d+) (\\d+);`))?.slice(1).map(Number));
      const ratio = a && b ? (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05) : 0;
      assert(ratio >= 4.5, `Palette ${theme}: ${ink} on ${fill} reads at 4.5:1`, ratio.toFixed(2));
    }
  }
  assert(button.includes('bg-action text-onaction'), 'The primary button uses the action colour');

  console.log(`\n🧩 U3 tests: ${passed} passed, ${failed} failed\n`);
  const composer = read('src/components/panels/AiAdvisorPanel.tsx').split('{/* Composer Input Box */}')[1]?.slice(0, 300) ?? '';
  assert(composer.includes('border border-control'), 'Advisor: the message box has a visible edge');
  // Free panel places have to be seen, and told from used ones by more than colour
  const pictogram = read('src/components/charts/index.tsx').split('export function Pictogram')[1] ?? '';
  assert(pictogram.includes('var(--chart-grey)') && pictogram.includes('strokeDasharray') && !pictogram.includes('text-slate-700'), 'Charts: free places in the panel grid are dashed and readable');

  return { passed, failed };
}
