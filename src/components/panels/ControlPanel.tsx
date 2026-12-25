import { useState, useRef, useEffect } from 'react';
import { useLanguage } from '../../i18n/useLanguage';
import { useTabStore } from '../../store/useTabStore';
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
import { TabFlowBar } from './TabFlowBar';
import { PlanFirst } from './PlanFirst';
import { useSolarStore } from '../../store/useSolarStore';
import { useChosen } from '../../store/usePlanChoices';
import { Badge } from '../charts';
import {
  Building2,
  MessageCircle,
  BarChart3,
  HelpCircle,
  MousePointer,
  BookCheck,
} from 'lucide-react';

const TAB_PREFIX = 'workspace';

/**
 * The workspace tabs and their content. "side": the panel beside the 3D view (desktop, landscape).
 * "sheet": the same content inside the U4 bottom sheet, tabs row first. A rotation keeps this panel mounted
 * (see WorkspaceSheet); the open tab is also kept in the tab store.
 */
export function ControlPanel({ variant = 'side' }: { variant?: 'side' | 'sheet' }) {
  const { t } = useLanguage();
  const uiMode = usePreferencesStore((s) => s.uiMode);
  const [selectedTab, setActiveTab] = useState<WorkspaceTab>(() => useTabStore.getState().tab ?? 'planner');
  const activeTab = resolveTab(selectedTab, uiMode);
  const hasLayout = useSolarStore((s) => s.placedPanels.length > 0);
  const { ready } = useChosen();
  // Manual Studio builds a layout itself, so it only needs the place; the rest need a layout.
  const needsPlan = activeTab === 'manual' ? !ready : activeTab !== 'planner' && !hasLayout;
  const openReport = useReportStore((s) => s.openReport);
  const [isWide, setIsWide] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const setTab = useTabStore((s) => s.setTab);
  const tab = useTabStore((s) => s.tab);
  // Hidden, not unmounted: chat, drafts and the open tab are there when it comes back.
  const panelOpen = useTabStore((s) => s.panelOpen);
  const isHidden = variant === 'side' && !panelOpen;

  // Sync activeTab when the tab store switches tab
  useEffect(() => {
    if (tab && tab !== selectedTab) {
      setActiveTab(tab);
    }
  }, [tab, selectedTab]);

  // Initial tab notification on mount (the Planner on first load; the open tab after a layout switch)
  useEffect(() => {
    setTab(useTabStore.getState().tab ?? 'planner');
  }, [setTab]);

  // Reset scroll container to top whenever active tab changes
  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  }, [activeTab]);

  const tabItems: ReadonlyArray<TabItem<WorkspaceTab>> = [
    { id: 'planner', label: t.app.plannerTab, icon: <Building2 className="w-3.5 h-3.5" /> },
    { id: 'manual', tour: 'manual-tab', label: t.app.manualTab, icon: <MousePointer className="w-3.5 h-3.5" /> },
    { id: 'analytics', label: t.app.analyticsTab, icon: <BarChart3 className="w-3.5 h-3.5" /> },
    { id: 'rationale', label: t.app.rationaleTab, icon: <HelpCircle className="w-3.5 h-3.5" /> },
    { id: 'advisor', label: t.app.aiAdvisorTab, icon: <MessageCircle className="w-3.5 h-3.5" /> },
  ].filter((item) => isTabVisible(item.id as WorkspaceTab, uiMode)) as TabItem<WorkspaceTab>[];

  const handleTabChange = (tab: WorkspaceTab) => {
    setActiveTab(tab);
    setTab(tab);
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  };

  return (
    <aside
      id="planner-panel"
      tabIndex={-1}
      className={`workspace-panel ${
        variant === 'sheet'
          ? 'flex-1 min-h-0'
          : `${isWide && activeTab === 'advisor' ? 'lg:w-[680px] xl:w-[780px] 2xl:w-[860px]' : 'lg:w-[440px] xl:w-[480px]'} glass-panel bg-bg/98 border-l border-default z-10 transition-all duration-300 ease-in-out`
      } ${isHidden ? 'hidden' : 'flex'} flex-col overflow-hidden`}
    >
      {/* Top Segmented Tab Switcher */}
      <Tabs
        items={tabItems}
        value={activeTab}
        onChange={handleTabChange}
        label={t.app.workspaceTabs}
        idPrefix={TAB_PREFIX}
        className={`flex border-b border-default px-1.5 gap-1 shrink-0 overflow-x-auto max-sm:[&>button]:px-1 max-sm:[&_svg]:hidden ${
          tabItems.length > 4 ? '[&_svg]:hidden [&>button]:px-1' : ''
        }`}
      />

      {/* Content Body with Guaranteed Scroll Reset */}
      <div
        key={activeTab}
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
        {needsPlan && <PlanFirst onGo={() => handleTabChange('planner')} />}

        {activeTab === 'planner' && (uiMode === 'simple' ? <SimpleFlow /> : <SolarPlanner />)}

        {!needsPlan && activeTab === 'manual' && (
          <div className="space-y-4">
            <ManualLayoutPanel />
          </div>
        )}

        {!needsPlan && activeTab === 'analytics' && (
          <div className="space-y-3">
            <FinancialSummary onNavigateToPlanner={() => handleTabChange('planner')} />
            {uiMode === 'advanced' && <DetailViews />}
            {uiMode === 'advanced' && <Badge icon={BookCheck} label={t.controlPanel.engineeringAssumptions} tip="NREL • SREDA • NOAA" tone="text-info" />}
          </div>
        )}

        {!needsPlan && activeTab === 'advisor' && (
          <AiAdvisorPanel
            onOpenReportModal={openReport}
            isWide={isWide}
            onToggleWide={() => setIsWide((prev) => !prev)}
          />
        )}

        {!needsPlan && activeTab === 'rationale' && (
          <div className="space-y-4">
            <RecommendationCard onNavigateToPlanner={() => handleTabChange('planner')} />
          </div>
        )}
      </div>

      <TabFlowBar tab={activeTab} items={tabItems} onGo={handleTabChange} />
    </aside>
  );
}
