import { useState, useRef, useEffect } from 'react';
import { useLanguage } from '../../i18n/useLanguage';
import { useGuidanceStore } from '../../store/useGuidanceStore';
import { SolarPlanner } from '../planner/SolarPlanner';
import { SimpleFlow } from '../planner/SimpleFlow';
import { DetailViews } from '../analytics/DetailViews';
import { FinancialSummary } from './FinancialSummary';
import { RecommendationCard } from './RecommendationCard';
import { ManualLayoutPanel } from './ManualLayoutPanel';
import { AiAdvisorPanel } from './AiAdvisorPanel';
import { useReportStore } from '../../store/useReportStore';
import { usePreferencesStore } from '../../store/usePreferencesStore';
import { isTabVisible, resolveTab, WorkspaceTab } from '../../store/uiMode';
import { Tabs, TabItem, tabId, tabPanelId } from '../ui/primitives/Tabs';
import {
  Building2,
  Sparkles,
  BarChart3,
  HelpCircle,
  MousePointer,
} from 'lucide-react';

const TAB_PREFIX = 'workspace';

/**
 * The workspace tabs and their content. "side": the panel beside the 3D view (desktop, landscape).
 * "sheet": the same content inside the U4 bottom sheet, tabs row first. A rotation keeps this panel mounted
 * (see WorkspaceSheet); the open tab is also kept in the guidance store.
 */
export function ControlPanel({ variant = 'side' }: { variant?: 'side' | 'sheet' }) {
  const { t } = useLanguage();
  const uiMode = usePreferencesStore((s) => s.uiMode);
  const [selectedTab, setActiveTab] = useState<WorkspaceTab>(() => useGuidanceStore.getState().activeSectionTab ?? 'planner');
  const activeTab = resolveTab(selectedTab, uiMode);
  const openReport = useReportStore((s) => s.openReport);
  const [isWide, setIsWide] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const notifyTabChange = useGuidanceStore((s) => s.notifyTabChange);
  const activeSectionTab = useGuidanceStore((s) => s.activeSectionTab);

  // Sync activeTab when guidance store switches tab
  useEffect(() => {
    if (activeSectionTab && activeSectionTab !== selectedTab) {
      setActiveTab(activeSectionTab);
    }
  }, [activeSectionTab, selectedTab]);

  // Initial tab notification on mount (the Planner on first load; the open tab after a layout switch)
  useEffect(() => {
    notifyTabChange(useGuidanceStore.getState().activeSectionTab ?? 'planner');
  }, [notifyTabChange]);

  // Reset scroll container to top whenever active tab changes
  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  }, [activeTab]);

  const tabItems: ReadonlyArray<TabItem<WorkspaceTab>> = [
    { id: 'planner', label: t.app.plannerTab, icon: <Building2 className="w-3.5 h-3.5" /> },
    { id: 'manual', label: t.app.manualTab, icon: <MousePointer className="w-3.5 h-3.5" /> },
    { id: 'analytics', label: t.app.analyticsTab, icon: <BarChart3 className="w-3.5 h-3.5" /> },
    { id: 'advisor', label: t.app.aiAdvisorTab, icon: <Sparkles className="w-3.5 h-3.5 text-accent" /> },
    { id: 'rationale', label: t.app.rationaleTab, icon: <HelpCircle className="w-3.5 h-3.5" /> },
  ].filter((item) => isTabVisible(item.id as WorkspaceTab, uiMode)) as TabItem<WorkspaceTab>[];

  const handleTabChange = (tab: WorkspaceTab) => {
    setActiveTab(tab);
    notifyTabChange(tab);
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  };

  return (
    <aside
      className={`workspace-panel ${
        variant === 'sheet'
          ? 'flex-1 min-h-0'
          : `${isWide && activeTab === 'advisor' ? 'lg:w-[680px] xl:w-[780px] 2xl:w-[860px]' : 'lg:w-[440px] xl:w-[480px]'} glass-panel bg-bg/98 border-l border-default z-10 transition-all duration-300 ease-in-out`
      } flex flex-col overflow-hidden`}
    >
      {/* Top Segmented Tab Switcher */}
      <Tabs
        items={tabItems}
        value={activeTab}
        onChange={handleTabChange}
        label={t.app.workspaceTabs}
        idPrefix={TAB_PREFIX}
        className="flex border-b border-default bg-bg p-1.5 gap-1 shrink-0 overflow-x-auto"
      />

      {/* Content Body with Guaranteed Scroll Reset */}
      <div
        ref={scrollContainerRef}
        id={tabPanelId(TAB_PREFIX)}
        role="tabpanel"
        aria-labelledby={tabId(TAB_PREFIX, activeTab)}
        className={`flex-1 ${
          activeTab === 'advisor' || activeTab === 'planner'
            ? 'min-h-0 overflow-hidden flex flex-col p-0'
            : 'overflow-y-auto p-3.5 space-y-3'
        }`}
      >
        {activeTab === 'planner' && (uiMode === 'simple' ? <SimpleFlow /> : <SolarPlanner />)}

        {activeTab === 'manual' && (
          <div className="space-y-4">
            <ManualLayoutPanel />
          </div>
        )}

        {activeTab === 'analytics' && (
          <div className="space-y-3">
            <FinancialSummary onNavigateToPlanner={() => handleTabChange('planner')} />
            {uiMode === 'advanced' && <DetailViews />}
            <div className="p-2.5 rounded-lg bg-surface-1 border border-default/80 text-xs text-secondary flex items-center justify-between">
              <span className="font-medium text-secondary">{t.controlPanel.engineeringAssumptions}</span>
              <span className="font-mono text-info">NREL • SREDA • NOAA</span>
            </div>
          </div>
        )}

        {activeTab === 'advisor' && (
          <AiAdvisorPanel
            onOpenReportModal={openReport}
            isWide={isWide}
            onToggleWide={() => setIsWide((prev) => !prev)}
          />
        )}

        {activeTab === 'rationale' && (
          <div className="space-y-4">
            <RecommendationCard onNavigateToPlanner={() => handleTabChange('planner')} />
          </div>
        )}
      </div>
    </aside>
  );
}
