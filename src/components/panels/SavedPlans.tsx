import { useState, useSyncExternalStore } from 'react';
import { ChevronDown } from 'lucide-react';
import { useLanguage } from '../../i18n/useLanguage';
import { localizeBuildingName, localizeCity } from '../../i18n/localize';
import { getProjectPersistence, type SavedPlan } from '../../store/projectPersistence';
import { openPlan } from '../../store/useBuildingSwitch';
import { useSolarStore } from '../../store/useSolarStore';
import { fillText } from '../../utils/economicsView';
import { Menu } from '../ui/primitives/Menu';

const NO_PLANS: readonly SavedPlan[] = [];
const noop = () => () => {};

/** A small list of the plans kept from other buildings, earlier edits or before the demo. One tap opens one. */
export function SavedPlans() {
  const { t } = useLanguage();
  const session = getProjectPersistence();
  const plans = useSyncExternalStore(
    session ? session.subscribeSaveStatus : noop,
    () => session?.savedPlans() ?? NO_PLANS,
    () => NO_PLANS
  );
  const buildings = useSolarStore((s) => s.buildings);
  const currentCity = useSolarStore((s) => s.location.city);
  const generating = useSolarStore((s) => s.layoutStatus === 'generating');
  // The list that was showing when opening failed; a new list clears the message.
  const [failedOn, setFailedOn] = useState<readonly SavedPlan[] | null>(null);
  const copy = t.savedPlans;
  const locale = t.colony.locale;

  if (!session || plans.length === 0) return null;

  /** Panels alone, unless the city or another plan for the same building needs telling apart. */
  const detailOf = (plan: SavedPlan) => {
    const parts = [fillText(copy.panels, { n: plan.panelCount.toLocaleString(locale) })];
    if (plan.city !== currentCity) parts.unshift(localizeCity(plan.city, t));
    if (plans.some((other) => other !== plan && other.buildingId === plan.buildingId)) {
      parts.push(new Date(plan.savedAt).toLocaleString(locale, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }));
    }
    return parts.join(' · ');
  };

  return (
    <div data-testid="saved-plans" className="flex items-center gap-2">
      {failedOn === plans && <span role="alert" className="text-xs text-danger">{copy.failed}</span>}
      <Menu
        id="saved-plans-menu"
        label={copy.title}
        icon={<>{copy.title}<ChevronDown className="w-3.5 h-3.5" aria-hidden="true" /></>}
        className="ui-touch-target max-lg:min-h-11 max-lg:-my-3 inline-flex items-center gap-1 rounded text-xs font-semibold text-accent hover:underline underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        entries={plans.map((plan) => {
          const building = buildings.find((b) => b.id === plan.buildingId);
          return {
            id: plan.id,
            label: building ? localizeBuildingName(building, t) : plan.buildingId,
            detail: detailOf(plan),
            icon: null,
            disabled: generating,
            onSelect: () => setFailedOn(openPlan(plan.id) ? null : session.savedPlans()),
          };
        })}
      />
    </div>
  );
}
