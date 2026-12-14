import { useState, useEffect, useMemo } from 'react';
import { useSolarStore } from '../../store/useSolarStore';
import { useLanguage } from '../../i18n/useLanguage';
import { localizeStoreMessage } from '../../i18n/localize';
import { Sparkles, Loader2, AlertTriangle, CheckCircle2, XCircle, Calendar, CloudSun, ChevronDown, ChevronUp, Database, Zap } from 'lucide-react';
import { MetricCard } from '../ui/MetricCard';
import { Disclosure } from '../ui/Disclosure';
import { usePlannerStore } from '../../store/usePlannerStore';
import { getSolarResourceKey } from '../../services/solarResourceService';
import { buildWeatherCorrection, getRoofMeanPoaKWhPerM2 } from '../../calculations/yieldModel';


export function SolarAnalysisCard() {
  const { t, language } = useLanguage();
  const monthNames = Array.from({ length: 12 }, (_, i) =>
    new Date(2000, i, 1).toLocaleDateString(language === 'bn' ? 'bn-BD' : 'en-US', { month: 'short' })
  );
  const selectedBuildingId = useSolarStore((s) => s.selectedBuildingId);
  const buildings = useSolarStore((s) => s.buildings);
  const analysisResults = useSolarStore((s) => s.analysisResults);
  const analysisStatus = useSolarStore((s) => s.analysisStatus);
  const analysisSuccessMessage = useSolarStore((s) => s.analysisSuccessMessage);
  const analysisErrorMessage = useSolarStore((s) => s.analysisErrorMessage);
  const analysisStaleMessage = useSolarStore((s) => s.analysisStaleMessage);
  const isAnalyzing = useSolarStore((s) => s.isAnalyzing);
  const runAnalysis = useSolarStore((s) => s.runAnalysisForSelectedBuilding);
  const cancelAnalysis = useSolarStore((s) => s.cancelAnalysis);
  const analysisProgress = useSolarStore((s) => s.analysisProgress);
  const annualAnalysisResult = useSolarStore((s) => s.annualAnalysisResult);
  const analysisExecutionTimeMs = useSolarStore((s) => s.analysisExecutionTimeMs);
  const selectedMonth = useSolarStore((s) => s.selectedMonth);
  const setSelectedMonth = useSolarStore((s) => s.setSelectedMonth);
  const setHeatmapMode = useSolarStore((s) => s.setHeatmapMode);
  const location = useSolarStore((s) => s.location);

  const solarResources = useSolarStore((s) => s.solarResources);
  const loadSolarResource = useSolarStore((s) => s.loadSolarResource);
  const nasaData = solarResources[getSolarResourceKey(location.latitude, location.longitude)] ?? null;
  const [loadingNasa, setLoadingNasa] = useState(false);
  const [showNasaCard, setShowNasaCard] = useState(true);
  const detailsOpen = usePlannerStore((s) => s.open.analysis);
  const toggle = usePlannerStore((s) => s.toggle);

  // Fetch NASA POWER climatology into the store whenever coordinates change. The same data
  // feeds the canonical yield model; the roof irradiation below is computed from the same model.
  useEffect(() => {
    let isCurrent = true;
    setLoadingNasa(true);
    loadSolarResource(location.latitude, location.longitude).finally(() => {
      if (isCurrent) setLoadingNasa(false);
    });

    return () => {
      isCurrent = false;
    };
  }, [location.latitude, location.longitude, loadSolarResource]);

  // Roof-average plane-of-array irradiation from the same POA components as the energy model
  // (NASA beam/diffuse, per-cell shading and sky view; getRoofMeanPoaKWhPerM2). On the clear-sky
  // fallback it is the clear-sky model's value, labelled as such.
  const roofIrradiation = useMemo(() => {
    if (!annualAnalysisResult || !nasaData) return null;
    const correction = buildWeatherCorrection(nasaData, annualAnalysisResult);
    const roof = getRoofMeanPoaKWhPerM2(annualAnalysisResult, correction);
    if (!roof) return null;
    return { kWhPerM2: Math.round(roof.annual), weatherAdjusted: correction.basis === 'nasa_power_weather_adjusted' };
  }, [annualAnalysisResult, nasaData]);

  const building = buildings.find((b) => b.id === selectedBuildingId);
  const analysis = selectedBuildingId ? analysisResults[selectedBuildingId] : undefined;

  if (!building) return null;

  const isAnalyzed = analysisStatus === 'analyzed' && (!!analysis || !!annualAnalysisResult);
  const isStale = analysisStatus === 'stale';
  const isBusy = isAnalyzing || analysisStatus === 'analyzing';

  const suitabilityPercent = analysis && analysis.totalRoofArea > 0
    ? Math.round((analysis.recommendedInstallationArea / analysis.totalRoofArea) * 100)
    : annualAnalysisResult && annualAnalysisResult.totalRoofArea > 0
      ? Math.round((annualAnalysisResult.recommendedArea / annualAnalysisResult.totalRoofArea) * 100)
      : 0;

  // Find max monthly kWh/m² for bar chart scaling
  const maxMonthlyVal = annualAnalysisResult
    ? Math.max(...annualAnalysisResult.monthlyAveragesKWhPerM2, 1)
    : 180;

  return (
    <div className="space-y-3.5">
      {/* Primary Action Button */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => runAnalysis()}
          disabled={isBusy}
          className={`flex-1 py-2.5 px-4 rounded-xl font-semibold text-xs flex items-center justify-center gap-2 shadow-lg transition-all ${isBusy
              ? 'bg-surface-2 text-secondary cursor-wait'
              : isStale
                ? 'bg-accent hover:bg-amber-300 text-slate-950 active:scale-[0.99]'
                : 'bg-info hover:bg-sky-300 text-slate-950 active:scale-[0.99]'
            }`}
        >
          {isBusy ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>{t.solarAnalysis.analyzingProgress} ({analysisProgress}%)...</span>
            </>
          ) : isStale ? (
            <>
              <Sparkles className="w-4 h-4 fill-current" />
              <span>{t.solarAnalysis.reanalyzePotential}</span>
            </>
          ) : isAnalyzed ? (
            <>
              <Sparkles className="w-4 h-4" />
              <span>{t.solarAnalysis.rerunAnalysis}</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>{t.solarAnalysis.runAnalysis}</span>
            </>
          )}
        </button>

        {isBusy && (
          <button
            onClick={() => cancelAnalysis()}
            title={t.planner.expert.cancelHint}
            className="py-2.5 px-3 rounded-xl bg-red-500/20 hover:bg-red-500/30 text-danger border border-red-500/40 text-xs font-semibold flex items-center gap-1 transition-all"
          >
            <XCircle className="w-4 h-4" />
            <span>{t.solarAnalysis.cancel}</span>
          </button>
        )}
      </div>

      {/* Web Worker Simulation Scanning State */}
      {isBusy && (
        <div className="p-3.5 rounded-xl bg-sky-950/40 border border-sky-800/60 text-xs space-y-2.5">
          <div className="flex items-center justify-between text-info">
            <span className="font-semibold flex items-center gap-1.5">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-info" />
              {t.solarAnalysis.webWorkerTitle}
            </span>
            <span className="text-xs font-mono font-bold text-info">{analysisProgress}%</span>
          </div>

          {/* Progress bar */}
          <div className="w-full h-2 bg-surface-2 rounded-full overflow-hidden">
            <div
              className="h-full bg-info transition-all duration-150 rounded-full"
              style={{ width: `${Math.max(5, analysisProgress)}%` }}
            />
          </div>

          <p className="text-xs text-info/80 leading-relaxed">
            {t.solarAnalysis.webWorkerDesc}
          </p>
        </div>
      )}

      {/* Stale Geometry Advisory */}
      {isStale && (
        <div className="p-3 rounded-xl bg-amber-950/40 border border-amber-800/60 text-xs text-amber-200 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-accent shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <div className="font-bold text-accent">
              {analysisStaleMessage || t.solarAnalysis.staleAnalysisTitle}
            </div>
            <p className="text-xs text-accent/80 leading-relaxed">
              {t.planner.analysisStaleNote}
            </p>
          </div>
        </div>
      )}

      {/* Success Notification with Execution Time */}
      {isAnalyzed && !isBusy && (
        <div className="p-2.5 rounded-xl bg-emerald-950/40 border border-emerald-800/50 text-xs text-success flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-success shrink-0" />
            <span className="font-medium text-xs">
              {analysisSuccessMessage
                ? localizeStoreMessage(analysisSuccessMessage, t)
                : t.planner.expert.successFallback}
            </span>
          </div>
          {analysisExecutionTimeMs !== null && (
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-success border border-emerald-500/30 whitespace-nowrap flex items-center gap-1">
              <Zap className="w-3 h-3 text-success" />
              <span>{analysisExecutionTimeMs} ms</span>
            </span>
          )}
        </div>
      )}

      {/* Error Notification */}
      {analysisErrorMessage && (
        <div className="p-3 rounded-xl bg-red-950/40 border border-red-800 text-xs text-red-200 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-danger shrink-0 mt-0.5" />
          <div>
            <div className="font-bold">{t.planner.analysisErrorTitle}</div>
            <p className="text-xs text-danger mt-0.5">{localizeStoreMessage(analysisErrorMessage, t)}</p>
          </div>
        </div>
      )}

      {/* Analyzed Results */}
      {isAnalyzed && (
        <div className="space-y-3.5">
          {/* Solar Suitability Overview Header */}
          <div className="p-3.5 rounded-xl bg-surface-1/60 border border-default space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-semibold text-secondary">{t.solarAnalysis.roofSuitability}</span>
                <span className="text-xs text-info font-mono px-1.5 py-0.2 rounded bg-sky-500/10 border border-sky-500/20">
                  {t.solarAnalysis.clearSkyEstimate}
                </span>
              </div>
              <span className="text-sm font-bold font-mono text-success">
                {suitabilityPercent}% {t.solarAnalysis.viable}
              </span>
            </div>

            {/* Proportional Stacked Exposure Bar */}
            {analysis && (
              <>
                <div className="w-full h-2.5 rounded-full bg-surface-2 overflow-hidden flex">
                  <div
                    style={{ width: `${(analysis.excellentArea / analysis.totalRoofArea) * 100}%` }}
                    className="bg-emerald-500 h-full"
                    title={t.planner.expert.excellentTip.replace('{area}', String(analysis.excellentArea))}
                  />
                  <div
                    style={{ width: `${(analysis.goodArea / analysis.totalRoofArea) * 100}%` }}
                    className="bg-amber-500 h-full"
                    title={t.planner.expert.goodTip.replace('{area}', String(analysis.goodArea))}
                  />
                  <div
                    style={{ width: `${(analysis.poorArea / analysis.totalRoofArea) * 100}%` }}
                    className="bg-red-500 h-full"
                    title={t.planner.expert.poorTip.replace('{area}', String(analysis.poorArea))}
                  />
                  <div
                    style={{ width: `${(analysis.obstacleArea / analysis.totalRoofArea) * 100}%` }}
                    className="bg-slate-600 h-full"
                    title={t.planner.expert.obstacleTip.replace('{area}', String(analysis.obstacleArea))}
                  />
                </div>

                <div className="flex items-center justify-between text-xs text-secondary font-mono">
                  <span className="flex items-center gap-1 text-success">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
                    {analysis.excellentArea} m² {t.solarAnalysis.excShort}
                  </span>
                  <span className="flex items-center gap-1 text-accent">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 inline-block" />
                    {analysis.goodArea} m² {t.solarAnalysis.goodShort}
                  </span>
                  <span className="flex items-center gap-1 text-danger">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-500 inline-block" />
                    {analysis.poorArea} m² {t.solarAnalysis.shadedShort}
                  </span>
                  <span className="flex items-center gap-1 text-secondary">
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-500 inline-block" />
                    {analysis.obstacleArea} m² {t.solarAnalysis.obsShort}
                  </span>
                </div>
              </>
            )}
          </div>

          <Disclosure
            title={t.planner.analysisDetails}
            open={detailsOpen}
            onToggle={() => toggle('analysis')}
            keepMounted
          >
            <div className="space-y-3.5 pt-3">
          {/* 12-Month Insolation Interactive Mini-Chart */}
          {annualAnalysisResult && (
            <div className="p-3.5 rounded-xl bg-surface-1/60 border border-default space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-secondary flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-accent" />
                  {t.solarAnalysis.monthlyInsolation}
                </span>
                <span className="text-xs text-accent font-mono font-bold">
                  {monthNames[selectedMonth]}: {annualAnalysisResult.monthlyAveragesKWhPerM2[selectedMonth]} kWh/m²
                </span>
              </div>

              {/* 12 Month Bar Graph: each column has a definite height, so the % bars resolve */}
              <div className="grid grid-cols-12 gap-1 h-24 pt-2">
                {annualAnalysisResult.monthlyAveragesKWhPerM2.map((kwh, mIdx) => {
                  const barPercent = maxMonthlyVal > 0 ? (kwh / maxMonthlyVal) * 100 : 0;
                  const isSelected = selectedMonth === mIdx;
                  const barLabel = `${monthNames[mIdx]}: ${kwh} kWh/m². ${t.solarAnalysis.monthBarHint}`;

                  return (
                    <button
                      key={mIdx}
                      type="button"
                      onClick={() => {
                        setSelectedMonth(mIdx);
                        setHeatmapMode('monthly');
                      }}
                      title={barLabel}
                      aria-label={barLabel}
                      aria-pressed={isSelected}
                      className="h-full min-w-0 flex flex-col items-center gap-1 group"
                    >
                      <span className="relative w-full flex-1 min-h-0 bg-surface-2 rounded-t-sm overflow-hidden">
                        <span
                          style={{ height: `${barPercent}%`, minHeight: kwh > 0 ? 2 : 0 }}
                          className={`absolute inset-x-0 bottom-0 rounded-t-sm transition-colors ${
                            isSelected ? 'bg-accent' : 'bg-info/70 group-hover:bg-info'
                          }`}
                        />
                      </span>
                      {/* Every other month is labelled so Bangla names do not collide */}
                      <span
                        aria-hidden="true"
                        className={`text-xs leading-4 whitespace-nowrap ${mIdx % 2 ? 'invisible' : ''} ${
                          isSelected ? 'text-accent font-bold' : 'text-muted group-hover:text-secondary'
                        }`}
                      >
                        {monthNames[mIdx]}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="text-xs text-muted text-center font-sans">
                {t.solarAnalysis.clickBarInspect}
              </div>
            </div>
          )}

          {/* NASA POWER Real-World Climatology Comparison (Phase 5 & Priority 3) */}
          <div className="rounded-xl border border-default/80 bg-bg/40 overflow-hidden">
            <button
              onClick={() => setShowNasaCard(!showNasaCard)}
              className="w-full p-2.5 flex items-center justify-between text-xs font-semibold text-secondary hover:bg-surface-1/40 transition-colors"
            >
              <div className="flex items-center gap-1.5 text-info">
                <CloudSun className="w-3.5 h-3.5 text-info" />
                <span>{t.solarAnalysis.satelliteClimatology}</span>
              </div>
              <div className="flex items-center gap-1 text-xs text-muted">
                <span>{showNasaCard ? t.solarAnalysis.hide : t.solarAnalysis.inspect}</span>
                {showNasaCard ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </div>
            </button>

            {showNasaCard && (
              <div className="p-3 border-t border-default/60 space-y-2.5 text-xs">
                {loadingNasa ? (
                  <div className="flex items-center justify-center gap-2 py-3 text-secondary">
                    <Loader2 className="w-4 h-4 animate-spin text-info" />
                    <span>{t.planner.expert.queryingNasa}</span>
                  </div>
                ) : nasaData && nasaData.available ? (
                  <>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="p-2.5 rounded-lg bg-surface-1/60 border border-default">
                        <span className="text-xs text-secondary block font-mono">{t.solarAnalysis.allSkyInsolation}</span>
                        <div className="text-sm font-bold text-accent mt-0.5">
                          {nasaData.annualAverageAllSkyKWhM2Day} <span className="text-xs text-secondary font-normal">kWh/m²/day</span>
                        </div>
                        <span className="text-xs text-muted">{t.planner.expert.multiYear}</span>
                      </div>

                      <div className="p-2.5 rounded-lg bg-surface-1/60 border border-default">
                        <span className="text-xs text-secondary block font-mono">{t.solarAnalysis.cloudAttenuation}</span>
                        <div className="text-sm font-bold text-info mt-0.5">
                          -{nasaData.averageCloudPenaltyPercent}% <span className="text-xs text-secondary font-normal">{t.planner.expert.vsClearSky}</span>
                        </div>
                        <span className="text-xs text-muted">{t.planner.expert.cloudFactor}</span>
                      </div>
                    </div>

                    {annualAnalysisResult && roofIrradiation !== null && (
                      <div className="p-2.5 rounded-lg bg-sky-950/30 border border-sky-800/50 space-y-1 text-xs">
                        <div className="flex justify-between items-center text-primary">
                          <span className="font-semibold text-info">
                            {roofIrradiation.weatherAdjusted ? t.solarAnalysis.weatherInformedYield : t.solarAnalysis.clearSkyEstimate}
                          </span>
                          <span className="font-mono font-bold text-accent">
                            {roofIrradiation.kWhPerM2} kWh/m²/yr
                          </span>
                        </div>
                        <p className="text-xs text-secondary">
                          {roofIrradiation.weatherAdjusted
                            ? `${t.solarAnalysis.weatherAdjustedMethodNote} (${annualAnalysisResult.averageAnnualKWhPerM2} kWh/m²/yr ${t.planner.expert.clearSky})`
                            : t.solarAnalysis.roofIrradiationClearSkyNote}
                        </p>
                      </div>
                    )}

                    <div className="p-2 rounded-lg bg-surface-1/80 border border-default/80 space-y-1 text-xs text-secondary font-sans">
                      <div className="flex items-center gap-1 font-semibold text-secondary">
                        <Database className="w-3 h-3 text-info" />
                        <span>{t.solarAnalysis.sourceDistinctionNotice}</span>
                      </div>
                      <p className="text-secondary">
                        {t.planner.expert.method.replace('{source}', nasaData.source)}
                      </p>
                      <p className="text-accent/90 font-medium flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3 shrink-0 text-accent" />
                        <span>{t.planner.expert.screeningNote}</span>
                      </p>
                    </div>
                  </>
                ) : (
                  <div className="p-2.5 rounded-lg bg-surface-1/40 border border-default text-xs text-secondary space-y-0.5">
                    <div className="text-accent font-semibold flex items-center gap-1.5 text-xs">
                      <Database className="w-3.5 h-3.5" />
                      <span>{t.planner.expert.offlineTitle}</span>
                    </div>
                    <p className="text-secondary">
                      {t.planner.expert.offlineDesc}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Metric Cards Grid */}
          <div className="grid grid-cols-2 gap-2">
            <MetricCard
              label={t.solarAnalysis.recommendedArea}
              value={annualAnalysisResult ? annualAnalysisResult.recommendedArea : (analysis?.recommendedInstallationArea ?? 0)}
              unit="m²"
              subtext={t.solarAnalysis.contiguousZoneSubtext || 'Contiguous unshaded zone'}
              variant="success"
            />
            <MetricCard
              label={t.solarAnalysis.annualInsolation}
              value={annualAnalysisResult ? annualAnalysisResult.averageAnnualKWhPerM2 : '--'}
              unit={annualAnalysisResult ? 'kWh/m²' : ''}
              subtext={t.solarAnalysis.clearSkySubtext || 'Clear-sky estimate'}
              variant="highlight"
            />
            <MetricCard
              label={t.solarAnalysis.exposureScore}
              value={
                annualAnalysisResult
                  ? `${Math.round(annualAnalysisResult.averageAnnualExposure * 100)}%`
                  : analysis
                    ? `${Math.round(analysis.averageExposureScore * 100)}%`
                    : '--'
              }
              subtext={t.solarAnalysis.daylightFactorSubtext || '12-month daylight factor'}
              variant="highlight"
            />
            <MetricCard
              label={t.solarAnalysis.obstacleFootprint}
              value={annualAnalysisResult ? annualAnalysisResult.obstacleArea : (analysis?.obstacleArea ?? 0)}
              unit="m²"
              subtext={t.solarAnalysis.obstacleSubtext || 'Physical HVAC & tanks'}
              variant="default"
            />
          </div>

          {/* Contiguous Zone Details */}
          {analysis?.recommendedZone && (
            <div className="p-3 rounded-xl bg-sky-950/20 border border-sky-800/40 text-xs text-sky-200">
              <div className="font-semibold flex items-center justify-between">
                <span>{t.solarAnalysis.bestContiguousZone}</span>
                <span className="font-mono text-info">{analysis.recommendedZone.area} m²</span>
              </div>
              <p className="text-xs text-info/80 mt-1">
                {t.planner.expert.zoneDesc
                  .replace('{width}', String(analysis.recommendedZone.width))
                  .replace('{length}', String(analysis.recommendedZone.length))
                  .replace('{exposure}', (analysis.recommendedZone.avgExposure * 100).toFixed(0))}
              </p>
            </div>
          )}
            </div>
          </Disclosure>
        </div>
      )}
    </div>
  );
}
