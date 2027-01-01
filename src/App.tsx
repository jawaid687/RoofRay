import { flushSync } from 'react-dom';
import { lazy, Suspense, useEffect, useState } from 'react';
import { Header } from './components/layout/Header';
import { Scene } from './three/Scene';
import { ViewportControls } from './components/layout/ViewportControls';
import { SidePanelToggle } from './components/layout/SidePanelToggle';
import { useTabStore } from './store/useTabStore';
import { PanelInspectCard } from './components/ui/PanelInspectCard';
import { CameraResetChip } from './components/ui/HeatmapLegend';
import { DemoTourOverlay } from './components/ui/DemoTourOverlay';
import { TourInvite } from './tour/TourInvite';
import { useTourStore } from './tour/tourStore';
import { SolarReportModal } from './components/ui/SolarReportModal';
import { useReportStore } from './store/useReportStore';
import { useLanguage } from './i18n/useLanguage';
import { shouldHandleGlobalShortcut } from './hooks/dialogFocus';
import { useSolarStore } from './store/useSolarStore';
import { getProjectPersistence, shouldApplyUrlBuilding, shouldApplyUrlCity } from './store/projectPersistence';
import { readPlanFromHash } from './store/shareLink';
import { SaveStatusNotice } from './components/ui/SaveStatusNotice';
import { BuildingSwitchDialog } from './components/ui/BuildingSwitchDialog';
import { useBuildingSwitch } from './store/useBuildingSwitch';
import { WorkspaceSheet } from './components/layout/WorkspaceSheet';
import { useWorkspaceLayout } from './components/layout/useWorkspaceLayout';
import { getOverlayPlan } from './components/layout/workspaceLayout';
import { canEditByHand } from './store/uiMode';

// Loaded the first time a tour starts.
// A failed download ends the tour quietly rather than taking the workspace down with it.
const TourOverlay = lazy(() =>
  import('./tour/TourOverlay').catch(() => {
    useTourStore.getState().interrupt();
    return { default: () => null };
  }),
);

export function App() {
  const { t } = useLanguage();
  const [viewport, setViewport] = useState<HTMLDivElement | null>(null);
  const touring = useTourStore((s) => s.tour !== null);
  // Leaving the workspace ends a tour without counting it as dismissed.
  useEffect(() => () => useTourStore.getState().interrupt(), []);
  // The guide points at things in the side panel.
  useEffect(() => {
    if (touring) useTabStore.getState().setPanelOpen(true);
  }, [touring]);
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
      const guide = params.get('guide');
      if (tour === 'true' || guide === 'true') {
        // Used once: reloading the page must not start it again over the person's own plan.
        params.delete('tour');
        params.delete('guide');
        const rest = params.toString();
        window.history.replaceState(window.history.state, '', `${window.location.pathname}${rest ? `?${rest}` : ''}${window.location.hash}`);
        setTimeout(() => {
          if (tour === 'true') startDemoTour();
          else useTourStore.getState().start('main');
        }, 500);
      }
    } catch (err) {
      console.warn('Failed to parse URL search params:', err);
    }
  }, [setCityPreset, setDate, setTimeOfDay, selectBuilding, setHeatmapMode, setSelectedMonth]);

  // A share link (#plan=...) opens the shared plan; the project it replaces is kept as a backup first.
  useEffect(() => {
    const code = readPlanFromHash(window.location.hash);
    if (!code) return;
    // Used once: a reload must not open the link again over later edits.
    window.history.replaceState(window.history.state, '', `${window.location.pathname}${window.location.search}`);
    void useSolarStore.getState().openSharedPlan(code).then((ok) => {
      if (!ok) console.warn('RoofRay: this plan link could not be opened; the current plan is unchanged.');
    });
  }, []);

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
        useTourStore.getState().tour !== null || useBuildingSwitch.getState().pending !== null;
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
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    resetToDefaultView,
    showHeatmap,
    setShowHeatmap,
    rotatePanel,
    deleteSelectedPanels,
    undo,
    redo,
    setSelectedPanelIds,
    placedPanels,
  ]);

  return (
    <div className="app-shell fixed inset-0 w-screen flex flex-col bg-bg text-primary overflow-hidden font-sans">
      <a href="#planner-panel" onClick={() => flushSync(() => useTabStore.getState().setPanelOpen(true))} className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-[80] focus:rounded-lg focus:bg-accent focus:px-3 focus:py-2 focus:text-sm focus:font-bold focus:text-slate-950">
        {t.app.skipToPlanner}
      </a>
      <h1 className="sr-only">RoofRay</h1>
      {/* Top Application Navigation Bar */}
      <Header />

      {/* First-visit tour offer: non-blocking, floats over the 3D view (in the sheet on phones) */}
      {overlays.tourInvite === 'canvas' && <TourInvite viewport={viewport} />}

      {/* Main Workspace Body. data-layout: "side" (panel beside the view) or "sheet" (view fills, sheet over it) */}
      <main className="workspace flex-1 min-h-0 w-full relative overflow-hidden" data-layout={layout}>
        {/* 3D Interactive Viewport: left on wide and landscape screens, full size under the sheet on portrait ones */}
        <div ref={setViewport} data-tour="roof-view" className="workspace-viewport relative overflow-hidden bg-bg">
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
          {layout === 'side' && <SidePanelToggle />}

        </div>

        {/* Analysis, Optimization & Economics Panel: in the bottom sheet, or beside the view (same instance) */}
        <WorkspaceSheet layout={layout} />
      </main>

      {touring && (
        <Suspense fallback={null}>
          <TourOverlay />
        </Suspense>
      )}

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
