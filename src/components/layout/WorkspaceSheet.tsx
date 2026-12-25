import { useEffect, useRef, useState } from 'react';
import { Sheet, useViewportHeight } from '../ui/primitives/Sheet';
import { getSheetHeights, SheetSnap } from '../ui/primitives/sheetSnap';
import type { WorkspaceLayout } from './workspaceLayout';
import { ControlPanel } from '../panels/ControlPanel';
import { PanelInspectCard } from '../ui/PanelInspectCard';
import { StartCard } from '../ui/StartCard';
import { DemoTourOverlay } from '../ui/DemoTourOverlay';
import { SunControlsBody, SunControlsToggle } from './ViewportControls';
import { useLanguage } from '../../i18n/useLanguage';
import { useGuidanceStore } from '../../store/useGuidanceStore';
import { useSolarStore } from '../../store/useSolarStore';
import { usePanelInspect } from '../../three/panelInspect';
import { WORKSPACE_SHEET_PEEK_PX, getInitialSheetSnap, guideNeedsSunControls, sheetSnapAfterInspect, sheetSnapForGuide, sheetSnapForSunControls, sheetViewShiftPx } from './workspaceLayout';
import { useSheetViewShift } from './useWorkspaceLayout';
import { getTutorialSteps } from '../../config/tutorialContent';

/** Matches the header's h-header (56 px); the full snap stops below it. */
const HEADER_PX = 56;

/**
 * U4: the one bottom sheet of the phone and portrait-tablet workspace. It overlays the 3D view (the
 * canvas is never resized). Title row: the open tab's name (the demo banner while the demo runs) and
 * the sun/time button. Below it, in order: the tapped panel's figures, the sun controls when opened,
 * the first-run card, then the workspace tabs and the open tab's content, which scrolls on its own.
 *
 * It is rendered in both layouts at the same place in the tree: in the side layout the sheet is
 * "inline" (display: contents) and only the ControlPanel shows, beside the 3D view. So rotating across
 * the breakpoint never remounts the ControlPanel (AI chat, drafts and the open tab survive).
 */
export function WorkspaceSheet({ layout }: { layout: WorkspaceLayout }) {
  const isSheet = layout === 'sheet';
  const { t } = useLanguage();
  const activeTab = useGuidanceStore((s) => s.activeSectionTab);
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

  // A guide or the reopened start card must be in view: lift the sheet, and open the sun controls
  // for the steps that point at them.
  const guideSection = useGuidanceStore((s) => s.activeTutorial);
  const guideStep = useGuidanceStore((s) => s.tutorialStepIndex);
  const startCardOpen = useGuidanceStore((s) => s.isStartCardOpen);
  const wasStartCardOpen = useRef(startCardOpen);
  useEffect(() => {
    const reopened = startCardOpen && !wasStartCardOpen.current;
    wasStartCardOpen.current = startCardOpen;
    if (!isSheet || (!guideSection && !reopened)) return;
    setSnap((s) => sheetSnapForGuide(s));
    if (guideSection && guideNeedsSunControls(getTutorialSteps(guideSection, 'en')[guideStep]?.targetSelector)) setSunOpen(true);
  }, [guideSection, guideStep, startCardOpen]); // eslint-disable-line react-hooks/exhaustive-deps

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
        {isSheet && <StartCard placement="sheet" />}
      </div>
      <ControlPanel variant={isSheet ? 'sheet' : 'side'} />
    </Sheet>
  );
}
