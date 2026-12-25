import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useSolarStore } from '../../store/useSolarStore';
import { useLanguage } from '../../i18n/useLanguage';
import { usePreferencesStore } from '../../store/usePreferencesStore';
import { nextTab, previousTab, TAB_FLOW } from '../../utils/visualData';
import type { WorkspaceTab } from '../../store/uiMode';
import type { TabItem } from '../ui/primitives/Tabs';

/** Walks the plan from one tab to the next. It appears once there is a layout to talk about. */
export function TabFlowBar({ tab, items, onGo }: { tab: WorkspaceTab; items: ReadonlyArray<TabItem<WorkspaceTab>>; onGo: (tab: WorkspaceTab) => void }) {
  const { t } = useLanguage();
  const advanced = usePreferencesStore((s) => s.uiMode === 'advanced');
  const hasPlan = useSolarStore((s) => s.placedPanels.length > 0 && s.layoutStatus === 'generated');
  // The Advanced planner has its own Back and Continue; a second button below them only competes.
  if (!hasPlan || !TAB_FLOW.includes(tab) || (tab === 'planner' && advanced)) return null;

  // The planner has its own Back and Continue, so it only needs the way onward.
  const back = tab === 'planner' ? null : previousTab(tab);
  const next = nextTab(tab);
  const item = (id: WorkspaceTab) => items.find((i) => i.id === id)!;

  return (
    <div data-testid="tab-flow" className="shrink-0 border-t border-default bg-bg p-2 flex items-center gap-2">
      {back && (
        <button type="button" onClick={() => onGo(back)} title={`${t.visual.back}: ${item(back).label}`} aria-label={`${t.visual.back}: ${item(back).label}`} className="min-h-11 min-w-11 rounded-xl border border-control text-secondary hover:text-primary flex items-center justify-center">
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        </button>
      )}
      <span className="flex-1 flex justify-center gap-1.5" aria-hidden="true">
        {TAB_FLOW.map((id) => (
          <span key={id} className={`h-1.5 rounded-full transition-all ${id === tab ? 'w-6 bg-accent' : 'w-1.5 bg-slate-600'}`} />
        ))}
      </span>
      {next && (
        <button type="button" data-testid="tab-next" onClick={() => onGo(next)} title={`${t.visual.next}: ${item(next).label}`} aria-label={`${t.visual.next}: ${item(next).label}`} className="min-h-11 px-4 rounded-xl bg-action hover:bg-action-hover text-onaction text-xs font-bold flex items-center gap-2 [&>svg]:w-4 [&>svg]:h-4">
          {item(next).icon}
          <span>{item(next).label}</span>
          <ArrowRight aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
