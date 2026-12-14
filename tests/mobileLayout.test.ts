/**
 * P2.6.1: below 1024px the 3D view used to get zero width, because the control panel asked for the
 * whole row. These checks hold the layout rules in place; real sizes are covered by the browser check.
 */
import * as fs from 'fs';
import * as path from 'path';

export function runMobileLayoutTests() {
  console.log('📱 Starting P2.6.1 Mobile Layout Tests...\n');

  let passed = 0;
  let failed = 0;
  function assert(condition: boolean, testName: string) {
    if (condition) {
      passed++;
      console.log(`  ✅ ${testName}`);
    } else {
      failed++;
      console.log(`  ❌ ${testName}`);
    }
  }

  const read = (file: string) => fs.readFileSync(path.resolve(file), 'utf-8').replace(/\r\n/g, '\n');
  const app = read('src/App.tsx');
  const panel = read('src/components/panels/ControlPanel.tsx');
  const css = read('src/index.css');

  // U4 replaced the stacked 40% view with data-layout: "sheet" (portrait below 1024px) or "side".
  const workspace = css.slice(css.indexOf('/* Planner workspace'));
  const rule = (selector: string, block = workspace) => block.split(`${selector} {`)[1]?.split('}')[0] ?? '';
  const rules = (selector: string, block = workspace) => block.split(`${selector} {`).slice(1).map((r) => r.split('}')[0]);
  const asideClasses = panel.slice(panel.indexOf('<aside'), panel.indexOf('>', panel.indexOf('<aside')));

  assert(app.includes('<main className="workspace ') && app.includes('workspace-viewport') && /className=\{`workspace-panel /.test(panel), 'The app uses the workspace layout classes');
  assert(/position: absolute;\s*inset: 0;/.test(rule(".workspace[data-layout='sheet'] > .workspace-viewport")), 'Portrait phones and tablets: the 3D view fills the area under the header');
  assert(!/flex: 0 1 40%/.test(css), 'The 3D view no longer gets a 40% share of the height');
  assert(read('src/components/ui/primitives/Sheet.tsx').includes('fixed inset-x-0 bottom-0'), 'The sheet overlays the view instead of taking layout height');
  assert(panel.includes('min-h-0 overflow-hidden flex flex-col') && panel.includes('overflow-y-auto'), 'The panel body still scrolls on its own');
  assert(!/\bw-full\b|\bshrink-0 z-10\b/.test(asideClasses), 'The panel no longer claims the whole row or refuses to shrink');
  assert(
    rule(".workspace[data-layout='side']").includes('flex-direction: row') &&
      rules(".workspace[data-layout='side'] .workspace-panel").some((r) => /flex: 0 0 clamp\(17rem, 46%, 24rem\)/.test(r)),
    'Landscape screens sit side by side with a bounded panel'
  );
  assert(
    rule(".workspace[data-layout='side'] > .workspace-viewport").includes('flex: 1 1 0%') &&
      rule(".workspace[data-layout='side'] .workspace-panel").includes('flex: 0 0 auto') &&
      panel.includes("'lg:w-[440px] xl:w-[480px]'"),
    'From 1024px the viewport fills the row beside a panel of the same widths as before'
  );
  assert(/\.app-shell \{\s*height: 100vh;\s*height: 100dvh;/.test(css), 'The app is sized to the dynamic viewport, with a fallback');
  assert(read('index.html').includes('viewport-fit=cover') && css.includes('env(safe-area-inset-bottom)'), 'Safe areas are covered');

  const sun = read('src/components/layout/ViewportControls.tsx');
  assert(sun.includes('lg:block') && sun.includes('id="sun-controls-toggle"') && sun.includes('lg:hidden'), 'Sun controls fold to a button on narrow screens only');
  assert(read('src/components/ui/HeatmapLegend.tsx').includes('lg:block lg:mt-0'), 'The heatmap key folds on narrow screens only');

  const startCard = read('src/components/ui/StartCard.tsx');
  assert(startCard.includes('return viewport ? createPortal(card, viewport) : null;'), 'The first-run card floats in the 3D view at every width');
  assert(!/className="start-card-enter[^"]*shrink-0/.test(startCard) && startCard.includes('max-lg:max-h-[calc(100%-4rem)]'), 'The card takes no layout height and stays clear of the sun button');
  assert(startCard.includes('id="start-card-body" className="min-h-0 overflow-y-auto lg:contents"'), 'The expanded card scrolls inside its bounds on narrow screens');
  assert(css.includes('.workspace-viewport:has(> #start-card, > #demo-banner) #yield-legend'), 'The yield toggle moves clear of the card and the demo banner');
  assert(read('src/components/layout/Header.tsx').includes('max-[399px]:sr-only'), 'The wordmark gives way to header actions on small phones');

  const planner = read('src/components/planner/SolarPlanner.tsx');
  assert(planner.includes('!isWide && step === PLANNER_STEPS.review') && planner.includes('isWide && step === PLANNER_STEPS.review && <LayoutFeedback />'), 'Narrow screens show the result in the scrolling body, wide ones in the footer');
  assert(planner.includes('min-h-11 min-w-11') && planner.includes('max-[359px]:sr-only'), 'Back stays a 44px target and keeps its name on the smallest phones');
  assert(css.includes('@media (max-width: 1023px) and (max-height: 700px)') && css.includes('li:not(.is-current) .planner-step-title'), 'Short screens get a one-line step strip');
  assert(css.includes('.workspace-viewport:has(> #yield-legend) > #start-card') && css.includes('.workspace-viewport:has(> #start-card) > #yield-legend > div'), 'On wide screens the card sits below the yield toggle');
  assert(/max-width: 1279px\) \{\s*\.workspace-viewport > #demo-banner \{\s*top: auto;/.test(css), 'The demo banner moves below the legends on narrower desktops');

  console.log(`\n📱 Mobile layout tests: ${passed} passed, ${failed} failed\n`);
  return { passed, failed };
}
