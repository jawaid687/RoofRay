import { useSolarStore } from '../../store/useSolarStore';
import { getConsumptionText, getStepError, PLANNER_STEPS, usePlannerStore } from '../../store/usePlannerStore';
import { useLanguage } from '../../i18n/useLanguage';
import { Zap, Home, Building2 } from 'lucide-react';

export function EnergyDemandCard() {
  const { t } = useLanguage();
  const monthlyConsumptionKWh = useSolarStore((s) => s.monthlyConsumptionKWh);
  const draft = usePlannerStore((s) => s.consumptionDraft);
  const attempted = usePlannerStore((s) => s.attemptedStep === PLANNER_STEPS.energy);
  const typeConsumption = usePlannerStore((s) => s.typeConsumption);
  const blurConsumption = usePlannerStore((s) => s.blurConsumption);
  const choosePreset = usePlannerStore((s) => s.choosePreset);

  const text = getConsumptionText(draft, monthlyConsumptionKWh);
  const invalid = getStepError(PLANNER_STEPS.energy, true, text) !== null;
  const showError = invalid && (attempted || !!draft?.touched);

  const presets = [
    { label: t.energyDemand.presets.apartment, kwh: 450, icon: Home },
    { label: t.energyDemand.presets.townhouse, kwh: 650, icon: Home },
    { label: t.energyDemand.presets.familyHome, kwh: 950, icon: Home },
    { label: t.energyDemand.presets.commercial, kwh: 2400, icon: Building2 },
  ];

  return (
    <div data-tour="usage" className="space-y-5">
      <div className="space-y-1.5">
        <label htmlFor="planner-consumption" className="text-xs font-semibold text-secondary flex items-center gap-1.5">
          <Zap className="w-4 h-4 text-accent" />
          {t.energyDemand.monthlyConsumption}
        </label>
        <p className="text-xs text-muted">{t.planner.usageHelp}</p>
        <div className="relative">
          <input
            id="planner-consumption"
            type="number"
            inputMode="numeric"
            min={100}
            max={25000}
            step={50}
            value={text}
            onChange={(e) => typeConsumption(e.target.value)}
            onBlur={blurConsumption}
            aria-invalid={showError}
            aria-describedby={showError ? 'planner-consumption-error' : undefined}
            className={`w-full bg-surface-1 border rounded-xl px-3 py-2.5 pr-20 text-xl font-bold tabular-nums text-white focus:outline-none focus:border-amber-400 ${
              showError ? 'border-red-500' : 'border-control'
            }`}
          />
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-secondary tabular-nums pointer-events-none">
            kWh/mo
          </span>
        </div>
        {showError && (
          <p id="planner-consumption-error" role="alert" className="text-xs text-danger">
            {t.planner.errors.consumption}
          </p>
        )}
        <div className="flex items-center justify-between text-xs text-secondary">
          <span>{t.energyDemand.annualConsumption}</span>
          <span className="font-bold tabular-nums text-accent">
            {invalid ? '—' : `${(monthlyConsumptionKWh * 12).toLocaleString()} ${t.common.kwhPerYear}`}
          </span>
        </div>
      </div>

      <div className="space-y-2">
        <div className="text-xs text-secondary">{t.planner.quickPresets}</div>
        <div className="grid grid-cols-2 gap-2">
          {presets.map((preset) => {
            const Icon = preset.icon;
            const selected = !invalid && monthlyConsumptionKWh === preset.kwh;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => choosePreset(preset.kwh)}
                aria-pressed={selected}
                className={`p-3 rounded-xl text-left transition-colors border flex items-center gap-2.5 ${
                  selected ? 'border-amber-500 bg-amber-500/10' : 'border-default bg-surface-1 hover:bg-surface-2'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${selected ? 'text-accent' : 'text-secondary'}`} />
                <span className="min-w-0">
                  <span className="block text-xs font-semibold text-primary">{preset.label}</span>
                  <span className="block text-xs tabular-nums text-secondary">{preset.kwh} kWh</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
