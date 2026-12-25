import { ChevronRight } from 'lucide-react';
import { useLanguage } from '../../i18n/useLanguage';
import { useTabStore } from '../../store/useTabStore';

/**
 * The handle on the edge between the 3D view and the side panel: one arrow, no words on screen. It stays the
 * same button at the view's right edge in both states, so keyboard focus is kept.
 */
export function SidePanelToggle() {
  const { t } = useLanguage();
  const panelOpen = useTabStore((s) => s.panelOpen);
  const setPanelOpen = useTabStore((s) => s.setPanelOpen);
  const name = panelOpen ? t.app.hidePanel : t.app.showPanel;

  return (
    <button
      type="button"
      data-testid="side-panel-toggle"
      onClick={() => setPanelOpen(!panelOpen)}
      aria-expanded={panelOpen}
      aria-controls="planner-panel"
      aria-label={name}
      title={name}
      // The unseen margin makes the narrow handle finger-sized.
      className="glass-panel absolute right-0 top-1/2 -translate-y-1/2 z-20 w-6 h-14 flex items-center justify-center rounded-l-lg !border-r-0 text-secondary hover:text-primary transition-colors before:absolute before:-inset-y-1 before:-left-5 before:right-0 before:content-[''] lg:before:-left-1"
    >
      <ChevronRight className="w-4 h-4 shrink-0" aria-hidden="true" />
    </button>
  );
}
