import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { translations } from '../src/i18n/translations';
import { nextTrapIndex, isBackdropClick, onDialogKey, shouldHandleGlobalShortcut, FOCUSABLE_SELECTOR } from '../src/hooks/dialogFocus';
import { nextQuickHeatmapMode, rememberStaticMode } from '../src/components/layout/heatmapToggle';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

function leafKeys(value: unknown, p = ''): [string, string][] {
  if (typeof value === 'string') return [[p, value]];
  return Object.entries(value as Record<string, unknown>).flatMap(([k, v]) => leafKeys(v, p ? `${p}.${k}` : k));
}

function sourceFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) return sourceFiles(full);
    return /\.(tsx|ts)$/.test(e.name) ? [full] : [];
  });
}

const read = (rel: string) => fs.readFileSync(path.join(root, rel), 'utf-8');

export function runDialogA11yTests() {
  console.log('♿ Starting U2 dialog accessibility, toggle and i18n tests...\n');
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

  // Focus trap order
  assert(nextTrapIndex(0, -1, false) === null, 'Trap: no focusable element leaves Tab alone');
  assert(nextTrapIndex(3, 2, false) === 0, 'Trap: Tab on the last element wraps to the first');
  assert(nextTrapIndex(3, 0, true) === 2, 'Trap: Shift+Tab on the first element wraps to the last');
  assert(nextTrapIndex(3, 1, false) === null && nextTrapIndex(3, 1, true) === null, 'Trap: middle elements move naturally');
  assert(nextTrapIndex(3, -1, false) === 0 && nextTrapIndex(3, -1, true) === 2, 'Trap: focus outside the dialog is pulled in');
  assert(nextTrapIndex(1, 0, false) === 0 && nextTrapIndex(1, 0, true) === 0, 'Trap: a single element keeps focus');
  assert(!FOCUSABLE_SELECTOR.includes('tabindex="-1"]') || FOCUSABLE_SELECTOR.includes(':not([tabindex="-1"])'), 'Focusable selector skips tabindex -1');
  const backdrop = {};
  assert(isBackdropClick(backdrop, backdrop) && !isBackdropClick({}, backdrop) && !isBackdropClick(null, null), 'Backdrop click only counts on the backdrop itself');

  // Key handling
  assert(onDialogKey('Escape', false, 3, 1).type === 'close', 'Key: Escape closes the dialog');
  assert(JSON.stringify(onDialogKey('Tab', false, 3, 2)) === '{"type":"focus","index":0}', 'Key: Tab on the last element wraps to the first');
  assert(JSON.stringify(onDialogKey('Tab', true, 3, 0)) === '{"type":"focus","index":2}', 'Key: Shift+Tab on the first element wraps to the last');
  assert(onDialogKey('Tab', false, 3, 1).type === 'none' && onDialogKey('Backspace', false, 3, 1).type === 'none', 'Key: middle Tab and other keys are left alone');
  assert(JSON.stringify(onDialogKey('Tab', false, 0, -1)) === '{"type":"focus","index":-1}', 'Key: Tab with nothing focusable stays on the dialog');
  assert(!shouldHandleGlobalShortcut({ tagName: 'BODY' }, true), 'Shortcuts: ignored while a dialog is open');
  assert(shouldHandleGlobalShortcut({ tagName: 'BODY' }, false) && shouldHandleGlobalShortcut(null, false), 'Shortcuts: handled on the page when no dialog is open');
  assert(['INPUT', 'SELECT', 'TEXTAREA'].every((tagName) => !shouldHandleGlobalShortcut({ tagName }, false)) && !shouldHandleGlobalShortcut({ tagName: 'DIV', isContentEditable: true }, false), 'Shortcuts: ignored in form fields and editable content');

  // Heatmap quick toggle keeps Monthly
  assert(nextQuickHeatmapMode('live', 'annual') === 'annual', 'Quick toggle: Live goes to Annual by default');
  assert(nextQuickHeatmapMode('live', 'monthly') === 'monthly', 'Quick toggle: Live returns to Monthly when that was the last static view');
  assert(nextQuickHeatmapMode('monthly', 'monthly') === 'live' && nextQuickHeatmapMode('annual', 'annual') === 'live', 'Quick toggle: a static view goes back to Live');
  assert(rememberStaticMode('monthly', 'annual') === 'monthly' && rememberStaticMode('live', 'monthly') === 'monthly', 'Quick toggle: remembers the last static view');
  const vc = read('src/components/layout/ViewportControls.tsx');
  assert(vc.includes('t.locationTime.monthlyMode') && !/'Live' : 'Annual'/.test(vc), 'Quick toggle label covers all three modes from translations');

  // One report dialog
  const importers = sourceFiles(path.join(root, 'src')).filter((f) => /import \{ SolarReportModal \}/.test(fs.readFileSync(f, 'utf-8')));
  assert(importers.length === 1 && importers[0].endsWith('App.tsx'), 'The report modal is mounted once, in App', importers.map((f) => path.basename(f)).join(','));

  // Dialog roles
  for (const [file, labelId] of [
    ['src/components/ui/SolarReportModal.tsx', 'report-modal-title'],
    ['src/components/ui/GuideHelpModal.tsx', 'guide-help-title'],
  ] as const) {
    // Both modals use the shared Dialog shell (U3), which holds the role, aria-modal, focus and backdrop handling
    const src = read(file);
    const shell = read('src/components/ui/primitives/Dialog.tsx');
    assert(
      src.includes('<Dialog') && shell.includes('role="dialog"') && shell.includes('aria-modal="true"') && shell.includes('aria-labelledby={labelledBy}') && src.includes(`labelledBy="${labelId}"`) && src.includes(`id="${labelId}"`),
      `${path.basename(file)} has dialog role, aria-modal and a labelled heading`,
    );
    assert(shell.includes('useDialogA11y') && shell.includes('isBackdropClick'), `${path.basename(file)} uses the shared focus, Escape and backdrop handling`);
  }
  const hook = read('src/hooks/useDialogA11y.ts');
  assert(/onDialogKey/.test(hook) && /opener/.test(hook) && /\.focus\(\)/.test(hook), 'Hook uses the pure key logic and returns focus to the opener');
  assert(read('src/App.tsx').includes('shouldHandleGlobalShortcut'), 'App shortcuts go through the shared guard');

  // Animation classes are defined
  const twConfig = read('tailwind.config.js');
  const usedAnimations = new Set<string>();
  for (const f of [...sourceFiles(path.join(root, 'src/components')), ...sourceFiles(path.join(root, 'src/pages'))]) {
    for (const m of fs.readFileSync(f, 'utf-8').matchAll(/\banimate-(?!spin\b|pulse\b|bounce\b|ping\b)[a-z-]+/g)) usedAnimations.add(m[0]);
  }
  assert(
    [...usedAnimations].every((c) => twConfig.includes(`'${c.replace('animate-', '')}'`)),
    'Every custom animate-* class in use is defined in tailwind.config.js',
    [...usedAnimations].join(','),
  );
  assert(/prefers-reduced-motion: reduce[\s\S]*animate-fade-in[\s\S]*animation: none/.test(read('src/index.css')), 'Custom animations are switched off for reduced motion');

  // Demo status text is built from translations, not in the store
  assert(!read('src/store/useSolarStore.ts').includes('demoStatusText'), 'The store no longer holds English demo status text');

  // English and Bangla have identical key sets and placeholders in every section
  const en = leafKeys(translations.en);
  const bn = new Map(leafKeys(translations.bn));
  const enKeys = new Set(en.map(([k]) => k));
  const missingInBn = en.filter(([k]) => !bn.has(k)).map(([k]) => k);
  const extraInBn = [...bn.keys()].filter((k) => !enKeys.has(k));
  assert(missingInBn.length === 0 && extraInBn.length === 0, 'English and Bangla translations have identical key sets', [...missingInBn, ...extraInBn].slice(0, 5).join(','));
  const placeholders = (v: string) => (v.match(/\{\w+\}/g) ?? []).sort().join();
  const badPlaceholders = en.filter(([k, v]) => bn.has(k) && placeholders(v) !== placeholders(bn.get(k)!)).map(([k]) => k);
  assert(badPlaceholders.length === 0, 'Placeholders match between languages', badPlaceholders.slice(0, 5).join(','));

  // No hard-coded English in title, aria-label or placeholder attributes; no English fallbacks for t.*
  const ALLOWED_LITERALS = new Set(['RoofRay Logo']); // brand name on the logo image
  const literal = /\b(title|aria-label|placeholder|alt)="([A-Za-z][^"]*)"/g;
  const templateLiteral = /\b(title|aria-label|placeholder)=\{`([A-Za-z][^`]*)`\}/g;
  const fallback = /\bt\??\.[A-Za-z0-9_]+\??\.[A-Za-z0-9_]+ \|\| ['"]/;
  const offenders: string[] = [];
  const fallbacks: string[] = [];
  for (const dir of ['src/components', 'src/pages', 'src/three']) {
    for (const f of sourceFiles(path.join(root, dir))) {
      const text = fs.readFileSync(f, 'utf-8');
      for (const re of [literal, templateLiteral]) {
        re.lastIndex = 0;
        for (const m of text.matchAll(re)) {
          if (!ALLOWED_LITERALS.has(m[2])) offenders.push(`${path.basename(f)}: ${m[1]}="${m[2]}"`);
        }
      }
      if (fallback.test(text)) fallbacks.push(path.basename(f));
    }
  }
  assert(offenders.length === 0, 'No hard-coded English title/aria-label/placeholder attributes in components, pages or scene', offenders.slice(0, 5).join('; '));
  assert(fallbacks.length === 0, 'No English "|| \'...\'" fallbacks on translation keys', fallbacks.join(','));

  console.log(`\n♿ U2 tests: ${passed} passed, ${failed} failed\n`);
  return { passed, failed };
}

if (process.argv[1]?.includes('dialogA11y.test')) {
  const res = runDialogA11yTests();
  if (res.failed > 0) process.exit(1);
}
