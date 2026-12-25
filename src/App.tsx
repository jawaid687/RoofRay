import { useEffect, useState } from 'react';
import { Header } from './components/layout/Header';
import { Scene } from './three/Scene';
import { ViewportControls } from './components/layout/ViewportControls';
import { PanelInspectCard } from './components/ui/PanelInspectCard';
import { CameraResetChip } from './components/ui/HeatmapLegend';
import { DemoTourOverlay } from './components/ui/DemoTourOverlay';
import { StartCard } from './components/ui/StartCard';
import { SpotlightTutorial } from './components/ui/SpotlightTutorial';
import { GuideHelpModal } from './components/ui/GuideHelpModal';
import { SolarReportModal } from './components/ui/SolarReportModal';
import { useReportStore } from './store/useReportStore';
import { useLanguage } from './i18n/useLanguage';
import { useGuidanceStore } from './store/useGuidanceStore';
import { shouldHandleGlobalShortcut } from './hooks/dialogFocus';
import { useSolarStore } from './store/useSolarStore';
import { getProjectPersistence, shouldApplyUrlBuilding, shouldApplyUrlCity } from './store/projectPersistence';
import { SaveStatusNotice } from './components/ui/SaveStatusNotice';
import { BuildingSwitchDialog } from './components/ui/BuildingSwitchDialog';
import { useBuildingSwitch } from './store/useBuildingSwitch';
import { WorkspaceSheet } from './components/layout/WorkspaceSheet';
import { useWorkspaceLayout } from './components/layout/useWorkspaceLayout';
import { getOverlayPlan } from './components/layout/workspaceLayout';
import { canEditByHand } from './store/uiMode';

export function App() {
  const { t } = useLanguage();
  const [viewport, setViewport] = useState<HTMLDivElement | null>(null);
  // U4: portrait screens below 1024px get the full-height 3D view and one bottom sheet
  const layout = useWorkspaceLayout();
  const overlays = getOverlayPlan(layout);
  const resetToDefaultView = useSolarStore((s) => s.resetToDefaultView);
  const showHeatmap = useSolarStore((s) => s.showHeatmap);
  const setShowHeatmap = useSolarStore((s) => s.setShowHeatmap);
  const startDemoTour = useSolarStore((s) => s.startDemoTour);
  const setCityPreset = useSolarStore((s) => s.setCityPreset);
  const setDate = useSolarStore((s) => s.setDate);
  const setTimeOfDay = useSolarStore((s) => s.setTimeOfDay);
  const selectBuilding = useSolarStore((s) => s.selectBuilding);
  const setHeatmapMode = useSolarStore((s) => s.setHeatmapMode);
  const setSelectedMonth = useSolarStore((s) => s.setSelectedMonth);

  // Initialize from URL search parameters if provided (e.g. ?city=syd&date=2026-12-21&time=12.0&mode=annual)
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const city = params.get('city');
      const date = params.get('date');
      const time = params.get('time');
      const bldg = params.get('building');
      const mode = params.get('mode');
      const month = params.get('month');
      const tour = params.get('tour');

      // A link that changes a restored project keeps that project as a backup first.
      const persistence = getProjectPersistence();
      const restored = persistence?.report.status === 'restored' || persistence?.report.status === 'restored_with_warnings';
      const restoredBuildingId = useSolarStore.getState().selectedBuildingId;
      if (persistence && restored && (city || (bldg && bldg !== restoredBuildingId))) {
        persistence.protectCurrent('opened_link');
      }

      // S1: the city is project data, so a link never changes a restored project's location.
      if (city && shouldApplyUrlCity(persistence?.report)) {
        setCityPreset(city);
      }
      if (date) {
        const parts = date.split('-').map(Number);
        if (parts.length === 3 && !Number.isNaN(parts[0])) {
          setDate(parts[0], parts[1], parts[2]);
        }
      }
      if (time !== null && !Number.isNaN(parseFloat(time))) {
        setTimeOfDay(parseFloat(time));
      }
      // Re-selecting the building a restored project is on would reset its panels and demand.
      if (bldg && shouldApplyUrlBuilding(bldg, useSolarStore.getState().selectedBuildingId, persistence?.report)) {
        selectBuilding(bldg);
      }
      if (mode === 'live' || mode === 'annual' || mode === 'monthly') {
        setHeatmapMode(mode);
      }
      if (month !== null && !Number.isNaN(parseInt(month, 10))) {
        setSelectedMonth(parseInt(month, 10));
      }
      persistence?.endProtectedChange();
      if (tour === 'true') {
        setTimeout(() => {
          startDemoTour();
        }, 500);
      }
    } catch (err) {
      console.warn('Failed to parse URL search params:', err);
    }
  }, [setCityPreset, setDate, setTimeOfDay, selectBuilding, setHeatmapMode, setSelectedMonth]);

  // A restored project's panels get their estimates once the workspace is open (runs once).
  useEffect(() => {
    void getProjectPersistence()?.resumeAnalysis();
  }, []);

  const rotatePanel = useSolarStore((s) => s.rotatePanel);
  const deleteSelectedPanels = useSolarStore((s) => s.deleteSelectedPanels);
  const undo = useSolarStore((s) => s.undo);
  const redo = useSolarStore((s) => s.redo);
  const setSelectedPanelIds = useSolarStore((s) => s.setSelectedPanelIds);
  const placedPanels = useSolarStore((s) => s.placedPanels);

  // Global keyboard shortcuts for pro demoing and manual placement (PRD FR-7)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Not while a dialog is open or while typing in a field
      const hasOpenModal = useReportStore.getState().isReportOpen ||
        useGuidanceStore.getState().isHelpModalOpen || useBuildingSwitch.getState().pending !== null;
      if (!shouldHandleGlobalShortcut(e.target as HTMLElement | null, hasOpenModal)) {
        return;
      }

      // Undo / Redo
      if ((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z')) {
        e.preventDefault();
        if (e.shiftKey) {
          redo();
        } else {
          undo();
        }
        return;
      }

      if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || e.key === 'Y')) {
        e.preventDefault();
        redo();
        return;
      }

      // Hand-editing keys work only in Manual Studio
      const canEdit = canEditByHand();

      // Select All panels
      if (canEdit && (e.ctrlKey || e.metaKey) && (e.key === 'a' || e.key === 'A')) {
        if (placedPanels.length > 0) {
          e.preventDefault();
          setSelectedPanelIds(placedPanels.map((p) => p.id));
        }
        return;
      }

      // Rotate / orientation toggle
      if (canEdit && (e.key === 'q' || e.key === 'Q' || e.key === 'e' || e.key === 'E' || e.key === 't' || e.key === 'T')) {
        rotatePanel();
        return;
      }

      // Delete selected panels
      if (canEdit && (e.key === 'Delete' || e.key === 'Backspace')) {
        deleteSelectedPanels();
        return;
      }

      if (e.key === 'r' || e.key === 'R') {
        resetToDefaultView();
      } else if (e.key === 'h' || e.key === 'H') {
        setShowHeatmap(!showHeatmap);
      } else if (e.code === 'Space' && (e.target as HTMLElement)?.tagName !== 'BUTTON') {
        // Space on a focused button presses that button; it must not also start the demo
        e.preventDefault();
        startDemoTour();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    resetToDefaultView,
    showHeatmap,
    setShowHeatmap,
    startDemoTour,
    rotatePanel,
    deleteSelectedPanels,
    undo,
    redo,
    setSelectedPanelIds,
    placedPanels,
  ]);

  return (
    <div className="app-shell fixed inset-0 w-screen flex flex-col bg-bg text-primary overflow-hidden font-sans">
      <a href="#planner-panel" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-[80] focus:rounded-lg focus:bg-accent focus:px-3 focus:py-2 focus:text-sm focus:font-bold focus:text-slate-950">
        {t.app.skipToPlanner}
      </a>
      <h1 className="sr-only">RoofRay</h1>
      {/* Top Application Navigation Bar */}
      <Header />

      {/* First-run introduction: non-blocking, floats over the 3D view (in the sheet on phones) */}
      {overlays.startCard === 'canvas' && <StartCard viewport={viewport} />}

      {/* Main Workspace Body. data-layout: "side" (panel beside the view) or "sheet" (view fills, sheet over it) */}
      <main className="workspace flex-1 min-h-0 w-full relative overflow-hidden" data-layout={layout}>
        {/* 3D Interactive Viewport: left on wide and landscape screens, full size under the sheet on portrait ones */}
        <div ref={setViewport} className="workspace-viewport relative overflow-hidden bg-bg">
          {/* Three.js R3F 3D Canvas */}
          <div role="group" aria-label={t.app.sceneLabel} className="absolute inset-0">
            <Scene />
          </div>

          {overlays.cameraReset === 'chip' && <CameraResetChip />}

          {/* Tapped panel details (touch) */}
          {overlays.panelInspect === 'canvas' && <PanelInspectCard />}

          {/* Floating Time of Day & Diurnal Lighting Controls */}
          {overlays.sunControls === 'canvas' && <ViewportControls />}

          {/* Automated Hackathon Demo Banner */}
          {overlays.demoBanner === 'canvas' && <DemoTourOverlay />}
          <SaveStatusNotice />

          {/* Subtle Viewport Watermark & Controls Tooltip */}
          {overlays.mouseHint && (
            <div
              data-tour="camera-controls"
              className="absolute top-4 right-4 z-10 pointer-events-none hidden lg:flex items-center gap-2 text-xs tabular-nums text-muted bg-bg/70 px-2.5 py-1 rounded-md border border-default/60"
            >
              <span>{t.viewportControls.mouseRotate}</span>
              <span>•</span>
              <span>{t.viewportControls.mousePan}</span>
              <span>•</span>
              <span>{t.viewportControls.mouseZoom}</span>
            </div>
          )}
        </div>

        {/* Analysis, Optimization & Economics Panel: in the bottom sheet, or beside the view (same instance) */}
        <WorkspaceSheet layout={layout} />
      </main>

      {/* Optional section guides, opened from Guide & Help */}
      <SpotlightTutorial />

      {/* Guide & Help Central Dialog */}
      <GuideHelpModal />

      {/* The one report dialog; the header and the AI Advisor both open it */}
      <ReportDialog />
      <BuildingSwitchDialog />
    </div>
  );
}

function ReportDialog() {
  const isReportOpen = useReportStore((s) => s.isReportOpen);
  const closeReport = useReportStore((s) => s.closeReport);
  return <SolarReportModal isOpen={isReportOpen} onClose={closeReport} />;
}

export default App;
