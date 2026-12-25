import { ArrowRight, Building2 } from 'lucide-react';
import { useLanguage } from '../../i18n/useLanguage';

/** Shown by the other tabs while there is no plan to talk about. */
export function PlanFirst({ onGo }: { onGo: () => void }) {
  const { t } = useLanguage();
  return (
    <div data-testid="plan-first" className="m-3.5 p-6 rounded-2xl bg-surface-1/60 border border-default flex flex-col items-center gap-3 text-center">
      <Building2 className="w-8 h-8 text-accent" aria-hidden="true" />
      <p className="text-sm font-semibold text-primary">{t.visual.planFirst}</p>
      <button type="button" onClick={onGo} className="min-h-11 px-5 rounded-xl bg-action hover:bg-action-hover text-onaction text-sm font-bold inline-flex items-center gap-2">
        {t.visual.openPlanner}
        <ArrowRight className="w-4 h-4" aria-hidden="true" />
      </button>
    </div>
  );
}
