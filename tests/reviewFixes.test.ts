/**
 * Regressions from the 2027-01-02 full-system review.
 * 1. A roof check from one city must not be reused for the same building in another city.
 * 2. Leaving the building while a layout is being generated must not leave the layout stuck.
 * 3. Layout and Solar Buddy error messages are shown in Bangla in the Bangla app.
 */
import fs from 'fs';
import { useSolarStore, __setAnalysisWorkerForTests } from '../src/store/useSolarStore';
import { translations } from '../src/i18n/translations';
import * as localize from '../src/i18n/localize';

export async function runReviewFixesTests() {
  console.log('🔁 Starting review regression suite...\n');
  let passed = 0;
  let failed = 0;
  function assert(condition: boolean, testName: string, detail?: string) {
    if (condition) {
      console.log(`  ✅ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${testName} ${detail ? `(${detail})` : ''}`);
      failed++;
    }
  }
  const st = () => useSolarStore.getState();
  __setAnalysisWorkerForTests(null);

  // 1. Dhaka roof check, another building, Sydney, back to the first building
  st().setCityPreset('dhaka');
  st().selectBuilding('bldg-3');
  await st().runAnalysisForSelectedBuilding();
  const dhakaAnalysis = st().analysisResults['bldg-3'];
  assert(st().analysisStatus === 'analyzed' && !!dhakaAnalysis, 'City change: Dhaka roof check completes');
  st().selectBuilding('bldg-2');
  st().setCityPreset('syd');
  st().selectBuilding('bldg-3');
  const back = st();
  assert(
    back.analysisStatus !== 'analyzed' || back.annualAnalysisResult?.latitude === back.location.latitude,
    'City change: a roof check from Dhaka is not shown as done for Sydney',
    `status=${back.analysisStatus}, annual=${back.annualAnalysisResult?.latitude ?? 'none'}`
  );
  assert(back.analysisResults['bldg-3'] !== dhakaAnalysis, 'City change: the Dhaka roof result is not kept as the Sydney one');
  await st().runAnalysisForSelectedBuilding();
  await st().generateSolarLayout();
  assert(
    st().layoutStatus === 'generated' && st().placedPanels.length > 0 && st().layoutErrorMessage === null,
    'City change: a layout can be generated after the new roof check',
    `status=${st().layoutStatus}, error=${st().layoutErrorMessage}`
  );

  // Returning to the city of a kept roof check reuses it instead of checking again
  st().selectBuilding('bldg-2');
  st().setCityPreset('dhaka');
  st().selectBuilding('bldg-3');
  assert(
    st().analysisStatus === 'analyzed' && st().annualAnalysisResult?.latitude === st().location.latitude,
    'City change: the kept Dhaka roof check is reused in Dhaka'
  );

  // 2. Reset view while a layout is being generated
  const pending = st().generateSolarLayout();
  st().resetToDefaultView();
  await pending;
  assert(st().layoutStatus !== 'generating', 'Reset during generate: the layout is not left generating', `status=${st().layoutStatus}`);
  st().reselectBuilding('bldg-3');
  await st().generateSolarLayout();
  assert(st().layoutStatus === 'generated' && st().placedPanels.length > 0, 'Reset during generate: Generate works again on the same building');

  // Switching to an already checked building while generating: it gets no layout it did not ask for
  st().selectBuilding('house-1');
  await st().runAnalysisForSelectedBuilding();
  st().selectBuilding('bldg-3');
  const pending2 = st().generateSolarLayout();
  st().selectBuilding('house-1');
  await pending2;
  assert(st().placedPanels.length === 0 && st().layoutStatus === 'not_generated', 'Switch during generate: the new building has no unrequested layout');

  // 3. Error messages in Bangla
  const bn = translations.bn;
  const hasBangla = (text: string) => /[\u0980-\u09FF]/.test(text);
  for (const message of [
    'Analyze the rooftop before generating a solar layout.',
    'Annual solar analysis for this building is required to estimate panel yield.',
    'Layout generation failed.',
  ]) {
    assert(hasBangla(localize.localizeStoreMessage(message, bn)), `Bangla: layout error "${message}" is translated`);
  }
  const optimizationCard = fs.readFileSync('src/components/panels/OptimizationCard.tsx', 'utf8');
  assert(/localizeStoreMessage\(layoutErrorMessage/.test(optimizationCard), 'Bangla: the layout error is shown through localizeStoreMessage');
  const advisorErrorText = (localize as Record<string, unknown>).localizeAdvisorError as
    | ((code: string | undefined, status: number | undefined, t: typeof bn) => string)
    | undefined;
  assert(typeof advisorErrorText === 'function', 'Bangla: Solar Buddy errors have a translator');
  if (advisorErrorText) {
    for (const [code, status] of [['RATE_LIMIT_EXCEEDED', 429], ['DAILY_QUOTA_EXCEEDED', 429], ['SERVER_ERROR', 500], [undefined, undefined]] as const) {
      const text = advisorErrorText(code, status, bn);
      assert(hasBangla(text) && text !== advisorErrorText(code, status, translations.en), `Bangla: Solar Buddy error ${code ?? 'offline'} is in Bangla`);
    }
    assert(
      advisorErrorText('RATE_LIMIT_EXCEEDED', 429, bn) !== advisorErrorText('SERVER_ERROR', 500, bn),
      'Bangla: a busy advisor and a failed one get different messages'
    );
  }
  const advisorPanel = fs.readFileSync('src/components/panels/AiAdvisorPanel.tsx', 'utf8');
  assert(/localizeAdvisorError\(/.test(advisorPanel), 'Bangla: Solar Buddy shows its errors through localizeAdvisorError');

  // 4. The 3D scene handle for browser checks exists only in development builds
  const scene = fs.readFileSync('src/three/Scene.tsx', 'utf8');
  assert(/if \(import\.meta\.env\.DEV\)[^\n]*\n?\s*\(window as any\)\.__three/.test(scene), 'Dev only: window.__three is set only in development');

  st().clearAllPanels();
  st().setCityPreset('sf');

  console.log(`\n========================================`);
  console.log(`Review Fixes Tests: ${passed} passed, ${failed} failed.`);
  console.log(`========================================\n`);
  return { passed, failed };
}
