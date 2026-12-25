import { useEffect, useRef, useState } from 'react';
import { Sheet, useViewportHeight } from '../ui/primitives/Sheet';
import { getSheetHeights, SheetSnap } from '../ui/primitives/sheetSnap';
import type { WorkspaceLayout } from './workspaceLayout';
import { ControlPanel } from '../panels/ControlPanel';
import { PanelInspectCard } from '../ui/PanelInspectCard';
import { TourInvite } from '../../tour/TourInvite';
import { useTourStep } from '../../tour/tourSteps';
import { DemoTourOverlay } from '../ui/DemoTourOverlay';
import { SunControlsBody, SunControlsToggle } from './ViewportControls';
import { useLanguage } from '../../i18n/useLanguage';
import { useTabStore } from '../../store/useTabStore';
import { useSolarStore } from '../../store/useSolarStore';
import { usePanelInspect } from '../../three/panelInspect';
import { WORKSPACE_SHEET_PEEK_PX, getInitialSheetSnap, sheetSnapAfterInspect, sheetSnapForSunControls, sheetViewShiftPx } from './workspaceLayout';
import { useSheetViewShift } from './useWorkspaceLayout';

/** Matches the header's h-header (56 px); the full snap stops below it. */
const HEADER_PX = 56;

/**
 * U4: the one bottom sheet of the phone and portrait-tablet workspace. It overlays the 3D view (the
 * canvas is never resized). Title row: the open tab's name (the demo banner while the demo runs) and
 * the sun/time button. Below it, in order: the tapped panel's figures, the sun controls when opened,
 * the tour invitation, then the workspace tabs and the open tab's content, which scrolls on its own.
 *
 * It is rendered in both layouts at the same place in the tree: in the side layout the sheet is
 * "inline" (display: contents) and only the ControlPanel shows, beside the 3D view. So rotating across
 * the breakpoint never remounts the ControlPanel (AI chat, drafts and the open tab survive).
 */
export function WorkspaceSheet({ layout }: { layout: WorkspaceLayout }) {
  const isSheet = layout === 'sheet';
  const { t } = useLanguage();
  const activeTab = useTabStore((s) => s.tab);
  const panelId = usePanelInspect((s) => s.panelId);
  const panelInspected = useSolarStore((s) => !!panelId && s.selectedPanelIds.includes(panelId));
  const demoShowing = useSolarStore((s) => s.isDemoPlaying || s.demoStep !== 0);
  const [snap, setSnap] = useState<SheetSnap>(() => getInitialSheetSnap({ panelInspected, demoShowing }));
  const [sunOpen, setSunOpen] = useState(false);
  const heights = getSheetHeights(useViewportHeight(), HEADER_PX, WORKSPACE_SHEET_PEEK_PX);

  // The 3D picture is shifted once per screen height, never per snap or drag frame.
  useEffect(() => {
    useSheetViewShift.setState({ shiftPx: isSheet ? sheetViewShiftPx(heights) : 0 });
  }, [heights.half, isSheet]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => useSheetViewShift.setState({ shiftPx: 0 }), []);

  // A tapped panel's figures appear at the top of the sheet; the sheet settles at peek.
  useEffect(() => {
    if (panelInspected && isSheet) setSnap((s) => sheetSnapAfterInspect(s));
  }, [panelInspected, panelId]);

  // The demo starts with the roof in view.
  const wasDemo = useRef(demoShowing);
  useEffect(() => {
    if (demoShowing && !wasDemo.current) setSnap('peek');
    wasDemo.current = demoShowing;
  }, [demoShowing]);

  // The demo ends on the money, so lift the sheet far enough to read it.
  const demoStep = useSolarStore((s) => s.demoStep);
  useEffect(() => {
    if (demoStep === 6) setSnap('half');
  }, [demoStep]);

  // The guide moves the sheet so its target shows, and puts it back afterwards, but never down
  // to peek: the guide ends on figures the person should see.
  const tourSheet = useTourStep().step?.sheet ?? null;
  const beforeTour = useRef<SheetSnap | null>(null);
  useEffect(() => {
    if (!tourSheet) {
      if (beforeTour.current && beforeTour.current !== 'peek') setSnap(beforeTour.current);
      beforeTour.current = null;
      return;
    }
    beforeTour.current ??= snap;
    setSnap(tourSheet);
  }, [tourSheet]); // eslint-disable-line react-hooks/exhaustive-deps

  // A chat needs the height: Solar Buddy opens the sheet fully, and leaving it puts the sheet back.
  // The guide and the demo set their own heights, so they are left alone.
  const beforeChat = useRef<SheetSnap | null>(null);
  useEffect(() => {
    if (!isSheet || demoShowing || tourSheet) return;
    if (activeTab === 'advisor') {
      beforeChat.current ??= snap;
      setSnap('full');
    } else if (beforeChat.current) {
      setSnap(beforeChat.current);
      beforeChat.current = null;
    }
  }, [activeTab, isSheet]); // eslint-disable-line react-hooks/exhaustive-deps

  const tabLabel: Record<string, string> = {
    planner: t.app.plannerTab,
    manual: t.app.manualTab,
    analytics: t.app.analyticsTab,
    advisor: t.app.aiAdvisorTab,
    rationale: t.app.rationaleTab,
  };

  return (
    <Sheet
      id="workspace-sheet"
      mode={isSheet ? 'sheet' : 'inline'}
      snap={snap}
      onSnapChange={setSnap}
      titleId="workspace-sheet-title"
      handleLabel={t.app.sheetHandle}
      headerHeight={HEADER_PX}
      peekHeight={WORKSPACE_SHEET_PEEK_PX}
      scrollBody={false}
      compactTitle={!demoShowing}
      title={demoShowing ? <DemoTourOverlay placement="sheet" /> : tabLabel[activeTab] ?? t.app.workspaceTabs}
      titleAction={
        demoShowing ? undefined : (
          <SunControlsToggle
            expanded={sunOpen}
            onToggle={() => {
              if (!sunOpen) setSnap((s) => sheetSnapForSunControls(s));
              setSunOpen(!sunOpen);
            }}
          />
        )
      }
    >
      <div className={isSheet ? 'min-h-0 shrink overflow-y-auto overscroll-contain px-4' : 'hidden'}>
        {isSheet && <PanelInspectCard placement="sheet" />}
        {isSheet && sunOpen && !demoShowing && (
          <div
            id="sun-controls"
            className="mb-2 max-h-[min(30dvh,16rem)] overflow-y-auto overscroll-contain rounded-xl border border-default bg-surface-2/60 p-3"
          >
            <SunControlsBody />
          </div>
        )}
        {isSheet && <TourInvite placement="sheet" />}
      </div>
      <ControlPanel variant={isSheet ? 'sheet' : 'side'} />
    </Sheet>
  );
}
