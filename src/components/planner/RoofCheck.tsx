import { useEffect } from 'react';
import { useSolarStore } from '../../store/useSolarStore';
import { useChosen } from '../../store/usePlanChoices';
import { useLanguage } from '../../i18n/useLanguage';
import { localizeStoreMessage } from '../../i18n/localize';

/** The check's line describes the yearly sun map, so the roof shows it until there are panels to colour. */
export function showRoofSunMap() {
  const solar = useSolarStore.getState();
  if (solar.placedPanels.length > 0) return;
  solar.setHeatmapMode('annual');
  solar.setShowHeatmap(true);
}

/** Checks the chosen roof by itself and says, in one line and one bar, how much of it suits solar. */
export function RoofCheck() {
  const { t } = useLanguage();
  const { ready } = useChosen();
  const status = useSolarStore((s) => s.analysisStatus);
  const progress = useSolarStore((s) => s.analysisProgress);
  const error = useSolarStore((s) => s.analysisErrorMessage);
  const analysis = useSolarStore((s) => s.annualAnalysisResult);
  const run = useSolarStore((s) => s.runAnalysisForSelectedBuilding);
  const analyzed = status === 'analyzed';

  // After an error only the button retries.
  useEffect(() => {
    if (ready && !error && (status === 'not_analyzed' || status === 'stale')) void run();
  }, [ready, status, error, run]);

  useEffect(() => {
    if (!ready || !analyzed) return;
    showRoofSunMap();
  }, [ready, analyzed]);

  if (!ready) return null;
  const percent = analyzed && analysis && analysis.totalRoofArea > 0 ? Math.round((analysis.recommendedArea / analysis.totalRoofArea) * 100) : null;

  return (
    <div data-testid="roof-check" className="rounded-xl bg-surface-1 p-3 space-y-2" aria-live="polite">
      {percent !== null && analysis ? (
        <>
          <p className="text-sm font-semibold text-primary">
            {t.simple.usableRoof.replace('{area}', Math.round(analysis.recommendedArea).toLocaleString()).replace('{percent}', String(percent))}
          </p>
          <div className="h-2 rounded-full bg-surface-2 overflow-hidden" aria-hidden="true">
            <div className="h-full rounded-full bg-success" style={{ width: `${percent}%` }} />
          </div>
        </>
      ) : error ? (
        <>
          <p className="text-xs text-danger">{localizeStoreMessage(error, t)}</p>
          <button type="button" onClick={() => void run()} className="w-full min-h-11 rounded-xl border border-control text-sm font-semibold text-secondary hover:text-primary">
            {t.simple.tryAgain}
          </button>
        </>
      ) : (
        <p className="text-sm text-primary">{t.simple.checking.replace('{progress}', String(progress))}</p>
      )}
    </div>
  );
}
