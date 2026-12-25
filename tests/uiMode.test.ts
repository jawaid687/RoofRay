/** U5: Simple / Advanced view preference. It is a view setting and must never change project data. */
import { canEditByHand, manualEditingEnabled } from '../src/store/uiMode';
import { trackStaticMode } from '../src/components/layout/heatmapToggle';
import { guideNeedsSunControls, sheetSnapForGuide } from '../src/components/layout/workspaceLayout';
import { createPreferencesStore, UI_PREFERENCES_KEY } from '../src/store/usePreferencesStore';
import { isTabVisible, resolveTab, switchUiMode, visibleTabs, WORKSPACE_TABS } from '../src/store/uiMode';
import { usePreferencesStore } from '../src/store/usePreferencesStore';
import { useSolarStore } from '../src/store/useSolarStore';
import { useGuidanceStore } from '../src/store/useGuidanceStore';

export function runUiModeTests() {
  let passed = 0;
  let failed = 0;
  const assert = (ok: boolean, name: string) => {
    if (ok) passed++;
    else failed++;
    console.log(`${ok ? '✅' : '❌'} ${name}`);
  };
  const memory = (initial: Record<string, string> = {}) => {
    const data = { ...initial };
    return { data, getItem: (k: string) => data[k] ?? null, setItem: (k: string, v: string) => void (data[k] = v) };
  };

  assert(createPreferencesStore(memory(), '').getState().uiMode === 'simple', 'UI mode: Simple is the default');

  const storage = memory();
  createPreferencesStore(storage, '').getState().setUiMode('advanced');
  assert(Object.keys(storage.data).join() === UI_PREFERENCES_KEY, 'UI mode: saved under its own key, apart from project data');
  assert(createPreferencesStore(storage, '').getState().uiMode === 'advanced', 'UI mode: survives a reload');

  assert(createPreferencesStore(memory({ [UI_PREFERENCES_KEY]: '{broken' }), '').getState().uiMode === 'simple', 'UI mode: unreadable preference falls back to Simple');
  const throwing = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('quota'); } };
  const blocked = createPreferencesStore(throwing, '');
  blocked.getState().setUiMode('advanced');
  assert(blocked.getState().uiMode === 'advanced', 'UI mode: blocked storage still switches for this visit');

  const linked = memory();
  assert(createPreferencesStore(linked, '?ui=advanced').getState().uiMode === 'advanced' && Object.keys(linked.data).length === 0, 'UI mode: ?ui= sets the starting view without overwriting the saved preference');
  assert(createPreferencesStore(memory(), '?mode=annual&ui=nope').getState().uiMode === 'simple', 'UI mode: ?mode= (heatmap) and unknown values are ignored');

  assert(visibleTabs('advanced').length === WORKSPACE_TABS.length, 'UI mode: Advanced keeps every tab');
  assert(!isTabVisible('manual', 'simple') && visibleTabs('simple').length === WORKSPACE_TABS.length - 1, 'UI mode: Simple hides only Manual Studio');
  assert(resolveTab('manual', 'simple') === 'planner' && resolveTab('analytics', 'simple') === 'analytics', 'UI mode: a hidden tab falls back to the Planner');

  // Switching never changes project data, but leaves no hidden tool active
  const solar = useSolarStore;
  const snapshot = () => {
    const s = solar.getState();
    return JSON.stringify([s.placedPanels, s.monthlyConsumptionKWh, s.customElectricityTariff, s.selectedBuildingId, s.location, s.optimizationMode]);
  };
  solar.getState().setPlacementMode('place');
  useGuidanceStore.getState().notifyTabChange('manual');
  usePreferencesStore.getState().setUiMode('advanced');
  const before = snapshot();
  switchUiMode('simple');
  assert(solar.getState().placementMode === 'select', 'UI mode: switching to Simple turns off manual placement');
  assert(useGuidanceStore.getState().activeSectionTab === 'planner', 'UI mode: switching to Simple leaves the Manual Studio tab');
  switchUiMode('advanced');
  assert(snapshot() === before && usePreferencesStore.getState().uiMode === 'advanced', 'UI mode: switching back and forth changes no project data');

  assert(!manualEditingEnabled('simple') && manualEditingEnabled('advanced'), 'UI mode: panel editing keys work only in Advanced Studio');
  // Panels move only inside Manual Studio, and its placement tools do not follow you out.
  const guide = useGuidanceStore.getState();
  guide.notifyTabChange('manual');
  assert(canEditByHand(), 'UI mode: panels can be moved in Manual Studio');
  solar.getState().setPlacementMode('place');
  for (const tab of ['planner', 'analytics', 'advisor', 'rationale'] as const) {
    guide.notifyTabChange(tab);
    assert(!canEditByHand(), `UI mode: panels cannot be moved from the ${tab} tab`);
  }
  assert(solar.getState().placementMode === 'select', 'UI mode: leaving Manual Studio ends placing, so a roof click adds nothing');
  trackStaticMode('monthly');
  assert(trackStaticMode('live') === 'monthly', 'Heatmap toggle: the last static view is remembered across remounts');
  assert(sheetSnapForGuide('peek') === 'half' && sheetSnapForGuide('full') === 'full', 'Sheet: a guide lifts a peeking sheet');
  assert(guideNeedsSunControls('[data-tour="sun-simulation"]') && guideNeedsSunControls('[data-tour="viz-controls"]') && !guideNeedsSunControls('[data-tour="building-selector"]'), 'Sheet: sun guide steps open the sun controls');

  console.log(`\n🎛️ UI mode tests: ${passed} passed, ${failed} failed\n`);
  // Theme: white by default, dark kept as a choice; a view setting like the UI mode.
  const themes = memory();
  const themed = createPreferencesStore(themes, '');
  assert(themed.getState().theme === 'light', 'Theme: light is the default');
  themed.getState().toggleTheme();
  assert(createPreferencesStore(themes, '').getState().theme === 'dark', 'Theme: dark survives a reload');
  themed.getState().setUiMode('advanced');
  const kept = createPreferencesStore(themes, '').getState();
  assert(kept.theme === 'dark' && kept.uiMode === 'advanced', 'Theme: saving one preference keeps the other');
  assert(createPreferencesStore(themes, '?theme=light').getState().theme === 'light', 'Theme: ?theme= sets the starting theme');
  assert(createPreferencesStore(memory({ [UI_PREFERENCES_KEY]: '{"uiMode":"advanced","theme":"pink"}' }), '').getState().theme === 'light', 'Theme: an unknown value falls back to light');

  return { passed, failed };
}
