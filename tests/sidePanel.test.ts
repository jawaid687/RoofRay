/** The side panel can be put away for a full view of the roof, and comes back whenever something in it is needed. */
import { readFileSync } from 'node:fs';
import { translations } from '../src/i18n/translations';
import { useTabStore } from '../src/store/useTabStore';
import { switchUiMode } from '../src/store/uiMode';
import { usePreferencesStore } from '../src/store/usePreferencesStore';
import { showPlannerStep } from '../src/store/usePlannerStore';

export function runSidePanelTests() {
  let passed = 0;
  let failed = 0;
  const assert = (ok: boolean, name: string) => {
    if (ok) passed++;
    else failed++;
    console.log(`  ${ok ? '✅ PASS' : '❌ FAIL'}: ${name}`);
  };
  const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
  const tabs = useTabStore.getState;
  const { tab } = tabs();
  const { uiMode } = usePreferencesStore.getState();

  assert(tabs().panelOpen === true, 'The panel starts open');
  tabs().setTab('analytics');
  tabs().setPanelOpen(false);
  assert(!tabs().panelOpen && tabs().tab === 'analytics', 'Hiding the panel keeps the open tab');
  tabs().setTab('analytics');
  assert(tabs().panelOpen, 'Being sent to a tab shows the panel again');
  tabs().setPanelOpen(false);
  showPlannerStep(0);
  assert(tabs().panelOpen && tabs().tab === 'planner', 'Being sent to a Planner step shows the panel again');
  tabs().setPanelOpen(false);
  switchUiMode(uiMode === 'simple' ? 'advanced' : 'simple');
  assert(tabs().panelOpen, 'Switching between Simple and Advanced shows what changed');
  switchUiMode(uiMode);
  useTabStore.setState({ tab, panelOpen: true });

  const { hidePanel, showPanel } = translations.bn.app;
  assert(!!hidePanel && !!showPanel && !/[A-Za-z]/.test(hidePanel + showPanel), 'The handle is named in Bangla');
  const handle = read('../src/components/layout/SidePanelToggle.tsx');
  assert(!/tabLabel|plannerTab|<span/.test(handle) && handle.includes('aria-label={name}'), 'The handle shows an arrow alone and keeps its name for screen readers');
  const panel = read('../src/components/panels/ControlPanel.tsx');
  assert(panel.includes("const isHidden = variant === 'side' && !panelOpen") && !read('../src/components/layout/WorkspaceSheet.tsx').includes('panelOpen'), 'Only the side panel hides, and it stays mounted');

  console.log(`\nSide Panel Tests: ${passed} passed, ${failed} failed.`);
  return { passed, failed };
}
