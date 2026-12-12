import { useState, useEffect, useMemo } from 'react';
import { useSolarStore } from '../../store/useSolarStore';
import { useLanguage } from '../../i18n/useLanguage';
import { Sparkles, Loader2, AlertTriangle, CheckCircle2, Info, XCircle, Calendar, CloudSun, ChevronDown, ChevronUp, Database, Zap } from 'lucide-react';
import { MetricCard } from '../ui/MetricCard';
import { getSolarResourceKey } from '../../services/solarResourceService';
import { buildWeatherCorrection } from '../../calculations/yieldModel';

const MONTH_NAMES_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function SolarAnalysisCard() {
  const { t } = useLanguage();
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

  // Fetch NASA POWER climatology into the store whenever coordinates change. The same data
  // feeds the canonical yield model, so the card and the energy totals always agree.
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

  // Roof-average weather-adjusted irradiation using the yield model's monthly factors
  const weatherAdjustedRoofKWhPerM2 = useMemo(() => {
    if (!annualAnalysisResult || !nasaData) return null;
    const correction = buildWeatherCorrection(nasaData, annualAnalysisResult);
    if (correction.basis !== 'nasa_power_weather_adjusted') return null;
    return Math.round(
      annualAnalysisResult.monthlyAveragesKWhPerM2.reduce(
        (sum, kwh, m) => sum + kwh * correction.monthlyFactors[m],
        0
      )
    );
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
              ? 'bg-sky-600/50 text-sky-200 cursor-wait'
              : isStale
                ? 'bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 shadow-amber-500/25 active:scale-[0.99]'
                : 'bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white shadow-sky-500/20 hover:shadow-sky-500/35 active:scale-[0.99]'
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
            title="Cancel running analysis"
            className="py-2.5 px-3 rounded-xl bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/40 text-xs font-semibold flex items-center gap-1 transition-all"
          >
            <XCircle className="w-4 h-4" />
            <span>{t.solarAnalysis.cancel}</span>
          </button>
        )}
      </div>

      {/* Web Worker Simulation Scanning State */}
      {isBusy && (
        <div className="p-3.5 rounded-xl bg-sky-950/40 border border-sky-800/60 text-xs space-y-2.5">
          <div className="flex items-center justify-between text-sky-300">
            <span className="font-semibold flex items-center gap-1.5">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-400" />
              {t.solarAnalysis.webWorkerTitle}
            </span>
            <span className="text-[11px] font-mono font-bold text-sky-400">{analysisProgress}%</span>
          </div>

          {/* Progress bar */}
          <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-sky-500 to-emerald-400 transition-all duration-150 rounded-full"
              style={{ width: `${Math.max(5, analysisProgress)}%` }}
            />
          </div>

          <p className="text-[11px] text-sky-400/80 leading-relaxed">
            {t.solarAnalysis.webWorkerDesc}
          </p>
        </div>
      )}

      {/* Stale Geometry Advisory */}
      {isStale && (
        <div className="p-3 rounded-xl bg-amber-950/40 border border-amber-800/60 text-xs text-amber-200 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <div className="font-bold text-amber-300">
              {analysisStaleMessage || 'Roof geometry changed — re-analysis required.'}
            </div>
            <p className="text-[11px] text-amber-300/80 leading-relaxed">
              Location or settings changed. Run re-analysis to calculate updated shadow vectors.
            </p>
          </div>
        </div>
      )}

      {/* Success Notification with Execution Time */}
      {isAnalyzed && !isBusy && (
        <div className="p-2.5 rounded-xl bg-emerald-950/40 border border-emerald-800/50 text-xs text-emerald-300 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="font-medium text-[11px]">
              {analysisSuccessMessage || 'Annual solar potential analyzed successfully.'}
            </span>
          </div>
          {analysisExecutionTimeMs !== null && (
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 whitespace-nowrap flex items-center gap-1">
              <Zap className="w-3 h-3 text-emerald-400" />
              <span>{analysisExecutionTimeMs} ms</span>
            </span>
          )}
        </div>
      )}

      {/* Error Notification */}
      {analysisErrorMessage && (
        <div className="p-3 rounded-xl bg-red-950/40 border border-red-800 text-xs text-red-200 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
          <div>
            <div className="font-bold">Solar Analysis Error</div>
            <p className="text-[11px] text-red-300 mt-0.5">{analysisErrorMessage}</p>
          </div>
        </div>
      )}

      {/* Not Analyzed Empty Prompt */}
      {!isAnalyzed && !isBusy && !isStale && (
        <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 text-center space-y-1.5">
          <Info className="w-4 h-4 text-sky-400/80 mx-auto" />
          <div className="text-xs font-semibold text-slate-300">
            Click above to raycast solar exposure.
          </div>
        </div>
      )}

      {/* Analyzed Results */}
      {isAnalyzed && (
        <div className="space-y-3.5">
          {/* Solar Suitability Overview Header */}
          <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-semibold text-slate-300">{t.solarAnalysis.roofSuitability}</span>
                <span className="text-[10px] text-sky-400 font-mono px-1.5 py-0.2 rounded bg-sky-500/10 border border-sky-500/20">
                  {t.solarAnalysis.clearSkyEstimate}
                </span>
              </div>
              <span className="text-sm font-bold font-mono text-emerald-400">
                {suitabilityPercent}% {t.solarAnalysis.viable}
              </span>
            </div>

            {/* Proportional Stacked Exposure Bar */}
            {analysis && (
              <>
                <div className="w-full h-2.5 rounded-full bg-slate-800 overflow-hidden flex">
                  <div
                    style={{ width: `${(analysis.excellentArea / analysis.totalRoofArea) * 100}%` }}
                    className="bg-emerald-500 h-full"
                    title={`Excellent: ${analysis.excellentArea} m²`}
                  />
                  <div
                    style={{ width: `${(analysis.goodArea / analysis.totalRoofArea) * 100}%` }}
                    className="bg-amber-500 h-full"
                    title={`Good: ${analysis.goodArea} m²`}
                  />
                  <div
                    style={{ width: `${(analysis.poorArea / analysis.totalRoofArea) * 100}%` }}
                    className="bg-red-500 h-full"
                    title={`Poor/Shaded: ${analysis.poorArea} m²`}
                  />
                  <div
                    style={{ width: `${(analysis.obstacleArea / analysis.totalRoofArea) * 100}%` }}
                    className="bg-slate-600 h-full"
                    title={`Obstacle: ${analysis.obstacleArea} m²`}
                  />
                </div>

                <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                  <span className="flex items-center gap-1 text-emerald-400">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
                    {analysis.excellentArea} m² Exc
                  </span>
                  <span className="flex items-center gap-1 text-amber-400">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 inline-block" />
                    {analysis.goodArea} m² Good
                  </span>
                  <span className="flex items-center gap-1 text-red-400">
                    <span className="w-1.5 h-1.5 rounded-full bg-red-500 inline-block" />
                    {analysis.poorArea} m² Shaded
                  </span>
                  <span className="flex items-center gap-1 text-slate-400">
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-500 inline-block" />
                    {analysis.obstacleArea} m² Obs
                  </span>
                </div>
              </>
            )}
          </div>

          {/* 12-Month Insolation Interactive Mini-Chart */}
          {annualAnalysisResult && (
            <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-300 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-amber-400" />
                  {t.solarAnalysis.monthlyInsolation}
                </span>
                <span className="text-[10px] text-amber-300 font-mono font-bold">
                  {MONTH_NAMES_SHORT[selectedMonth]}: {annualAnalysisResult.monthlyAveragesKWhPerM2[selectedMonth]} kWh/m²
                </span>
              </div>

              {/* 12 Month Bar Graph */}
              <div className="flex items-end justify-between gap-1 h-16 pt-2">
                {annualAnalysisResult.monthlyAveragesKWhPerM2.map((kwh, mIdx) => {
                  const barHeight = Math.max(12, Math.round((kwh / maxMonthlyVal) * 100));
                  const isSelected = selectedMonth === mIdx;

                  return (
                    <button
                      key={mIdx}
                      onClick={() => {
                        setSelectedMonth(mIdx);
                        setHeatmapMode('monthly');
                      }}
                      title={`${MONTH_NAMES_SHORT[mIdx]}: ${kwh} kWh/m² (click to view monthly heatmap)`}
                      className="flex-1 flex flex-col items-center gap-1 group transition-all"
                    >
                      <div className="w-full bg-slate-800 rounded-t-sm h-full flex items-end overflow-hidden">
                        <div
                          style={{ height: `${barHeight}%` }}
                          className={`w-full rounded-t-sm transition-all duration-300 ${isSelected
                              ? 'bg-amber-400 shadow-md shadow-amber-400/30'
                              : 'bg-sky-500/60 group-hover:bg-sky-400'
                            }`}
                        />
                      </div>
                      <span
                        className={`text-[9px] font-mono transition-colors ${isSelected ? 'text-amber-300 font-bold' : 'text-slate-500 group-hover:text-slate-300'
                          }`}
                      >
                        {MONTH_NAMES_SHORT[mIdx]}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="text-[10px] text-slate-500 text-center font-sans">
                {t.solarAnalysis.clickBarInspect}
              </div>
            </div>
          )}

          {/* NASA POWER Real-World Climatology Comparison (Phase 5 & Priority 3) */}
          <div className="rounded-xl border border-slate-800/80 bg-slate-950/40 overflow-hidden">
            <button
              onClick={() => setShowNasaCard(!showNasaCard)}
              className="w-full p-2.5 flex items-center justify-between text-xs font-semibold text-slate-300 hover:bg-slate-900/40 transition-colors"
            >
              <div className="flex items-center gap-1.5 text-sky-400">
                <CloudSun className="w-3.5 h-3.5 text-sky-400" />
                <span>{t.solarAnalysis.satelliteClimatology}</span>
              </div>
              <div className="flex items-center gap-1 text-[10px] text-slate-500">
                <span>{showNasaCard ? t.solarAnalysis.hide : t.solarAnalysis.inspect}</span>
                {showNasaCard ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </div>
            </button>

            {showNasaCard && (
              <div className="p-3 border-t border-slate-800/60 space-y-2.5 text-xs">
                {loadingNasa ? (
                  <div className="flex items-center justify-center gap-2 py-3 text-slate-400">
                    <Loader2 className="w-4 h-4 animate-spin text-sky-400" />
                    <span>Querying NASA LaRC satellite irradiance database...</span>
                  </div>
                ) : nasaData && nasaData.available ? (
                  <>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="p-2.5 rounded-lg bg-slate-900/60 border border-slate-800">
                        <span className="text-[10px] text-slate-400 block font-mono">{t.solarAnalysis.allSkyInsolation}</span>
                        <div className="text-sm font-bold text-amber-300 mt-0.5">
                          {nasaData.annualAverageAllSkyKWhM2Day} <span className="text-[10px] text-slate-400 font-normal">kWh/m²/day</span>
                        </div>
                        <span className="text-[9px] text-slate-500">Multi-year satellite observation</span>
                      </div>

                      <div className="p-2.5 rounded-lg bg-slate-900/60 border border-slate-800">
                        <span className="text-[10px] text-slate-400 block font-mono">{t.solarAnalysis.cloudAttenuation}</span>
                        <div className="text-sm font-bold text-sky-300 mt-0.5">
                          -{nasaData.averageCloudPenaltyPercent}% <span className="text-[10px] text-slate-400 font-normal">vs clear-sky</span>
                        </div>
                        <span className="text-[9px] text-slate-500">Historical cloud derating factor</span>
                      </div>
                    </div>

                    {annualAnalysisResult && weatherAdjustedRoofKWhPerM2 !== null && (
                      <div className="p-2.5 rounded-lg bg-sky-950/30 border border-sky-800/50 space-y-1 text-xs">
                        <div className="flex justify-between items-center text-slate-200">
                          <span className="font-semibold text-sky-300">{t.solarAnalysis.weatherInformedYield}</span>
                          <span className="font-mono font-bold text-amber-300">
                            {weatherAdjustedRoofKWhPerM2} kWh/m²/yr
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400">
                          {t.solarAnalysis.weatherAdjustedMethodNote} ({annualAnalysisResult.averageAnnualKWhPerM2} kWh/m²/yr clear-sky)
                        </p>
                      </div>
                    )}

                    <div className="p-2 rounded-lg bg-slate-900/80 border border-slate-800/80 space-y-1 text-[10px] text-slate-400 font-sans">
                      <div className="flex items-center gap-1 font-semibold text-slate-300">
                        <Database className="w-3 h-3 text-sky-400" />
                        <span>{t.solarAnalysis.sourceDistinctionNotice}</span>
                      </div>
                      <p className="text-slate-400">
                        Raycast geometric shading (NOAA) & 30-yr satellite climatology ({nasaData.source}).
                      </p>
                      <p className="text-amber-400/90 font-medium flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3 shrink-0 text-amber-400" />
                        <span>Estimates for planning and feasibility screening.</span>
                      </p>
                    </div>
                  </>
                ) : (
                  <div className="p-2.5 rounded-lg bg-slate-900/40 border border-slate-800 text-[10px] text-slate-400 space-y-0.5">
                    <div className="text-amber-300 font-semibold flex items-center gap-1.5 text-xs">
                      <Database className="w-3.5 h-3.5" />
                      <span>Satellite Climatology Offline</span>
                    </div>
                    <p className="text-slate-400">
                      Operating in astronomical clear-sky raycasting mode.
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
                <span className="font-mono text-sky-400">{analysis.recommendedZone.area} m²</span>
              </div>
              <p className="text-[11px] text-sky-300/80 mt-1">
                Identified rectangular zone ({analysis.recommendedZone.width}m × {analysis.recommendedZone.length}m) with average {(analysis.recommendedZone.avgExposure * 100).toFixed(0)}% solar exposure unblocked by obstacles.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
