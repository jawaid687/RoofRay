import { useState, useRef, useEffect } from 'react';
import { useLanguage } from '../../i18n/useLanguage';
import { useGuidanceStore } from '../../store/useGuidanceStore';
import { SolarPlanner } from '../planner/SolarPlanner';
import { FinancialSummary } from './FinancialSummary';
import { RecommendationCard } from './RecommendationCard';
import { ManualLayoutPanel } from './ManualLayoutPanel';
import { AiAdvisorPanel } from './AiAdvisorPanel';
import { SolarReportModal } from '../ui/SolarReportModal';
import {
  Building2,
  Sparkles,
  BarChart3,
  HelpCircle,
  MousePointer,
} from 'lucide-react';

export function ControlPanel() {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<'planner' | 'manual' | 'analytics' | 'advisor' | 'rationale'>('planner');
  const [isReportOpen, setIsReportOpen] = useState(false);
  const [isWide, setIsWide] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const notifyTabChange = useGuidanceStore((s) => s.notifyTabChange);
  const activeSectionTab = useGuidanceStore((s) => s.activeSectionTab);

  // Sync activeTab when guidance store switches tab
  useEffect(() => {
    if (activeSectionTab && activeSectionTab !== activeTab) {
      setActiveTab(activeSectionTab);
    }
  }, [activeSectionTab, activeTab]);

  // Initial tab notification on mount
  useEffect(() => {
    notifyTabChange('planner');
  }, [notifyTabChange]);

  // Reset scroll container to top whenever active tab changes
  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  }, [activeTab]);

  const handleTabChange = (tab: 'planner' | 'manual' | 'analytics' | 'advisor' | 'rationale') => {
    setActiveTab(tab);
    notifyTabChange(tab);
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  };

  return (
    <aside className={`w-full ${isWide && activeTab === 'advisor' ? 'lg:w-[680px] xl:w-[780px] 2xl:w-[860px]' : 'lg:w-[440px] xl:w-[480px]'} h-[calc(100vh-var(--header-height))] glass-panel bg-bg/98 border-l border-default flex flex-col shrink-0 z-10 overflow-hidden transition-all duration-300 ease-in-out`}>
      {/* Top Segmented Tab Switcher */}
      <div className="flex border-b border-default bg-bg p-1.5 gap-1 shrink-0 overflow-x-auto">
        <button
          onClick={() => handleTabChange('planner')}
          className={`flex-1 py-1.5 px-2 rounded-lg text-xs flex items-center justify-center gap-1.5 transition-all whitespace-nowrap ${
            activeTab === 'planner'
              ? 'bg-surface-2 text-accent font-semibold border border-strong/80 shadow-sm'
              : 'text-secondary hover:text-primary hover:bg-surface-1/60 border border-transparent font-medium'
          }`}
        >
          <Building2 className="w-3.5 h-3.5" />
          <span>{t.app.plannerTab}</span>
        </button>

        <button
          onClick={() => handleTabChange('manual')}
          className={`flex-1 py-1.5 px-2 rounded-lg text-xs flex items-center justify-center gap-1.5 transition-all whitespace-nowrap ${
            activeTab === 'manual'
              ? 'bg-surface-2 text-accent font-semibold border border-strong/80 shadow-sm'
              : 'text-secondary hover:text-primary hover:bg-surface-1/60 border border-transparent font-medium'
          }`}
        >
          <MousePointer className="w-3.5 h-3.5" />
          <span>{t.app.manualTab}</span>
        </button>

        <button
          onClick={() => handleTabChange('analytics')}
          className={`flex-1 py-1.5 px-2 rounded-lg text-xs flex items-center justify-center gap-1.5 transition-all whitespace-nowrap ${
            activeTab === 'analytics'
              ? 'bg-surface-2 text-accent font-semibold border border-strong/80 shadow-sm'
              : 'text-secondary hover:text-primary hover:bg-surface-1/60 border border-transparent font-medium'
          }`}
        >
          <BarChart3 className="w-3.5 h-3.5" />
          <span>{t.app.analyticsTab}</span>
        </button>

        <button
          onClick={() => handleTabChange('advisor')}
          className={`flex-1 py-1.5 px-2 rounded-lg text-xs flex items-center justify-center gap-1.5 transition-all whitespace-nowrap ${
            activeTab === 'advisor'
              ? 'bg-surface-2 text-accent font-semibold border border-strong/80 shadow-sm'
              : 'text-secondary hover:text-primary hover:bg-surface-1/60 border border-transparent font-medium'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 text-accent" />
          <span>{t.app.aiAdvisorTab}</span>
        </button>

        <button
          onClick={() => handleTabChange('rationale')}
          className={`flex-1 py-1.5 px-2 rounded-lg text-xs flex items-center justify-center gap-1.5 transition-all whitespace-nowrap ${
            activeTab === 'rationale'
              ? 'bg-surface-2 text-accent font-semibold border border-strong/80 shadow-sm'
              : 'text-secondary hover:text-primary hover:bg-surface-1/60 border border-transparent font-medium'
          }`}
        >
          <HelpCircle className="w-3.5 h-3.5" />
          <span>{t.app.rationaleTab}</span>
        </button>
      </div>

      {/* Content Body with Guaranteed Scroll Reset */}
      <div
        ref={scrollContainerRef}
        className={`flex-1 ${
          activeTab === 'advisor' || activeTab === 'planner'
            ? 'min-h-0 overflow-hidden flex flex-col p-0'
            : 'overflow-y-auto p-3.5 space-y-3'
        }`}
      >
        {activeTab === 'planner' && <SolarPlanner />}

        {activeTab === 'manual' && (
          <div className="space-y-4">
            <ManualLayoutPanel />
          </div>
        )}

        {activeTab === 'analytics' && (
          <div className="space-y-3">
            <FinancialSummary onNavigateToPlanner={() => handleTabChange('planner')} />
            <div className="p-2.5 rounded-lg bg-surface-1 border border-default/80 text-xs text-secondary flex items-center justify-between">
              <span className="font-medium text-secondary">{t.controlPanel.engineeringAssumptions}</span>
              <span className="font-mono text-info">NREL • SREDA • NOAA</span>
            </div>
          </div>
        )}

        {activeTab === 'advisor' && (
          <AiAdvisorPanel
            onOpenReportModal={() => setIsReportOpen(true)}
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

      {/* Exportable Solar Recommendation Report Modal */}
      <SolarReportModal
        isOpen={isReportOpen}
        onClose={() => setIsReportOpen(false)}
      />
    </aside>
  );
}
