import { useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { FolderOpen, X } from 'lucide-react';
import { useLanguage } from '../../i18n/useLanguage';
import { localizeBuildingName, localizeCity } from '../../i18n/localize';
import { getProjectPersistence, type SavedPlan } from '../../store/projectPersistence';
import { usePlannerStore } from '../../store/usePlannerStore';
import { useSolarStore } from '../../store/useSolarStore';
import { fillText } from '../../utils/economicsView';
import { Button, IconButton } from '../ui/primitives/Button';
import { Dialog } from '../ui/primitives/Dialog';

const NO_PLANS: readonly SavedPlan[] = [];
const noop = () => () => {};

/** Opens the plans kept from other buildings, earlier edits or before the demo. Hidden when there are none. */
export function SavedPlans() {
  const { t } = useLanguage();
  const session = getProjectPersistence();
  const plans = useSyncExternalStore(
    session ? session.subscribeSaveStatus : noop,
    () => session?.savedPlans() ?? NO_PLANS,
    () => NO_PLANS
  );
  const generating = useSolarStore((s) => s.layoutStatus === 'generating');
  const [open, setOpen] = useState(false);

  if (!session || (plans.length === 0 && !open)) return null;

  return (
    <>
      {plans.length > 0 && (
        <Button size="sm" data-testid="saved-plans" className="max-lg:min-h-11" disabled={generating} onClick={() => setOpen(true)}>
          <FolderOpen className="w-3.5 h-3.5" aria-hidden="true" />
          {fillText(t.savedPlans.button, { n: plans.length.toLocaleString(t.colony.locale) })}
        </Button>
      )}
      {/* Outside the panel, so the phone sheet cannot clip it. */}
      {open && createPortal(<SavedPlansDialog plans={plans} onClose={() => setOpen(false)} />, document.body)}
    </>
  );
}

function SavedPlansDialog({ plans, onClose }: { plans: readonly SavedPlan[]; onClose: () => void }) {
  const { t } = useLanguage();
  const buildings = useSolarStore((s) => s.buildings);
  const [failed, setFailed] = useState(false);
  const copy = t.savedPlans;
  const locale = t.colony.locale;

  const openPlan = (id: string) => {
    const session = getProjectPersistence();
    if (session?.openSavedPlan(id) !== 'restored') {
      setFailed(true);
      return;
    }
    // A number typed for the previous plan is not this plan's.
    usePlannerStore.setState({ consumptionDraft: null });
    void session.resumeAnalysis();
    onClose();
  };

  return (
    <Dialog
      onClose={onClose}
      labelledBy="saved-plans-title"
      backdropClassName="fixed inset-0 z-[70] flex items-center justify-center bg-[rgb(15_23_42/0.4)] dark:bg-black/60 p-4"
      className="glass-panel flex w-full max-w-md max-h-[85dvh] flex-col rounded-2xl border border-default bg-surface-1 text-primary shadow-2xl"
    >
      <div className="flex items-start justify-between gap-3 p-5 pb-3">
        <div>
          <h2 id="saved-plans-title" className="text-lg font-semibold">{copy.title}</h2>
          <p className="mt-1 text-sm text-secondary">{copy.description}</p>
        </div>
        <IconButton label={copy.close} icon={<X className="w-4 h-4" aria-hidden="true" />} onClick={onClose} className="shrink-0" />
      </div>
      {failed && <p role="alert" className="px-5 pb-3 text-sm text-danger">{copy.failed}</p>}
      <ul className="min-h-0 overflow-y-auto border-t border-default px-5">
        {plans.map((plan) => {
          const building = buildings.find((b) => b.id === plan.buildingId);
          const name = building ? localizeBuildingName(building, t) : plan.buildingId;
          const date = new Date(plan.savedAt).toLocaleString(locale, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
          return (
            <li key={plan.id} className="flex items-center justify-between gap-3 border-b border-default py-3 last:border-b-0">
              <div className="min-w-0">
                <p className="text-sm font-semibold break-words">{name}</p>
                <p className="text-xs text-secondary tabular-nums">
                  {fillText(copy.details, {
                    city: localizeCity(plan.city, t),
                    panels: plan.panelCount.toLocaleString(locale),
                    kw: plan.systemKW.toLocaleString(locale, { maximumFractionDigits: 1 }),
                  })}
                </p>
                <p className="text-xs text-secondary tabular-nums">{date}</p>
              </div>
              <Button className="shrink-0" aria-label={fillText(copy.openLabel, { building: name, date })} onClick={() => openPlan(plan.id)}>
                {copy.open}
              </Button>
            </li>
          );
        })}
      </ul>
    </Dialog>
  );
}
