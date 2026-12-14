/**
 * U4: phone and tablet workspace. Pure decisions only (which layout a screen gets, where the sheet
 * starts, which overlays sit on the 3D view); real sizes are covered by the browser check.
 */
import * as fs from 'fs';
import * as path from 'path';
import {
  getWorkspaceLayout,
  isCompactHeader,
  getInitialSheetSnap,
  getOverlayPlan,
  countRoofChips,
  sheetSnapAfterInspect,
  sheetSnapForSunControls,
  sheetViewShiftPx,
  WORKSPACE_SHEET_PEEK_PX,
  visibleFrame,
  headerMenuKeyAction,
} from '../src/components/layout/workspaceLayout';
import { getSheetHeights } from '../src/components/ui/primitives/sheetSnap';

export function runWorkspaceLayoutTests() {
  console.log('📲 Starting U4 Workspace Layout Tests...\n');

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

  // Breakpoint -> layout
  assert(getWorkspaceLayout(360, 740) === 'sheet' && getWorkspaceLayout(390, 844) === 'sheet', 'Portrait phones get the bottom sheet');
  assert(getWorkspaceLayout(768, 1024) === 'sheet' && getWorkspaceLayout(1023, 1366) === 'sheet', 'Portrait tablets (640–1023) use the same sheet');
  assert(getWorkspaceLayout(844, 390) === 'side' && getWorkspaceLayout(1023, 768) === 'side', 'Landscape phones and tablets keep a side panel');
  assert(getWorkspaceLayout(1024, 1366) === 'side' && getWorkspaceLayout(1440, 900) === 'side', 'From 1024px the desktop side panel stays as it is');
  assert(getWorkspaceLayout(700, 700) === 'sheet', 'A square narrow screen counts as portrait, like CSS orientation');
  assert(isCompactHeader(360) && isCompactHeader(639) && !isCompactHeader(640) && !isCompactHeader(1440), 'The header folds into a menu below 640px only');

  // Initial sheet snap per state
  assert(getInitialSheetSnap({ panelInspected: false, demoShowing: false }) === 'half', 'The sheet opens at half height');
  assert(getInitialSheetSnap({ panelInspected: true, demoShowing: false }) === 'peek', 'A tapped panel opens the sheet at peek, roof visible');
  assert(getInitialSheetSnap({ panelInspected: false, demoShowing: true }) === 'peek', 'The demo starts with the sheet at peek so the roof is seen');
  assert(sheetSnapAfterInspect('half') === 'peek' && sheetSnapAfterInspect('full') === 'peek' && sheetSnapAfterInspect('peek') === 'peek', 'Tapping a panel settles the sheet at peek with its figures');
  assert(sheetSnapForSunControls('peek') === 'half' && sheetSnapForSunControls('half') === 'half' && sheetSnapForSunControls('full') === 'full', 'Opening the sun controls lifts a peeking sheet to half');

  const peekRows = 44 + 44 + 8 + 57 + 8; // handle, title row with the sun button, gap, panel card, margin
  assert(WORKSPACE_SHEET_PEEK_PX >= peekRows && WORKSPACE_SHEET_PEEK_PX <= 180, 'Peek holds the handle, title row and a tapped panel card, and stays short');
  const ph = getSheetHeights(740, 56, WORKSPACE_SHEET_PEEK_PX);
  assert(ph.peek < ph.half && ph.half < ph.full, 'Peek, half and full stay in order on a 360×740 phone');

  // Overlays per breakpoint
  const phone = getOverlayPlan('sheet');
  const side = getOverlayPlan('side');
  assert(countRoofChips(phone) <= 2 && phone.legend === 'chip' && phone.cameraReset === 'chip', 'Phones: at most two roof chips (key and camera reset)');
  assert(phone.sunControls === 'sheet' && phone.startCard === 'sheet' && phone.panelInspect === 'sheet' && phone.demoBanner === 'sheet', 'Phones: sun controls, start card, panel card and demo banner live in the sheet');
  assert(!phone.mouseHint, 'Phones: no mouse hint');
  assert(side.legend === 'floating' && side.sunControls === 'canvas' && side.startCard === 'canvas' && side.panelInspect === 'canvas' && side.demoBanner === 'canvas' && side.cameraReset === 'header', 'Side layouts keep today\'s overlays');

  // The canvas is never resized by the sheet; the picture is shifted so the roof stays in the visible part
  const h = getSheetHeights(844, 56);
  assert(sheetViewShiftPx(h) === Math.round(h.half / 2), 'The 3D picture shifts up by half the height a half sheet covers');
  assert(sheetViewShiftPx(getSheetHeights(740, 56)) === Math.round(getSheetHeights(740, 56).half / 2), 'The shift follows the screen height, not the snap, so the picture never jumps under a finger');
  const plain = visibleFrame(42, 390, 788, 0);
  assert(plain.fovDeg === 42 && Math.abs(plain.aspect - 390 / 788) < 1e-9, 'Without a sheet the roof is framed for the whole canvas');
  const framed = visibleFrame(42, 390, 788, 211);
  const expectedFov = (2 * Math.atan(Math.tan((21 * Math.PI) / 180) * (366 / 788)) * 180) / Math.PI;
  assert(Math.abs(framed.fovDeg - expectedFov) < 1e-9 && Math.abs(framed.aspect - 390 / 366) < 1e-9, 'With a sheet the roof is framed for the visible part above it');

  // Header menu keys
  assert(headerMenuKeyAction('Escape', 0, 6).type === 'close', 'Escape closes the header menu');
  const down = headerMenuKeyAction('ArrowDown', 5, 6);
  const up = headerMenuKeyAction('ArrowUp', 0, 6);
  assert(down.type === 'focus' && down.index === 0 && up.type === 'focus' && up.index === 5, 'Arrow keys move through the menu and wrap');
  const home = headerMenuKeyAction('Home', 3, 6);
  const end = headerMenuKeyAction('End', 3, 6);
  assert(home.type === 'focus' && home.index === 0 && end.type === 'focus' && end.index === 5 && headerMenuKeyAction('a', 0, 6).type === 'none', 'Home and End jump; other keys pass');

  // Wiring (source checks; the browser check measures the result)
  const read = (file: string) => fs.readFileSync(path.resolve(file), 'utf-8').replace(/\r\n/g, '\n');
  const app = read('src/App.tsx');
  assert(app.includes('useWorkspaceLayout') && app.includes('data-layout={layout}'), 'App reads the layout from the window size');
  const sheetSrc = read('src/components/ui/primitives/Sheet.tsx');
  const host = read('src/components/layout/WorkspaceSheet.tsx');
  // One ControlPanel for both layouts: crossing the breakpoint (rotating) must not remount it
  assert(
    app.includes('<WorkspaceSheet layout={layout} />') && !app.includes('<ControlPanel') && (host.match(/<ControlPanel /g) ?? []).length === 1 && !/\? <ControlPanel|&& <ControlPanel/.test(host),
    'One ControlPanel instance at a fixed tree position in both layouts'
  );
  assert(sheetSrc.includes("mode === 'inline'") && sheetSrc.includes('contents'), 'In the side layout the sheet wrapper is display: contents, so the panel keeps its place');
  // The sheet never handles canvas gestures (P2.6.2 owns those)
  assert(!sheetSrc.includes('touchGesture') && !host.includes('touchGesture') && !/onPointer/.test(host), 'The sheet does not touch the canvas gesture code');
  assert(/if \(!e\.isPrimary\) return;/.test(sheetSrc), 'Only the primary pointer drags the sheet');
  const header = read('src/components/layout/Header.tsx');
  const zOf = (cls: string) => Number(/\bz-\[?(\d+)\]?/.exec(cls)?.[1] ?? NaN);
  const headerZ = zOf(header.split('<header className="')[1]?.split('"')[0] ?? '');
  const sheetZ = zOf(sheetSrc.split('fixed inset-x-0 bottom-0 ')[1]?.split(' ')[0] ?? '');
  assert(headerZ > sheetZ && headerZ > 20 && headerZ < 50, `The header (and its menu) stacks above the sheet and roof chips, below dialogs (${headerZ} vs ${sheetZ})`);
  assert(header.includes('aria-haspopup="menu"') && header.includes('role="menu"') && header.includes('role="menuitem"') && header.includes('headerMenuKeyAction'), 'The phone header menu is an accessible menu');

  console.log(`\n📲 Workspace layout tests: ${passed} passed, ${failed} failed\n`);
  return { passed, failed };
}
