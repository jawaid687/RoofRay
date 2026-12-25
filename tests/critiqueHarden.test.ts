/** Critique F14, F16, F29-F31, F33: stale and invalid states are honest, and the page is navigable. */
import { readFileSync } from 'node:fs';
import { translations } from '../src/i18n/translations';
import { useLanguage } from '../src/i18n/useLanguage';

export function runCritiqueHardenTests() {
  let passed = 0;
  let failed = 0;
  const assert = (ok: boolean, name: string) => {
    if (ok) passed++;
    else failed++;
    console.log(`  ${ok ? '✅ PASS' : '❌ FAIL'}: ${name}`);
  };
  const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

  const before = useLanguage.getState().language;
  const had = 'document' in globalThis;
  const previous = (globalThis as { document?: unknown }).document;
  const fake = { documentElement: { lang: 'en' } };
  (globalThis as { document?: unknown }).document = fake;
  useLanguage.getState().setLanguage('bn');
  assert(fake.documentElement.lang === 'bn', 'The page declares Bangla when Bangla is shown');
  useLanguage.getState().setLanguage(before);
  if (had) (globalThis as { document?: unknown }).document = previous;
  else delete (globalThis as { document?: unknown }).document;

  assert(read('../src/components/panels/FinancialSummary.tsx').includes('data-testid="regenerate-outdated"'), 'Out-of-date money offers Regenerate');
  assert(/invalid \? '—'/.test(read('../src/components/panels/EnergyDemandCard.tsx')), 'Invalid use shows no annual figure');
  const app = read('../src/App.tsx');
  assert(app.includes('href="#planner-panel"') && app.includes('<h1 className="sr-only">'), 'A skip link and a main heading exist');
  assert(app.includes('aria-label={t.app.sceneLabel}'), 'The 3D view has a text name');
  assert(/saved/.test(translations.en.buildingSwitch.description), 'The switch dialog says the layout gets saved');

  console.log(`\nCritique Harden Tests: ${passed} passed, ${failed} failed.`);
  return { passed, failed };
}
