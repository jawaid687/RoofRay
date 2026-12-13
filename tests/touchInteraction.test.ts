/**
 * P2.6.2: tap versus drag versus pinch, and the touch selection rules. Real finger events are
 * covered by the browser check.
 */
import * as fs from 'fs';
import * as path from 'path';
import { createTapTracker, isDragRelease, TAP_MAX_MS, TAP_SLOP_PX } from '../src/three/touchGesture';
import { clearPanelSelection, dismissInspectedFirst, inspectPanel, usePanelInspect } from '../src/three/panelInspect';
import { useSolarStore } from '../src/store/useSolarStore';

export function runTouchInteractionTests() {
  console.log('👆 Starting P2.6.2 Touch Interaction Tests...\n');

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

  let g = createTapTracker();
  g.down(1, 'touch', 100, 100, 0);
  g.move(1, 100 + TAP_SLOP_PX - 2, 101);
  assert(g.up(1, 120) && g.wasTap() && g.isTouch(), 'A short, nearly still finger is a tap');

  g.down(1, 'touch', 100, 100, 200);
  g.move(1, 160, 100);
  g.move(1, 100, 100);
  assert(!g.up(1, 400) && !g.wasTap(), 'A drag that returns to its start is still a drag');

  g.down(1, 'touch', 100, 100, 500);
  assert(!g.up(1, 500 + TAP_MAX_MS + 1), 'A long press is not a tap');

  g.down(1, 'touch', 100, 100, 2000);
  g.down(2, 'touch', 200, 200, 2010);
  const first = g.up(1, 2100);
  const second = g.up(2, 2110);
  assert(!first && !second && !g.wasTap(), 'Neither finger of a pinch counts as a tap');

  g.down(1, 'touch', 10, 10, 3000);
  assert(g.up(1, 3050) && g.activeCount() === 0, 'The next single finger taps again after a pinch');

  g.down(1, 'touch', 10, 10, 4000);
  g.cancel(1);
  assert(!g.wasTap() && g.activeCount() === 0 && !g.up(1, 4010), 'A cancelled gesture does nothing');

  g = createTapTracker();
  g.down(1, 'mouse', 0, 0, 0);
  assert(!g.isTouch() && g.activeCount() === 0, 'The mouse is not tracked as a finger');
  assert(isDragRelease(5, 4, g) && !isDragRelease(3, 4, g), 'Mouse clicks keep the existing slop rule');
  g.down(2, 'pen', 0, 0, 10);
  g.up(2, 50);
  assert(!isDragRelease(9, 4, g), 'A tap with finger jitter still counts as a click');
  g.down(3, 'touch', 0, 0, 100);
  g.move(3, 40, 0);
  g.up(3, 150);
  assert(isDragRelease(0, 4, g), 'An orbit never counts as a click, even if it ends where it began');

  const before = useSolarStore.getState().selectedPanelIds;
  inspectPanel('panel-a');
  assert(usePanelInspect.getState().panelId === 'panel-a' && useSolarStore.getState().selectedPanelIds.join() === 'panel-a', 'Tapping a panel selects and inspects it');
  inspectPanel('panel-b');
  assert(usePanelInspect.getState().panelId === 'panel-b' && useSolarStore.getState().selectedPanelIds.join() === 'panel-b', 'Another panel replaces it');
  clearPanelSelection();
  assert(usePanelInspect.getState().panelId === null && useSolarStore.getState().selectedPanelIds.length === 0, 'Dismissing clears the selection');
  inspectPanel('panel-c');
  assert(dismissInspectedFirst() && usePanelInspect.getState().panelId === null, 'With a card open, a tap on another building only dismisses it');
  assert(!dismissInspectedFirst(), 'With no card open, the tap goes through');
  useSolarStore.setState({ selectedPanelIds: before });

  const read = (file: string) => fs.readFileSync(path.resolve(file), 'utf-8').replace(/\r\n/g, '\n');
  const roof = read('src/three/BuildingMesh.tsx');
  const panel = read('src/three/SolarPanelMesh.tsx');
  assert(roof.includes("activeSectionTab === 'manual'") && roof.includes("placementMode === 'place' && canPlaceHere()"), 'Touch placement needs Manual Studio and place mode');
  assert(roof.includes('controls.enableRotate = false') && roof.includes('controls.enableRotate = true'), 'Drawing a fill zone with a finger does not orbit');
  assert(panel.includes("placementMode !== 'select' || viewGesture.isTouch()) return;"), 'A finger never drag-moves a panel');
  const card = read('src/components/ui/PanelInspectCard.tsx');
  assert(card.includes('PANEL_TYPES.find') && card.includes('{model}'), 'The phone strip names the panel and its rating');
  assert(card.includes('if (isPlacing && panelId) clearPanelSelection();'), 'Starting to place or fill puts the panel card away');
  const css = read('src/index.css');
  const phone = css.slice(css.indexOf('/* PHONES AND TABLETS'));
  assert(phone.includes('@media (max-width: 1023px)') && phone.indexOf('@media') < phone.indexOf('.workspace-panel h2'), 'Compact type applies below the wide layout only');
  assert(phone.includes("aria-expanded='true']) > :is(#yield-legend"), 'An opened sun panel replaces the yield legend instead of overlapping it');
  assert((panel.match(/<lineSegments raycast=\{ignoreRaycast\}>/g) ?? []).length === 2 && !panel.includes('<lineSegments>'), 'Panel outlines never catch a tap meant for a neighbour');
  assert(read('src/three/Scene.tsx').includes('<TouchGestureLayer />'), 'The 3D view watches gestures');
  assert(read('src/index.css').includes('@media (pointer: coarse)'), 'Larger targets apply to touch screens only');

  console.log(`\n👆 Touch interaction tests: ${passed} passed, ${failed} failed\n`);
  return { passed, failed };
}
