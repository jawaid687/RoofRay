import { useEffect, useState } from 'react';
import { useSolarStore } from '../../store/useSolarStore';
import { useLanguage } from '../../i18n/useLanguage';
import { PANEL_TYPES } from '../../data/panelTypes';
import { SIMULATION_ASSUMPTIONS } from '../../config/assumptions';
import { formatCurrency } from '../../utils/currency';
import { getYieldBasisNote } from '../../calculations/yieldModel';
import { localizeCity } from '../../i18n/localize';
import { generateSolarRecommendation } from '../../calculations/recommendation';
import { RoofRayLogo } from './RoofRayLogo';
import { Dialog } from './primitives/Dialog';
import {
  Printer,
  Copy,
  X,
  ShieldCheck,
  Building2,
  Leaf,
  Check,
  AlertTriangle,
  Zap,
  TrendingUp,
  CheckCircle2,
  SunMedium,
  FileCheck,
} from 'lucide-react';

interface SolarReportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SolarReportModal({ isOpen, onClose }: SolarReportModalProps) {
  const { language, t } = useLanguage();
  const selectedBuildingId = useSolarStore((s) => s.selectedBuildingId);
  const buildings = useSolarStore((s) => s.buildings);
  const location = useSolarStore((s) => s.location);
  const energy = useSolarStore((s) => s.energyProfile);
  const financial = useSolarStore((s) => s.financialResult);
  const environmental = useSolarStore((s) => s.environmentalResult);
  const selectedPanelTypeId = useSolarStore((s) => s.selectedPanelTypeId);
  const currency = useSolarStore((s) => s.currency);
  const storedRecommendation = useSolarStore((s) => s.solarRecommendation);
  const analysisResults = useSolarStore((s) => s.analysisResults);
  const financialResult = useSolarStore((s) => s.financialResult);
  const optimizationMode = useSolarStore((s) => s.optimizationMode);
  const maxPossiblePanels = useSolarStore((s) => s.maxPossiblePanels);
  const placedPanels = useSolarStore((s) => s.placedPanels);
  const fallbackReason = useSolarStore((s) => s.getPanelYieldContext()?.weather.fallbackReason);

  const building = buildings.find((b) => b.id === selectedBuildingId);
  const panelType = PANEL_TYPES.find((p) => p.id === selectedPanelTypeId) || PANEL_TYPES[0];

  const [copied, setCopied] = useState(false);

  // If the building disappears while the report is open, close it so it cannot reopen by itself.
  useEffect(() => {
    if (isOpen && !building) onClose();
  }, [isOpen, building, onClose]);

  if (!isOpen || !building) return null;

  // The stored recommendation is in English; write it again in the report's language
  const analysis = analysisResults[building.id];
  const recommendation =
    storedRecommendation && analysis && placedPanels.length > 0
      ? generateSolarRecommendation(building, analysis, energy, financialResult, environmental, panelType, optimizationMode, maxPossiblePanels, placedPanels, language)
      : storedRecommendation;

  // Weather basis of the generation figure, worded like the Economics panel.
  const yieldBasisText = {
    weatherAdjusted: t.financialSummary.yieldBasisWeatherAdjusted,
    clearSkyLoading: t.financialSummary.yieldBasisClearSkyLoading,
    clearSky: t.financialSummary.yieldBasisClearSky,
    mixed: t.financialSummary.yieldBasisMixed,
    unavailable: t.financialSummary.yieldBasisUnavailable,
  }[getYieldBasisNote(energy.yieldBasis, fallbackReason)];

  const reportDate = new Date().toLocaleDateString(language === 'bn' ? 'bn-BD' : 'en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const cityCode = location.city.replace(/[^a-zA-Z]/g, '').slice(0, 3).toUpperCase() || 'LOC';
  const reportId = `RR-${cityCode}-${building.id.toUpperCase()}-2026`;
  const specificYield = Math.round(energy.annualGenerationKWh / Math.max(energy.installedCapacityKW, 0.1));
  const grossRoofArea = building.width * building.length;
  const annualSavingsValue = financial.annualSavings ?? financial.annualSavingsUSD;
  const twentyYearSavingsValue = financial.twentyYearNetSavings ?? financial.twentyYearNetSavingsUSD;
  const estimatedInverterKW = (energy.installedCapacityKW / 1.2).toFixed(1);

  const handleCopyJSON = () => {
    const reportData = {
      reportType: 'Solar Photovoltaic Rooftop Feasibility Study',
      auditId: reportId,
      engine: 'RoofRay 3D Simulation Platform (NOAA Ephemeris & Raycast Shading)',
      date: reportDate,
      site: {
        buildingName: building.name,
        city: location.city,
        country: location.country,
        coordinates: `${location.latitude}°N, ${location.longitude}°E`,
        timezone: location.timezone,
        grossRoofAreaM2: grossRoofArea,
        roofDimensions: `${building.width}m x ${building.length}m`,
        obstaclesCount: building.roofObstacles.length,
      },
      pvSystem: {
        installedCapacityKWp: energy.installedCapacityKW,
        estimatedInverterKWac: Number(estimatedInverterKW),
        dcAcRatio: 1.2,
        panelModel: `${panelType.name} (${panelType.category})`,
        moduleCount: energy.panelCount,
        moduleWattage: panelType.wattage,
        moduleEfficiencyPercent: panelType.efficiencyPercent,
        annualGenerationKWh: energy.annualGenerationKWh,
        specificYieldKWhPerKWp: specificYield,
        solarDemandOffsetPercent: energy.solarCoveragePercent,
      },
      economics: {
        currency,
        totalCapEx: financial.totalSystemCost,
        equipmentCost: financial.equipmentCost,
        installationAndBOSCost: financial.baseInstallationCost,
        yearOneSavings: annualSavingsValue,
        paybackPeriodYears: financial.paybackYears,
        twentyYearNetBenefit: twentyYearSavingsValue,
        roiPercent: financial.roiPercent,
        electricityTariffPerKWh: financial.tariffPerKWh,
      },
      decarbonization: {
        annualCO2ReductionTonnes: environmental.annualCO2ReductionTonnes,
        twentyYearCO2ReductionTonnes: Number((environmental.annualCO2ReductionTonnes * 20).toFixed(1)),
        equivalentTreeSeedlings: environmental.equivalentTreesPlanted,
        avoidedVehicleMiles: environmental.equivalentMilesDriven,
        gridEmissionFactorKgPerKWh: environmental.gridEmissionFactorKgPerKWh,
        source: environmental.gridEmissionFactorSource,
      },
      engineeringRecommendations: recommendation
        ? {
            verdict: recommendation.headline,
            narrative: recommendation.narrative,
            keyDirectives: recommendation.keyPoints,
          }
        : null,
    };

    navigator.clipboard.writeText(JSON.stringify(reportData, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    // Dialog: focus moves in on open, Tab stays inside, Escape closes, focus returns to the opener.
    <Dialog
      onClose={onClose}
      labelledBy="report-modal-title"
      backdropClassName="report-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[rgb(15_23_42/0.55)] dark:bg-slate-950/85 backdrop-blur-md overflow-y-auto"
      className="report-modal-container relative w-full max-w-4xl bg-white dark:bg-[#0d1424] border border-slate-800 rounded-3xl shadow-2xl overflow-hidden my-auto text-slate-100 max-h-[92vh] flex flex-col print:bg-white print:text-slate-900 print:border-none print:shadow-none print:max-h-none print:overflow-visible">
        
        {/* Sticky Header / Action Toolbar */}
        <div className="px-6 py-4 bg-slate-100 dark:bg-[#0a0f1d] border-b border-slate-800 flex items-center justify-between gap-4 shrink-0 print:hidden">
          <div className="flex items-center gap-3">
            <RoofRayLogo size={32} />
            <div>
              <h2 id="report-modal-title" className="text-sm font-bold text-white tracking-wide">
                {t.solarReportModal.title}
              </h2>
              <p className="text-xs text-slate-400 font-mono mt-0.5">
                {t.solarReportModal.dateLabel} {reportDate} • {t.solarReportModal.refLabel} {reportId}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyJSON}
              className="px-3 py-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium flex items-center gap-1.5 transition-colors shadow-sm"
              title={t.solarReportModal.copyJsonTitle}
              aria-label={t.solarReportModal.copyJsonLabel}
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-slate-400" />}
              <span className="hidden sm:inline">{copied ? (t.solarReportModal.copiedLabel) : (t.solarReportModal.copyJson)}</span>
            </button>
            <button
              onClick={handlePrint}
              className="px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-md shadow-amber-500/20"
              title={t.solarReportModal.printTitle}
              aria-label={t.solarReportModal.printLabel}
            >
              <Printer className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.solarReportModal.downloadPdf}</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-100 hover:bg-slate-800/80 transition-colors ml-1"
              aria-label={t.solarReportModal.closeLabel}
              title={t.solarReportModal.closeLabel}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Report Body */}
        <div className="p-6 md:p-8 space-y-6 overflow-y-auto text-slate-200 print:p-0 print:space-y-5 print:overflow-visible print:text-slate-900">
          
          {/* Document Masthead (Prints crisp on paper & looks executive on screen) */}
          <div className="pb-5 border-b border-slate-800 report-border flex flex-wrap items-start justify-between gap-4">
            <div>
              <span className="text-xs font-mono tracking-widest uppercase text-amber-400 font-semibold block mb-1">
                {t.solarReportModal.studyTag}
              </span>
              <h1 className="text-xl md:text-2xl font-bold text-white print:text-slate-900">
                {t.solarReportModal.assessmentTitle.replace('{name}', building.name)}
              </h1>
              <p className="text-xs text-slate-400 report-text-muted mt-1">
                {t.solarReportModal.siteLabel} {localizeCity(location.city, t)}, {location.country} ({location.latitude.toFixed(4)}°N, {location.longitude.toFixed(4)}°E) • {t.solarReportModal.timezoneLabel} {location.timezone}
              </p>
            </div>

            <div className="text-right font-mono text-xs text-slate-400 report-text-muted bg-slate-950/60 report-card px-3.5 py-2 rounded-xl border border-slate-800 report-border">
              <div><span className="text-slate-500">{t.solarReportModal.documentId}</span> <span className="text-slate-200 report-text-dark font-semibold">{reportId}</span></div>
              <div><span className="text-slate-500">{t.solarReportModal.methodologyLabel}</span> <span className="text-slate-200 report-text-dark">{getYieldBasisNote(energy.yieldBasis, fallbackReason) === 'weatherAdjusted' ? t.solarReportModal.methodologyWeather : t.solarReportModal.methodologyClearSky}</span></div>
              <div><span className="text-slate-500">{t.solarReportModal.statusLabel}</span> <span className="text-emerald-400 font-semibold">{t.solarReportModal.statusValue}</span></div>
            </div>
          </div>

          {/* Executive KPI Summary Dashboard */}
          <div>
            <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              <span>{t.solarReportModal.executiveSummary}</span>
            </h3>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {/* Metric 1: System Size */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#090e1a] report-card border border-slate-800 report-border flex flex-col justify-between">
                <div>
                  <span className="text-xs font-medium text-slate-400 report-text-muted block">
                    {t.solarReportModal.systemSizeLabel}
                  </span>
                  <div className="text-2xl font-bold text-amber-400 print:text-amber-700 mt-1">
                    {energy.installedCapacityKW} <span className="text-xs font-normal text-slate-400 report-text-muted">kWp</span>
                  </div>
                </div>
                <div className="mt-3 pt-2.5 border-t border-slate-800/80 report-border text-xs text-slate-400 report-text-muted">
                  <div className="font-semibold text-slate-200 report-text-dark">{t.solarReportModal.moduleCount.replace('{n}', String(energy.panelCount))}</div>
                  <div>{t.solarReportModal.inverterSize.replace('{kw}', String(estimatedInverterKW))}</div>
                </div>
              </div>

              {/* Metric 2: Annual Generation */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#090e1a] report-card border border-slate-800 report-border flex flex-col justify-between">
                <div>
                  <span className="text-xs font-medium text-slate-400 report-text-muted block">
                    {t.solarReportModal.annualYieldLabel}
                  </span>
                  <div className="text-2xl font-bold text-sky-400 print:text-sky-700 mt-1">
                    {energy.annualGenerationKWh.toLocaleString()} <span className="text-xs font-normal text-slate-400 report-text-muted">{t.common.kwhPerYear}</span>
                  </div>
                </div>
                <div className="mt-3 pt-2.5 border-t border-slate-800/80 report-border text-xs text-slate-400 report-text-muted">
                  <div className="font-semibold text-slate-200 report-text-dark">{specificYield} kWh/kWp{t.common.perYear}</div>
                  <div>{t.solarReportModal.demandOffsetLine.replace('{pct}', String(energy.solarCoveragePercent))}</div>
                  <div className="mt-1" data-testid="report-yield-basis">{yieldBasisText}</div>
                </div>
              </div>

              {/* Metric 3: Turnkey CapEx */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#090e1a] report-card border border-slate-800 report-border flex flex-col justify-between">
                <div>
                  <span className="text-xs font-medium text-slate-400 report-text-muted block">
                    {t.solarReportModal.turnkeyCapexLabel}
                  </span>
                  <div className="text-2xl font-bold text-white print:text-slate-900 mt-1">
                    {formatCurrency(financial.totalSystemCost, currency)}
                  </div>
                </div>
                <div className="mt-3 pt-2.5 border-t border-slate-800/80 report-border text-xs text-slate-400 report-text-muted">
                  <div className="font-semibold text-slate-200 report-text-dark">
                    {t.solarReportModal.paybackShort.replace('{years}', financial.paybackYears ? t.solarReportModal.yearsShort.replace('{n}', String(financial.paybackYears)) : '—')}
                  </div>
                  <div>{t.solarReportModal.includesBos}</div>
                </div>
              </div>

              {/* Metric 4: 20-Year Net Benefit */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#090e1a] report-card border border-slate-800 report-border flex flex-col justify-between">
                <div>
                  <span className="text-xs font-medium text-slate-400 report-text-muted block">
                    {t.solarReportModal.netValue20}
                  </span>
                  <div className="text-2xl font-bold text-emerald-400 print:text-emerald-700 mt-1">
                    {formatCurrency(twentyYearSavingsValue, currency)}
                  </div>
                </div>
                <div className="mt-3 pt-2.5 border-t border-slate-800/80 report-border text-xs text-slate-400 report-text-muted">
                  <div className="font-semibold text-slate-200 report-text-dark">+{financial.roiPercent}% ROI</div>
                  <div>{t.solarReportModal.savingsPerYearLine.replace('{amount}', formatCurrency(annualSavingsValue, currency))}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Technical Specifications Grid (2 Columns) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* Left: Rooftop & Boundary Spatial Data */}
            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-[#090e1a] report-card border border-slate-800 report-border">
              <div className="flex items-center gap-2 font-semibold text-slate-200 report-text-dark text-xs mb-3">
                <Building2 className="w-4 h-4 text-sky-400" />
                <span>{t.solarReportModal.rooftopLocationProfileTitle}</span>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-slate-800/70 report-border">
                  <span className="text-slate-400 report-text-muted">{t.solarReportModal.targetBuildingLabel}</span>
                  <span className="font-medium text-white report-text-dark">{building.name}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-800/70 report-border">
                  <span className="text-slate-400 report-text-muted">{t.solarReportModal.totalRoofDimensionsLabel}</span>
                  <span className="font-mono text-slate-300 report-text-dark">{building.width}m × {building.length}m ({grossRoofArea} m²)</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-800/70 report-border">
                  <span className="text-slate-400 report-text-muted">{t.solarReportModal.obstaclesLabel}</span>
                  <span className="font-mono text-slate-300 report-text-dark">{t.solarReportModal.obstacleUnits.replace('{count}', String(building.roofObstacles.length))}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-800/70 report-border">
                  <span className="text-slate-400 report-text-muted">{t.solarReportModal.perimeterSetbackLabel}</span>
                  <span className="font-mono text-slate-300 report-text-dark">{t.solarReportModal.setbackNote.replace('{m}', String(SIMULATION_ASSUMPTIONS.roofEdgeMargin))}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-800/70 report-border">
                  <span className="text-slate-400 report-text-muted">{t.solarReportModal.obstacleBufferLabel}</span>
                  <span className="font-mono text-slate-300 report-text-dark">{t.solarReportModal.serviceRadius.replace('{m}', String(SIMULATION_ASSUMPTIONS.obstacleBufferMargin))}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-400 report-text-muted">{t.solarReportModal.gridResolutionLabel}</span>
                  <span className="font-mono text-slate-300 report-text-dark">{t.solarReportModal.gridCells.replace('{m}', String(SIMULATION_ASSUMPTIONS.roofGridResolution))}</span>
                </div>
              </div>
            </div>

            {/* Right: Photovoltaic Hardware & Energy Profile */}
            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-[#090e1a] report-card border border-slate-800 report-border">
              <div className="flex items-center gap-2 font-semibold text-slate-200 report-text-dark text-xs mb-3">
                <SunMedium className="w-4 h-4 text-amber-400" />
                <span>{t.solarReportModal.solarPVTechLayoutTitle}</span>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-slate-800/70 report-border">
                  <span className="text-slate-400 report-text-muted">{t.solarReportModal.selectedPanelTypeLabel}</span>
                  <span className="font-medium text-white report-text-dark">{panelType.name}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-800/70 report-border">
                  <span className="text-slate-400 report-text-muted">{t.solarReportModal.moduleFormLabel}</span>
                  <span className="font-mono text-slate-300 report-text-dark">{panelType.wattage}W • {panelType.width}m × {panelType.length}m</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-800/70 report-border">
                  <span className="text-slate-400 report-text-muted">{t.solarReportModal.categoryLabel}</span>
                  <span className="font-mono text-slate-300 report-text-dark">{panelType.category} ({panelType.efficiencyPercent}%)</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-800/70 report-border">
                  <span className="text-slate-400 report-text-muted">{t.solarReportModal.demandLabel}</span>
                  <span className="font-mono text-slate-300 report-text-dark">{energy.annualConsumptionKWh.toLocaleString()} {t.common.kwhPerYear}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-800/70 report-border">
                  <span className="text-slate-400 report-text-muted">{t.solarReportModal.surplusLabel}</span>
                  <span className="font-mono text-emerald-400 print:text-emerald-700 font-semibold">
                    {energy.surplusKWh > 0 ? `${energy.surplusKWh.toLocaleString()} ${t.common.kwhPerYear}` : t.solarReportModal.fullOffset}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-400 report-text-muted">{t.solarReportModal.capacityLabel}</span>
                  <span className="font-mono text-slate-300 report-text-dark">{energy.averageCapacityFactorPercent}%</span>
                </div>
              </div>
            </div>
          </div>

          {/* Financial & Environmental Breakdown */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* Financial Performance */}
            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-[#090e1a] report-card border border-slate-800 report-border">
              <div className="flex items-center gap-2 font-semibold text-slate-200 report-text-dark text-xs mb-3">
                <TrendingUp className="w-4 h-4 text-emerald-400" />
                <span>{t.solarReportModal.financialProjection}</span>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-slate-800/70 report-border">
                  <span className="text-slate-400 report-text-muted">{t.solarReportModal.capexLabel}</span>
                  <span className="font-mono font-bold text-white report-text-dark">{formatCurrency(financial.totalSystemCost, currency)}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-800/70 report-border">
                  <span className="text-slate-400 report-text-muted">{t.solarReportModal.year1Label}</span>
                  <span className="font-mono font-semibold text-emerald-400 print:text-emerald-700">
                    {formatCurrency(annualSavingsValue, currency)}{t.common.perYear}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-800/70 report-border">
                  <span className="text-slate-400 report-text-muted">{t.solarReportModal.tariffLabel}</span>
                  <span className="font-mono text-slate-300 report-text-dark">
                    {formatCurrency(financial.tariffPerKWh || (currency === 'BDT' ? 10.5 : 0.24), currency)}/kWh
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-800/70 report-border">
                  <span className="text-slate-400 report-text-muted">{t.solarReportModal.exportLabel}</span>
                  <span className="font-mono text-slate-300 report-text-dark">
                    {t.solarReportModal.exportValue.replace('{pct}', ((financial.exportCreditRatio ?? 0.5) * 100).toFixed(0))}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-800/70 report-border">
                  <span className="text-slate-400 report-text-muted">{t.solarReportModal.paybackLabel}</span>
                  <span className="font-mono font-semibold text-amber-400 print:text-amber-700">
                    {financial.paybackYears ? t.solarReportModal.yearsLong.replace('{n}', String(financial.paybackYears)) : '—'}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-400 report-text-muted">{t.solarReportModal.benefit20Label}</span>
                  <span className="font-mono font-bold text-emerald-400 print:text-emerald-700">
                    {formatCurrency(twentyYearSavingsValue, currency)} (+{financial.roiPercent}%)
                  </span>
                </div>
              </div>
            </div>

            {/* Environmental Sustainability */}
            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-[#090e1a] report-card border border-slate-800 report-border">
              <div className="flex items-center gap-2 font-semibold text-slate-200 report-text-dark text-xs mb-3">
                <Leaf className="w-4 h-4 text-emerald-400" />
                <span>{t.solarReportModal.environmentalImpact}</span>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-slate-800/70 report-border">
                  <span className="text-slate-400 report-text-muted">{t.solarReportModal.co2AbatementLabel}</span>
                  <span className="font-mono font-bold text-emerald-400 print:text-emerald-700">
                    {environmental.annualCO2ReductionTonnes} {t.solarReportModal.tonnesPerYear}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-800/70 report-border">
                  <span className="text-slate-400 report-text-muted">{t.solarReportModal.co2TwentyLabel}</span>
                  <span className="font-mono font-semibold text-slate-300 report-text-dark">
                    {t.solarReportModal.tonnes.replace('{n}', (environmental.annualCO2ReductionTonnes * 20).toFixed(1))}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-800/70 report-border">
                  <span className="text-slate-400 report-text-muted">{t.solarReportModal.treeEquivalenceLabel}</span>
                  <span className="font-mono text-slate-300 report-text-dark">
                    {t.solarReportModal.trees.replace('{n}', environmental.equivalentTreesPlanted.toLocaleString())}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-800/70 report-border">
                  <span className="text-slate-400 report-text-muted">{t.solarReportModal.carLabel}</span>
                  <span className="font-mono text-slate-300 report-text-dark">
                    {t.solarReportModal.miles.replace('{n}', environmental.equivalentMilesDriven.toLocaleString())}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-slate-400 report-text-muted">{t.solarReportModal.verifiedEmissionFactorLabel}</span>
                  <span className="font-mono text-slate-300 report-text-dark">
                    {environmental.gridEmissionFactorKgPerKWh || (currency === 'BDT' ? 0.62 : 0.42)} kg CO₂/kWh
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Engineering Narrative & Directives */}
          {recommendation && (
            <div className="p-5 rounded-2xl bg-slate-50 dark:bg-[#090e1a] report-card border border-slate-800 report-border space-y-3">
              <div className="flex items-center gap-2 font-semibold text-amber-400 print:text-amber-700 text-xs">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>{recommendation.headline}</span>
              </div>
              <p className="text-xs text-slate-300 report-text-dark leading-relaxed font-sans">
                {recommendation.narrative}
              </p>
              
              <div className="pt-2 grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                {recommendation.keyPoints.map((point, idx) => (
                  <div key={idx} className="flex items-start gap-2 text-slate-300 report-text-dark">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 print:text-emerald-600 shrink-0 mt-0.5" />
                    <span className="text-xs leading-tight">{point}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Statutory Disclaimers & Methodology Citations */}
          <div className="p-4 rounded-2xl bg-slate-100 dark:bg-[#070b14] report-card border border-slate-800/80 report-border text-xs text-slate-400 report-text-muted space-y-2 leading-relaxed">
            <div className="flex items-center gap-1.5 font-semibold text-slate-300 report-text-dark text-xs">
              <FileCheck className="w-3.5 h-3.5 text-sky-400" />
              <span>{t.solarReportModal.statutoryDisclaimersTitle}</span>
            </div>
            
            <p>
              • <strong>{t.solarReportModal.methodologyTitle}</strong> {t.solarReportModal.methodologyText}
            </p>
            <p data-testid="report-energy-model">
              • <strong>{t.solarReportModal.yieldBasisLabel}</strong> {yieldBasisText} {t.solarReportModal.energyModelDisclosure}
            </p>
            <p>
              • <strong>{t.solarReportModal.regulatoryTitle}</strong> {t.solarReportModal.regulatoryText}
            </p>
            <p className="text-amber-400/90 print:text-amber-800 flex items-start gap-1.5 pt-1">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>
                {t.solarReportModal.disclaimerFullText}
              </span>
            </p>
          </div>

          {/* Document Footer Verification */}
          <div className="pt-2 pb-1 border-t border-slate-800 report-border flex flex-wrap items-center justify-between text-xs text-slate-500 report-text-muted font-mono">
            <span>{t.solarReportModal.generatedWith}</span>
            <span>{t.solarReportModal.auditRef.replace('{id}', reportId)}</span>
          </div>

        </div>
    </Dialog>
  );
}
