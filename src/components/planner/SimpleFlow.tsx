import { useSolarStore } from '../../store/useSolarStore';
import { useChosen } from '../../store/usePlanChoices';
import { hasCustomSettings } from '../../store/simpleFlow';
import { useLanguage } from '../../i18n/useLanguage';
import { LocationPicker } from '../panels/LocationTimeCard';
import { BuildingPicker } from '../panels/BuildingInspector';
import { EnergyDemandCard } from '../panels/EnergyDemandCard';
import { GenerateButton, LayoutFeedback, OptimizationCard } from '../panels/OptimizationCard';
import { RoofCheck } from './RoofCheck';

/** Simple Mode's Planner: choose the place, see the roof checked, say the use and design, on one page. */
export function SimpleFlow() {
  const { t } = useLanguage();
  const { ready } = useChosen();
  const custom = useSolarStore((s) => hasCustomSettings(s, useSolarStore.getInitialState()));
  return (
    <div data-testid="simple-flow" data-tour="planner" className="flex-1 min-h-0 flex flex-col">
      <h2 className="sr-only">{t.app.plannerTab}</h2>
      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden p-4 space-y-4">
        <LocationPicker />
        <BuildingPicker error={null} />

        {!ready ? (
          <p data-testid="choose-first" className="rounded-xl border border-dashed border-control p-4 text-center text-sm text-primary">
            {t.visual.chooseBoth}
          </p>
        ) : (
          <>
            <RoofCheck />
            <EnergyDemandCard />
            <OptimizationCard />
            <LayoutFeedback />
            {custom && <p className="text-xs text-info">{t.simple.customInUse}</p>}
          </>
        )}
      </div>

      {ready && (
        <div className="shrink-0 border-t border-default bg-bg p-3 max-lg:py-2 flex">
          <GenerateButton />
        </div>
      )}
    </div>
  );
}
