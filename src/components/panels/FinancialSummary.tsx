import { useSolarStore } from '../../store/useSolarStore';
import { useLanguage } from '../../i18n/useLanguage';
import { usePlannerStore } from '../../store/usePlannerStore';
import { startOnce } from '../../tour/tourSteps';
import { useTourStore } from '../../tour/tourStore';
import { usePreferencesStore } from '../../store/usePreferencesStore';
import { localizeStoreMessage } from '../../i18n/localize';
import { CUSTOM_EMISSION_SOURCE } from '../../calculations/emissions';
import { MonthlyEnergyChart } from '../economics/MonthlyEnergyChart';
import { SegmentedControl } from '../ui/SegmentedControl';
import { BarChart3, Building2, AlertTriangle, Settings2, RotateCcw, PiggyBank, Hourglass, TrendingUp, PlugZap, Wallet, Coins, CalendarDays, ArrowRight, Zap, PanelTop, Sun, Compass } from 'lucide-react';
import { Button } from '../ui/primitives/Button';
import { DetailViews } from '../analytics/DetailViews';
import { Badge, ChartCard, Columns, Donut, Legend, Stat } from '../charts';
import { getDefaultFinancialParams } from '../../utils/currency';
import { SIMULATION_ASSUMPTIONS } from '../../config/assumptions';
import { CurrencyCode } from '../../types';
import { getYieldBasisNote } from '../../calculations/yieldModel';
import {
  fillText,
  formatMoney,
  lifetimeBreakdown,
  monthlyBill,
  monthlyEnergy,
} from '../../utils/economicsView';

interface FinancialSummaryProps {
  onNavigateToPlanner?: () => void;
}

export function FinancialSummary({ onNavigateToPlanner }: FinancialSummaryProps) {
  const { t } = useLanguage();
  const advanced = usePreferencesStore((s) => s.uiMode === 'advanced');
  const pricesOpen = usePlannerStore((s) => s.open.prices);
  const setOpen = usePlannerStore((s) => s.setOpen);
  const energy = useSolarStore((s) => s.energyProfile);
  const financial = useSolarStore((s) => s.financialResult);
  const environmental = useSolarStore((s) => s.environmentalResult);
  const location = useSolarStore((s) => s.location);
  const selectedBuildingId = useSolarStore((s) => s.selectedBuildingId);
  const analysisResults = useSolarStore((s) => s.analysisResults);
  const placedPanels = useSolarStore((s) => s.placedPanels);
  const needTargetShortfall = useSolarStore((s) => s.needTargetShortfall);
  const optimizationMode = useSolarStore((s) => s.optimizationMode);
  const layoutStatus = useSolarStore((s) => s.layoutStatus);
  const analysisStatus = useSolarStore((s) => s.analysisStatus);
  const fallbackReason = useSolarStore((s) => s.getPanelYieldContext()?.weather.fallbackReason);

  const currency = useSolarStore((s) => s.currency);
  const setCurrency = useSolarStore((s) => s.setCurrency);
  const customElectricityTariff = useSolarStore((s) => s.customElectricityTariff);
  const customCostPerKW = useSolarStore((s) => s.customCostPerKW);
  const customBaseCost = useSolarStore((s) => s.customBaseCost);
  const customGridEmissionFactor = useSolarStore((s) => s.customGridEmissionFactor);
  const customExportCreditRatio = useSolarStore((s) => s.customExportCreditRatio);
  const setCustomFinancials = useSolarStore((s) => s.setCustomFinancials);
  const resetFinancialDefaults = useSolarStore((s) => s.resetFinancialDefaults);
  const loanTerms = useSolarStore((s) => s.loanTerms);
  const setLoanTerms = useSolarStore((s) => s.setLoanTerms);
  const backupSettings = useSolarStore((s) => s.backupSettings);
  const setBackupSettings = useSolarStore((s) => s.setBackupSettings);

  const defaults = getDefaultFinancialParams(currency);
  const activeTariff = customElectricityTariff ?? defaults.tariffPerKWh;
  const activeCostPerKW = customCostPerKW ?? defaults.costPerKW;
  const activeBaseCost = customBaseCost ?? defaults.baseInstallationCost;
  const activeEmissionFactor = customGridEmissionFactor ?? defaults.gridEmissionFactor;
  const activeExportCreditRatio = customExportCreditRatio ?? 0.5;

  const isBangladeshGrid = location.timezone === 'Asia/Dhaka' ||
    (location.latitude >= 20.5 && location.latitude <= 26.7 && location.longitude >= 88.0 && location.longitude <= 92.7);

  const copy = t.economics;
  // The savings headline and totals depend on the weather basis; say which one they use.
  const basisNote = getYieldBasisNote(energy.yieldBasis, fallbackReason);
  const basisText = {
    weatherAdjusted: t.financialSummary.yieldBasisWeatherAdjusted,
    clearSkyLoading: t.financialSummary.yieldBasisClearSkyLoading,
    clearSky: t.financialSummary.yieldBasisClearSky,
    mixed: t.financialSummary.yieldBasisMixed,
    unavailable: t.financialSummary.yieldBasisUnavailable,
  }[basisNote];
  const money = (amount: number | null | undefined) => formatMoney(amount, currency);
  const num = (value: number) => Math.round(value).toLocaleString();
  const visual = t.visual;
  const lifetime = lifetimeBreakdown(financial);
  const tariff = financial.tariffPerKWh ?? activeTariff;
  const slabs = financial.tariffModel === 'slab';
  const loan = financial.loan;
  const backup = energy.backup;
  const bill = financial.annualSavings != null && tariff > 0
    ? monthlyBill(energy.annualConsumptionKWh, tariff, financial.annualSavings, financial.monthlyBillBefore)
    : null;
  const months = monthlyEnergy(energy.monthlyGenerationKWh, energy.monthlyConsumptionKWh);
  const years = financial.paybackYears !== null ? fillText(copy.yearsValue, { years: financial.paybackYears }) : '—';
  const covered = Math.min(energy.annualGenerationKWh, energy.annualConsumptionKWh);
  const coveragePercent = `${energy.solarCoveragePercent}%`;
  const cashFlow = financial.cashFlow;
  const yearTicks: [string, string] | undefined = cashFlow
    ? [fillText(copy.yearTick, { year: cashFlow[0].year }), fillText(copy.yearTick, { year: cashFlow[cashFlow.length - 1].year })]
    : undefined;
  const analysis = selectedBuildingId ? analysisResults[selectedBuildingId] : undefined;
  const hasPanels = placedPanels.length > 0 && !!analysis && analysisStatus === 'analyzed';
  const isOutdated = layoutStatus === 'outdated';

  // Empty state when no solar layout exists
  if (!hasPanels) {
    return (
      <div data-tour="econ-capacity" className="p-6 rounded-2xl bg-surface-1/60 border border-default flex flex-col items-center gap-4">
        <Badge icon={BarChart3} label={t.financialSummary.emptyTitle} tip={t.financialSummary.emptyDesc} tone="text-accent" />
        {onNavigateToPlanner && (
          <button
            type="button"
            onClick={onNavigateToPlanner}
            title={t.financialSummary.goToPlanner}
            aria-label={t.financialSummary.goToPlanner}
            className="px-5 py-3 rounded-xl bg-action hover:bg-action-hover text-onaction inline-flex items-center gap-2"
          >
            <Building2 className="w-5 h-5" aria-hidden="true" />
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
      </div>
    );
  }

  const handleCurrencySwitch = (newCurrency: CurrencyCode) => {
    if (newCurrency !== currency) {
      setCurrency(newCurrency);
    }
  };

  return (
    <div className="space-y-3" data-testid="economics-visual">
      <div className="flex flex-wrap items-center gap-2">
        {isOutdated && <Badge icon={AlertTriangle} label={visual.titles.outdated} tip={`${t.financialSummary.outdatedTitle}. ${t.financialSummary.outdatedDesc}`} tone="text-warning" />}
        {needTargetShortfall && optimizationMode === 'need' && (
          <Badge
            icon={PlugZap}
            label={visual.titles.shortNeed}
            data-testid="need-target-shortfall"
            tone="text-warning"
            tip={fillText(t.optimization.needTargetExceedsRoof, {
              projected: num(energy.annualGenerationKWh),
              target: num(needTargetShortfall.targetAnnualKWh),
              pct: Math.round((energy.annualGenerationKWh / needTargetShortfall.targetAnnualKWh) * 1000) / 10,
            })}
          />
        )}
        {isOutdated && (
          <button
            type="button"
            data-testid="regenerate-outdated"
            onClick={() => usePlannerStore.getState().generate()}
            className="px-3 py-1.5 max-lg:min-h-11 rounded-lg bg-action hover:bg-action-hover text-onaction text-xs font-bold"
          >
            {t.optimization.regenerateLayout}
          </button>
        )}
        {advanced && (
          <Button data-testid="prices-guide" size="sm" onClick={() => useTourStore.getState().start('economics')}>
            <Compass className="w-4 h-4 text-accent" aria-hidden="true" />
            {t.tour.pricesReplay}
          </Button>
        )}
        <div className="ml-auto">
          <SegmentedControl
            label={t.financialSummary.currency}
            value={currency}
            onChange={handleCurrencySwitch}
            options={[
              { value: 'USD', label: '$' },
              { value: 'BDT', label: '৳' },
            ]}
          />
        </div>
      </div>

      {energy.panelCount > 0 && basisNote !== 'weatherAdjusted' && (
        <p data-testid="yield-basis-headline" className="text-xs text-accent">{basisText}</p>
      )}

      {bill && (
        <dl data-testid="monthly-bill" data-tour="econ-bill" className="border-y-2 border-accent text-sm">
          <div className="bill-line flex justify-between gap-3 px-1 py-2.5 border-b border-dashed border-strong">
            <dt className="text-secondary">{copy.billNow}</dt>
            <dd className="font-semibold text-primary tabular-nums">{money(bill.now)}</dd>
          </div>
          <div className="bill-line flex justify-between items-center gap-3 px-1 py-2.5">
            <dt className="text-secondary">{copy.billWithSolar}</dt>
            <dd className="text-xl font-bold text-accent tabular-nums">{money(bill.withSolar)}</dd>
          </div>
        </dl>
      )}
      {bill && (
        <p className="text-xs text-muted">{fillText(slabs ? copy.billNoteSlab : copy.billNote, { rate: `${currency === 'BDT' ? '৳' : '$'}${tariff}` })}</p>
      )}

      {loan && (
        <section data-testid="loan-card" aria-label={copy.loanTitle} className="rounded-xl border border-default bg-surface-1/60 p-3 space-y-2 text-sm">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-secondary">{copy.loanTitle}</h3>
          <dl className="grid grid-cols-2 gap-2">
            <div>
              <dt className="text-xs text-secondary">{copy.loanPayment}</dt>
              <dd data-testid="loan-payment" className="font-semibold text-primary tabular-nums">{money(loan.monthlyPayment)}</dd>
            </div>
            <div>
              <dt className="text-xs text-secondary">{copy.loanSavings}</dt>
              <dd data-testid="loan-savings" className="font-semibold text-primary tabular-nums">{money(loan.monthlySavings)}</dd>
            </div>
          </dl>
          <p data-testid="loan-net" className={`font-semibold ${loan.monthlyNet >= 0 ? 'text-accent' : 'text-warning'}`}>
            {fillText(loan.monthlyNet >= 0 ? copy.loanKeep : copy.loanExtra, { amount: money(Math.abs(loan.monthlyNet)) })}
          </p>
          <p className="text-xs text-muted">
            {fillText(copy.loanNote, { rate: loan.ratePercent, years: loan.years, down: loan.downPaymentPercent, interest: money(loan.totalInterest) })}
          </p>
          {advanced && <details className="text-xs">
            <summary className="cursor-pointer text-info">{copy.loanTerms}</summary>
            <div className="grid grid-cols-3 gap-2 pt-2">
              {([
                ['ratePercent', copy.loanRate, '0.5'],
                ['years', copy.loanYears, '1'],
                ['downPaymentPercent', copy.loanDown, '5'],
              ] as const).map(([key, label, step]) => (
                <label key={key} className="block">
                  <span className="text-secondary block mb-1">{label}</span>
                  <input
                    type="number"
                    min="0"
                    step={step}
                    value={loanTerms[key]}
                    onChange={(e) => setLoanTerms({ [key]: parseFloat(e.target.value) || 0 })}
                    className="w-full px-2 py-1 bg-surface-1 border border-control rounded-lg text-primary tabular-nums text-xs focus:outline-none focus:border-amber-400"
                  />
                </label>
              ))}
            </div>
          </details>}
        </section>
      )}

      {backup && (
        <section data-testid="backup-card" aria-label={copy.backupTitle} className="rounded-xl border border-default bg-surface-1/60 p-3 space-y-2 text-sm">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-secondary">{copy.backupTitle}</h3>
          <p data-testid="backup-hours" className="text-lg font-bold text-accent">{fillText(copy.backupHours, { hours: backup.hours.toFixed(1) })}</p>
          <p className="text-xs text-secondary">{fillText(copy.backupDetail, { battery: backup.batteryKWh, load: backup.essentialLoadW })}</p>
          <p className="text-xs text-secondary">{fillText(copy.backupRefill, { solar: backup.dailySolarKWh, refills: backup.refillsPerDay })}</p>
          <p className="text-xs text-muted">
            {fillText(copy.backupNote, { usable: Math.round(SIMULATION_ASSUMPTIONS.backupUsableShare * 100), eff: Math.round(SIMULATION_ASSUMPTIONS.backupInverterEfficiency * 100) })}
          </p>
          {advanced && <details className="text-xs">
            <summary className="cursor-pointer text-info">{copy.backupSettings}</summary>
            <div className="grid grid-cols-2 gap-2 pt-2">
              {([
                ['batteryKWh', copy.backupBattery, '1'],
                ['essentialLoadW', copy.backupLoad, '50'],
              ] as const).map(([key, label, step]) => (
                <label key={key} className="block">
                  <span className="text-secondary block mb-1">{label}</span>
                  <input
                    type="number"
                    min="0"
                    step={step}
                    value={backupSettings[key]}
                    onChange={(e) => setBackupSettings({ [key]: parseFloat(e.target.value) || 0 })}
                    className="w-full px-2 py-1 bg-surface-1 border border-control rounded-lg text-primary tabular-nums text-xs focus:outline-none focus:border-amber-400"
                  />
                </label>
              ))}
            </div>
          </details>}
        </section>
      )}

      <div data-testid="system-summary" className="grid grid-cols-3 gap-2 [&_svg]:hidden">
        <Stat icon={Zap} testId="system-size" title={visual.titles.system} value={`${energy.installedCapacityKW} kW`} />
        <Stat icon={PanelTop} testId="panel-count" title={visual.titles.placed} value={String(energy.panelCount)} />
        <Stat icon={Sun} testId="yearly-energy" title={visual.titles.yearlyEnergy} value={`${num(energy.annualGenerationKWh)} kWh`} />
      </div>

      <div data-tour="econ-savings" className="grid grid-cols-2 gap-2">
        <Stat icon={PiggyBank} testId="annual-savings" tone="text-accent" title={visual.titles.savings} value={money(financial.annualSavings)} />
        <div data-tour="econ-capex" className="grid">
          <Stat icon={Wallet} testId="installation-cost" title={visual.titles.cost} value={money(financial.totalSystemCost)} />
        </div>
        <Stat icon={Hourglass} testId="payback-years" title={visual.titles.payback} value={years} />
        <Stat icon={TrendingUp} testId="net-benefit" title={visual.titles.net} tone={lifetime && lifetime.net < 0 ? 'text-danger' : 'text-success'} value={money(lifetime?.net)} />
      </div>

      <button
        type="button"
        data-testid="assumed-use"
        onClick={onNavigateToPlanner}
        className="w-full min-h-11 rounded-xl border border-default bg-surface-1 px-3 py-2 flex items-center justify-between gap-2 text-xs text-secondary hover:border-accent"
      >
        <span>{t.energyDemand.monthlyConsumption}: <strong className="text-primary tabular-nums">{num(energy.annualConsumptionKWh / 12)} kWh</strong></span>
        <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
      </button>

      {cashFlow && (
        <ChartCard
          icon={Coins}
          title={visual.titles.cashFlow}
          tour="econ-lifecycle"
          aside={
            <span className="text-sm font-bold text-primary">
              {financial.paybackYears !== null ? fillText(visual.paybackIn, { years: financial.paybackYears }) : copy.paybackUnavailable}
            </span>
          }
        >
          <Columns
            ticks={yearTicks}
            columns={cashFlow.map((y) => ({ value: y.cumulative, tip: `${fillText(copy.yearTick, { year: y.year })}\n${money(y.cumulative)}` }))}
          />
          <Legend items={[{ color: 'var(--chart-bad)', label: visual.payingBack }, { color: 'var(--chart-good)', label: visual.profit }]} />
        </ChartCard>
      )}
      <DetailViews part="assumptions" />

      <div data-tour="econ-capacity">
        <ChartCard icon={PlugZap} title={visual.titles.coverage} tour="econ-demand">
          <Donut
            center={coveragePercent}
            slices={[
              { value: covered, color: 'var(--chart-sun)', tip: `${visual.coverage}: ${num(covered)} kWh` },
              { value: energy.deficitKWh, color: 'var(--chart-grey)', tip: `${visual.fromGrid}: ${num(energy.deficitKWh)} kWh` },
            ]}
          />
          <Legend items={[{ color: 'var(--chart-sun)', label: copy.solarColumn }, { color: 'var(--chart-grey)', label: visual.fromGrid }]} />
          <p className="text-xs text-muted text-center">{visual.yearNote}</p>
        </ChartCard>
      </div>

      {months && (
        <ChartCard icon={CalendarDays} title={visual.titles.monthly}>
          <MonthlyEnergyChart months={months} />
        </ChartCard>
      )}

      <p className="text-xs text-muted text-center">
        {visual.notBill}
        {` · ${environmental.annualCO2ReductionKg.toLocaleString('en-US')} kg ${visual.titles.co2}`}
      </p>

      {advanced && (
      <details open={pricesOpen} onToggle={(e) => {
        setOpen('prices', e.currentTarget.open);
        if (e.currentTarget.open) startOnce('prices');
      }} className="rounded-xl border border-default/80 bg-bg/40">
        <summary title={visual.settings} aria-label={visual.settings} className="p-3 list-none cursor-pointer flex items-center justify-center gap-2 text-xs font-semibold text-info">
          <Settings2 className="w-4 h-4" aria-hidden="true" />
          {visual.settings}
        </summary>
          <div className="p-3 border-t border-default/60 space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-2.5">
              <div data-tour="price-tariff">
                <label className="text-xs text-secondary tabular-nums block mb-1">
                  {t.financialSummary.electricityTariff} ({currency}/kWh)
                </label>
                <input
                  type="number"
                  step={currency === 'BDT' ? '0.1' : '0.005'}
                  value={slabs ? '' : activeTariff}
                  placeholder={slabs ? String(tariff) : undefined}
                  onChange={(e) => {
                    const typed = parseFloat(e.target.value);
                    // In taka, an empty field goes back to the slab tariff
                    setCustomFinancials({ tariff: currency === 'BDT' && !(typed > 0) ? null : typed || 0 });
                  }}
                  className="w-full px-2 py-1 bg-surface-1 border border-control rounded-lg text-primary tabular-nums text-xs focus:outline-none focus:border-amber-400"
                />
                <span className="text-xs text-muted block mt-0.5">
                  {slabs ? t.financialSummary.slabTariffDesc : t.financialSummary.flatTariffDesc}
                </span>
              </div>

              <div data-tour="price-cost">
                <label className="text-xs text-secondary tabular-nums block mb-1">
                  {t.financialSummary.costPerKW} ({currency})
                </label>
                <input
                  type="number"
                  step={currency === 'BDT' ? '1000' : '50'}
                  value={activeCostPerKW}
                  onChange={(e) => setCustomFinancials({ costPerKW: parseFloat(e.target.value) || 0 })}
                  className="w-full px-2 py-1 bg-surface-1 border border-control rounded-lg text-primary tabular-nums text-xs focus:outline-none focus:border-amber-400"
                />
                <span className="text-xs text-muted block mt-0.5">
                  {currency === 'BDT' ? copy.costSourceBD : copy.costSourceGlobal}
                </span>
              </div>

              <div>
                <label className="text-xs text-secondary tabular-nums block mb-1">
                  {t.financialSummary.basePermitFee} ({currency})
                </label>
                <input
                  type="number"
                  step={currency === 'BDT' ? '1000' : '100'}
                  value={activeBaseCost}
                  onChange={(e) => setCustomFinancials({ baseCost: parseFloat(e.target.value) || 0 })}
                  className="w-full px-2 py-1 bg-surface-1 border border-control rounded-lg text-primary tabular-nums text-xs focus:outline-none focus:border-amber-400"
                />
                <span className="text-xs text-muted block mt-0.5">
                  {t.financialSummary.interconnectionFeeDesc}
                </span>
              </div>

              <div data-tour="price-credit">
                <label className="text-xs text-secondary tabular-nums block mb-1">
                  {t.financialSummary.exportCreditRate}
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="5"
                  value={Math.round(activeExportCreditRatio * 100)}
                  onChange={(e) => setCustomFinancials({ exportCreditRatio: Math.max(0, Math.min(100, parseFloat(e.target.value) || 0)) / 100 })}
                  className="w-full px-2 py-1 bg-surface-1 border border-control rounded-lg text-primary tabular-nums text-xs focus:outline-none focus:border-amber-400"
                />
                <span className="text-xs text-muted block mt-0.5">
                  {slabs ? copy.exportSourceSlab : isBangladeshGrid ? copy.exportSourceBD : copy.exportSourceGlobal}
                </span>
              </div>

              <div className="col-span-2 sm:col-span-1">
                <label className="text-xs text-secondary tabular-nums block mb-1">
                  {t.financialSummary.gridEmissionFactor}
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={activeEmissionFactor}
                  onChange={(e) => setCustomFinancials({ emissionFactor: parseFloat(e.target.value) || 0 })}
                  className="w-full px-2 py-1 bg-surface-1 border border-control rounded-lg text-primary tabular-nums text-xs focus:outline-none focus:border-emerald-400"
                />
                <span className="text-xs text-muted block mt-0.5">
                  {environmental.gridEmissionFactorSource === CUSTOM_EMISSION_SOURCE
                    ? localizeStoreMessage(CUSTOM_EMISSION_SOURCE, t)
                    : isBangladeshGrid ? copy.gridSourceBD : copy.gridSourceGlobal}
                </span>
              </div>
            </div>
            <p className="text-secondary leading-relaxed">{copy.noEscalation}</p>

            <div className="pt-2 border-t border-default/60 flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs text-secondary">
                <span>{t.financialSummary.sourcePrefix} {localizeStoreMessage(environmental.gridEmissionFactorSource ?? '', t)}</span>
              </div>

              <button
                onClick={resetFinancialDefaults}
                className="px-2.5 py-1 rounded-md text-xs font-medium bg-surface-1 hover:bg-slate-800 text-secondary border border-strong flex items-center gap-1 transition-all"
                title={copy.resetHint}
              >
                <RotateCcw className="w-3 h-3" />
                <span>{t.financialSummary.resetDefaults}</span>
              </button>
            </div>
          </div>
      </details>
      )}
    </div>
  );
}
