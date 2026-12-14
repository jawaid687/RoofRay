import { useState } from 'react';
import { useSolarStore } from '../../store/useSolarStore';
import { useLanguage } from '../../i18n/useLanguage';
import { localizeStoreMessage } from '../../i18n/localize';
import { CUSTOM_EMISSION_SOURCE } from '../../calculations/emissions';
import { PaybackChart } from '../economics/PaybackChart';
import { MonthlyEnergyChart } from '../economics/MonthlyEnergyChart';
import { SegmentedControl } from '../ui/SegmentedControl';
import { BarChart3, Building2, AlertTriangle, Settings2, RotateCcw, ChevronDown, ChevronUp, Info } from 'lucide-react';
import { getDefaultFinancialParams, getCurrencySymbol } from '../../utils/currency';
import { CurrencyCode } from '../../types';
import { getYieldBasisNote } from '../../calculations/yieldModel';
import {
  fillText,
  formatMoney,
  investmentBreakdown,
  LIFETIME_YEARS,
  lifetimeBreakdown,
  monthlyEnergy,
  paybackTimeline,
} from '../../utils/economicsView';

interface FinancialSummaryProps {
  onNavigateToPlanner?: () => void;
}

export function FinancialSummary({ onNavigateToPlanner }: FinancialSummaryProps) {
  const { t } = useLanguage();
  const energy = useSolarStore((s) => s.energyProfile);
  const financial = useSolarStore((s) => s.financialResult);
  const environmental = useSolarStore((s) => s.environmentalResult);
  const location = useSolarStore((s) => s.location);
  const selectedBuildingId = useSolarStore((s) => s.selectedBuildingId);
  const analysisResults = useSolarStore((s) => s.analysisResults);
  const placedPanels = useSolarStore((s) => s.placedPanels);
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

  const [showConfig, setShowConfig] = useState(false);

  const defaults = getDefaultFinancialParams(currency);
  const activeTariff = customElectricityTariff ?? defaults.tariffPerKWh;
  const activeCostPerKW = customCostPerKW ?? defaults.costPerKW;
  const activeBaseCost = customBaseCost ?? defaults.baseInstallationCost;
  const activeEmissionFactor = customGridEmissionFactor ?? defaults.gridEmissionFactor;
  const activeExportCreditRatio = customExportCreditRatio ?? 0.5;

  const isBangladeshGrid = location.timezone === 'Asia/Dhaka' ||
    (location.latitude >= 20.5 && location.latitude <= 26.7 && location.longitude >= 88.0 && location.longitude <= 92.7);

  const currencySymbol = getCurrencySymbol(currency);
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
  const investment = investmentBreakdown(financial);
  const timeline = paybackTimeline(financial);
  const lifetime = lifetimeBreakdown(financial);
  const months = monthlyEnergy(energy.monthlyGenerationKWh, energy.monthlyConsumptionKWh);
  const monthsAhead = months?.filter((m) => m.difference !== null && m.difference > 0).length ?? 0;
  const years = financial.paybackYears !== null ? fillText(copy.yearsValue, { years: financial.paybackYears }) : '—';
  const lifetimeRows = lifetime && [
    { label: copy.grossSavings, amount: lifetime.gross, bar: 'bg-success', sign: '' },
    { label: copy.lessInstallation, amount: lifetime.installation, bar: 'bg-slate-500', sign: '−' },
    { label: copy.lessUpkeep, amount: lifetime.upkeep, bar: 'bg-slate-500', sign: '−' },
  ];
  const explanations = [
    [copy.investmentTitle, copy.explainInvestment],
    [copy.annualSavings, fillText(copy.explainSavings, { ratio: Math.round(activeExportCreditRatio * 100) })],
    [copy.paybackTitle, copy.explainPayback],
    [copy.netBenefit, copy.explainNet],
    [copy.energyTitle, copy.explainEnergy],
  ];
  const analysis = selectedBuildingId ? analysisResults[selectedBuildingId] : undefined;
  const hasPanels = placedPanels.length > 0 && !!analysis && analysisStatus === 'analyzed';
  const isOutdated = layoutStatus === 'outdated';

  // Empty state when no solar layout exists
  if (!hasPanels) {
    return (
      <div data-tour="econ-capacity" className="p-6 rounded-2xl bg-surface-1/60 border border-default text-center space-y-4">
        <div className="w-12 h-12 mx-auto rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
          <BarChart3 className="w-6 h-6 text-accent" />
        </div>
        <div className="space-y-1.5">
          <h4 className="text-sm font-bold text-white">{t.financialSummary.emptyTitle}</h4>
          <p className="text-xs text-secondary max-w-xs mx-auto leading-relaxed">
            {t.financialSummary.emptyDesc}
          </p>
        </div>
        {onNavigateToPlanner && (
          <button
            onClick={onNavigateToPlanner}
            className="px-4 py-2 rounded-xl bg-accent hover:bg-amber-300 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 transition-all shadow-md active:scale-95"
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>{t.financialSummary.goToPlanner}</span>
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
    <div className="space-y-3">
      {/* Outdated Notice Banner if settings or geometry changed */}
      {isOutdated && (
        <div className="p-3 rounded-xl bg-amber-950/40 border border-amber-800/60 text-xs text-amber-200 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-accent shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <span className="font-bold text-accent">{t.financialSummary.outdatedTitle}</span>
            <p className="text-xs text-accent/80 leading-relaxed">
              {t.financialSummary.outdatedDesc}
            </p>
          </div>
        </div>
      )}

      {/* Annual savings lead the page */}
      <section data-tour="econ-savings" aria-labelledby="econ-savings-title" className="rounded-2xl border border-accent/50 bg-surface-1 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 id="econ-savings-title" className="text-sm font-semibold text-primary">
            {copy.annualSavings}
          </h3>
          <SegmentedControl
            label={t.financialSummary.currency}
            value={currency}
            onChange={handleCurrencySwitch}
            options={[
              { value: 'USD', label: 'USD ($)' },
              { value: 'BDT', label: 'BDT (৳)' },
            ]}
          />
        </div>
        <div>
          <p data-testid="annual-savings" className="text-display font-bold text-accent tabular-nums break-words">
            {money(financial.annualSavings)}
          </p>
          <p className="text-sm text-primary">{fillText(copy.perMonth, { amount: money(financial.annualSavings / 12) })}</p>
          <p className="text-xs text-muted mt-1">
            {fillText(copy.estimateNote, { tariff: `${currencySymbol}${activeTariff}` })}
          </p>
          {energy.panelCount > 0 && basisNote !== 'weatherAdjusted' && (
            <p data-testid="yield-basis-headline" className="text-xs text-accent mt-1">
              {basisText}
            </p>
          )}
        </div>
        <dl className="grid grid-cols-3 gap-2 border-t border-default pt-3">
          {[
            [copy.installationCost, money(financial.totalSystemCost)],
            [copy.paybackShort, years],
            [copy.netBenefit, money(financial.twentyYearNetSavings)],
          ].map(([label, value]) => (
            <div key={label} className="min-w-0 flex flex-col justify-between gap-0.5">
              <dt className="text-xs text-secondary">{label}</dt>
              <dd className="text-sm font-bold text-primary tabular-nums break-words">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Investment */}
      <section data-tour="econ-capex" aria-labelledby="econ-capex-title" className="rounded-xl border border-default bg-surface-1 p-4 space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <h3 id="econ-capex-title" className="text-sm font-semibold text-primary">{copy.investmentTitle}</h3>
          <p data-testid="installation-cost" className="text-xl font-bold text-primary tabular-nums">{money(financial.totalSystemCost)}</p>
        </div>
        {investment && (
          <div className="space-y-1.5">
            <div className="flex h-2 gap-0.5" aria-hidden="true">
              <span className="rounded-l-full bg-info" style={{ width: `${(investment.capacity / investment.total) * 100}%` }} />
              <span className="flex-1 rounded-r-full bg-slate-500" />
            </div>
            <dl className="text-xs space-y-1">
              <div className="flex justify-between gap-3">
                <dt className="text-secondary flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-sm bg-info shrink-0" aria-hidden="true" />
                  {fillText(copy.capacityCost, { capacity: energy.installedCapacityKW, rate: money(activeCostPerKW) })}
                </dt>
                <dd className="text-primary tabular-nums">{money(investment.capacity)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-secondary flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-sm bg-slate-500 shrink-0" aria-hidden="true" />
                  {copy.fixedFee}
                </dt>
                <dd className="text-primary tabular-nums">{money(investment.base)}</dd>
              </div>
            </dl>
          </div>
        )}
        <p data-tour="econ-capacity" className="text-xs text-secondary border-t border-default pt-2">
          {fillText(copy.systemFacts, {
            capacity: energy.installedCapacityKW,
            panels: energy.panelCount,
            generation: energy.annualGenerationKWh.toLocaleString(),
            factor: energy.averageCapacityFactorPercent,
          })}
        </p>
      </section>

      {/* Simple payback */}
      <section aria-labelledby="econ-payback-title" className="rounded-xl border border-default bg-surface-1 p-4 space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <h3 id="econ-payback-title" className="text-sm font-semibold text-primary">{copy.paybackTitle}</h3>
          <p data-testid="payback-years" className="text-xl font-bold text-primary tabular-nums">{years}</p>
        </div>
        {timeline.status === 'unavailable' ? (
          <p className="text-xs text-secondary">{copy.paybackUnavailable}</p>
        ) : (
          <>
            <p className="text-xs text-secondary">
              {fillText(timeline.status === 'within' ? copy.paybackFormula : copy.paybackBeyond, {
                cost: money(financial.totalSystemCost),
                savings: money(financial.annualSavings),
                years: financial.paybackYears ?? '',
              })}
            </p>
            <PaybackChart timeline={timeline} cost={financial.totalSystemCost} currency={currency} />
            <p className="text-xs text-muted">{copy.paybackCaveat}</p>
          </>
        )}
      </section>

      {/* 20-year view: the engine's own totals */}
      <section data-tour="econ-lifecycle" aria-labelledby="econ-lifetime-title" className="rounded-xl border border-default bg-surface-1 p-4 space-y-3">
        <h3 id="econ-lifetime-title" className="text-sm font-semibold text-primary">
          {fillText(copy.lifetimeTitle, { years: LIFETIME_YEARS })}
        </h3>
        {lifetime && lifetimeRows ? (
          <>
            <dl className="space-y-2 text-xs">
              {lifetimeRows.map((row) => (
                <div key={row.label}>
                  <div className="flex justify-between gap-3">
                    <dt className="text-secondary">{row.label}</dt>
                    <dd className="text-primary tabular-nums">{row.sign}{money(row.amount)}</dd>
                  </div>
                  <div
                    className={`h-1.5 mt-1 rounded-full ${row.bar}`}
                    style={{ width: `${Math.min(100, (row.amount / Math.max(lifetime.gross, lifetime.installation)) * 100)}%` }}
                    aria-hidden="true"
                  />
                </div>
              ))}
              <div className="flex justify-between gap-3 border-t border-strong pt-2 text-sm font-bold">
                <dt className="text-primary">{copy.netBenefit}</dt>
                <dd data-testid="net-benefit" className={`tabular-nums ${lifetime.net < 0 ? 'text-danger' : 'text-success'}`}>
                  {money(lifetime.net)}
                </dd>
              </div>
            </dl>
            {lifetime.net < 0 && <p className="text-xs text-danger">{copy.netLoss}</p>}
            <p className="text-xs text-muted">
              {fillText(copy.lifetimeAssumptions, {
                degradation: financial.degradationRatePercent ?? '—',
                om: money(financial.annualOMCost),
                inverter: money(financial.inverterReplacementCost),
              })}
            </p>
          </>
        ) : (
          <p className="text-xs text-secondary">{copy.lifetimeUnavailable}</p>
        )}
      </section>

      {/* Monthly generation against use */}
      <section data-tour="econ-demand" aria-labelledby="econ-energy-title" className="rounded-xl border border-default bg-surface-1 p-4 space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <h3 id="econ-energy-title" className="text-sm font-semibold text-primary">{copy.energyTitle}</h3>
          <p className="text-xs text-secondary">
            {t.financialSummary.demandCoverage} <span className="font-bold text-primary">{energy.solarCoveragePercent}%</span>
          </p>
        </div>
        <dl className="grid grid-cols-3 gap-2">
          {[
            { label: copy.yearlySolar, value: energy.annualGenerationKWh },
            { label: copy.yearlyUse, value: energy.annualConsumptionKWh },
            energy.surplusKWh > 0
              ? { label: copy.yearlySurplus, value: energy.surplusKWh }
              : { label: copy.yearlyShortfall, value: energy.deficitKWh },
          ].map(({ label, value }) => (
            <div key={label} className="min-w-0 flex flex-col justify-between gap-0.5">
              <dt className="text-xs text-secondary">{label}</dt>
              <dd className="text-sm font-bold text-primary tabular-nums break-words">
                {value.toLocaleString()} <span className="text-xs font-normal text-muted">kWh</span>
              </dd>
            </div>
          ))}
        </dl>
        {months ? (
          <>
            <MonthlyEnergyChart months={months} />
            {months[0].consumption !== null && (
              <p className="text-xs text-secondary">
                {fillText(copy.monthsSummary, { ahead: monthsAhead, behind: 12 - monthsAhead })}
              </p>
            )}
            <p className="text-xs text-muted">
              {months[0].consumption !== null
                ? fillText(copy.useNote, { use: energy.monthlyConsumptionKWh.toLocaleString() })
                : copy.useUnavailable}
            </p>
          </>
        ) : (
          <p className="text-xs text-secondary">{copy.monthlyUnavailable}</p>
        )}
        {energy.panelCount > 0 && (
          <div
            data-testid="yield-basis"
            className={`text-xs ${basisNote === 'weatherAdjusted' ? 'text-success' : 'text-accent'}`}
          >
            {basisText}
          </div>
        )}
      </section>

      <p className="text-xs text-secondary px-1">
        {fillText(copy.carbon, {
          tonnes: environmental.annualCO2ReductionTonnes,
          trees: environmental.equivalentTreesPlanted,
        })}
      </p>

      <details className="rounded-xl border border-default bg-surface-1 text-xs">
        <summary className="p-3 cursor-pointer select-none font-semibold text-primary">{copy.explainTitle}</summary>
        <dl className="px-3 pb-3 space-y-2">
          {explanations.map(([term, text]) => (
            <div key={term}>
              <dt className="font-semibold text-primary">{term}</dt>
              <dd className="text-secondary leading-relaxed">{text}</dd>
            </div>
          ))}
        </dl>
      </details>

      {/* Configurable Financial & Emission Assumptions Toggle */}
      <div className="rounded-xl border border-default/80 bg-bg/40 overflow-hidden">
        <button
          onClick={() => setShowConfig(!showConfig)}
          className="w-full p-2.5 flex items-center justify-between text-xs font-semibold text-secondary hover:bg-surface-1/40 transition-colors"
        >
          <div className="flex items-center gap-1.5 text-info">
            <Settings2 className="w-3.5 h-3.5" />
            <span>{t.financialSummary.assumptionsToggle}</span>
          </div>
          <div className="flex items-center gap-1 text-xs text-muted">
            <span>{showConfig ? t.financialSummary.hideConfig : t.financialSummary.showConfig}</span>
            {showConfig ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </div>
        </button>

        {showConfig && (
          <div className="p-3 border-t border-default/60 space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-xs text-secondary font-mono block mb-1">
                  {t.financialSummary.electricityTariff} ({currency}/kWh)
                </label>
                <input
                  type="number"
                  step={currency === 'BDT' ? '0.1' : '0.005'}
                  value={activeTariff}
                  onChange={(e) => setCustomFinancials({ tariff: parseFloat(e.target.value) || 0 })}
                  className="w-full px-2 py-1 bg-surface-1 border border-control rounded-lg text-primary font-mono text-xs focus:outline-none focus:border-amber-400"
                />
                <span className="text-xs text-muted block mt-0.5">
                  {t.financialSummary.flatTariffDesc}
                </span>
              </div>

              <div>
                <label className="text-xs text-secondary font-mono block mb-1">
                  {t.financialSummary.costPerKW} ({currency})
                </label>
                <input
                  type="number"
                  step={currency === 'BDT' ? '1000' : '50'}
                  value={activeCostPerKW}
                  onChange={(e) => setCustomFinancials({ costPerKW: parseFloat(e.target.value) || 0 })}
                  className="w-full px-2 py-1 bg-surface-1 border border-control rounded-lg text-primary font-mono text-xs focus:outline-none focus:border-amber-400"
                />
                <span className="text-xs text-muted block mt-0.5">
                  {currency === 'BDT' ? copy.costSourceBD : copy.costSourceGlobal}
                </span>
              </div>

              <div>
                <label className="text-xs text-secondary font-mono block mb-1">
                  {t.financialSummary.basePermitFee} ({currency})
                </label>
                <input
                  type="number"
                  step={currency === 'BDT' ? '1000' : '100'}
                  value={activeBaseCost}
                  onChange={(e) => setCustomFinancials({ baseCost: parseFloat(e.target.value) || 0 })}
                  className="w-full px-2 py-1 bg-surface-1 border border-control rounded-lg text-primary font-mono text-xs focus:outline-none focus:border-amber-400"
                />
                <span className="text-xs text-muted block mt-0.5">
                  {t.financialSummary.interconnectionFeeDesc}
                </span>
              </div>

              <div>
                <label className="text-xs text-secondary font-mono block mb-1">
                  {t.financialSummary.exportCreditRate}
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="5"
                  value={Math.round(activeExportCreditRatio * 100)}
                  onChange={(e) => setCustomFinancials({ exportCreditRatio: Math.max(0, Math.min(100, parseFloat(e.target.value) || 0)) / 100 })}
                  className="w-full px-2 py-1 bg-surface-1 border border-control rounded-lg text-primary font-mono text-xs focus:outline-none focus:border-amber-400"
                />
                <span className="text-xs text-muted block mt-0.5">
                  {isBangladeshGrid ? copy.exportSourceBD : copy.exportSourceGlobal}
                </span>
              </div>

              <div className="col-span-2 sm:col-span-1">
                <label className="text-xs text-secondary font-mono block mb-1">
                  {t.financialSummary.gridEmissionFactor}
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={activeEmissionFactor}
                  onChange={(e) => setCustomFinancials({ emissionFactor: parseFloat(e.target.value) || 0 })}
                  className="w-full px-2 py-1 bg-surface-1 border border-control rounded-lg text-primary font-mono text-xs focus:outline-none focus:border-emerald-400"
                />
                <span className="text-xs text-muted block mt-0.5">
                  {environmental.gridEmissionFactorSource === CUSTOM_EMISSION_SOURCE
                    ? localizeStoreMessage(CUSTOM_EMISSION_SOURCE, t)
                    : isBangladeshGrid ? copy.gridSourceBD : copy.gridSourceGlobal}
                </span>
              </div>
            </div>

            {/* Assumptions & Limitations Collapsible */}
            <details className="group rounded-lg bg-surface-1/40 border border-default text-xs text-secondary">
              <summary className="p-2 font-medium text-secondary cursor-pointer flex items-center justify-between select-none">
                <span>{t.financialSummary.disclosuresTitle}</span>
                <span className="text-muted group-open:rotate-180 transition-transform">▾</span>
              </summary>
              <div className="p-2.5 pt-0 space-y-1 border-t border-default/40 text-secondary">
                <p>{t.financialSummary.flatTariffDisclosure}</p>
                <p>{copy.noEscalation}</p>
                <p className="text-accent">{t.financialSummary.simulationEstimateDisclosure}</p>
              </div>
            </details>

            <div className="pt-2 border-t border-default/60 flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs text-secondary">
                <Info className="w-3 h-3 text-info" />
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
        )}
      </div>
    </div>
  );
}
