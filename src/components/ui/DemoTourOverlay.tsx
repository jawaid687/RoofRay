import { useSolarStore } from '../../store/useSolarStore';
import { useLanguage } from '../../i18n/useLanguage';
import { localizeBuildingName } from '../../i18n/localize';
import { Play, CheckCircle2, X } from 'lucide-react';

/**
 * Demo banner. Over the 3D view in side layouts; in the U4 phone sheet (placement "sheet") it is the
 * sheet's title row while the demo runs.
 */
export function DemoTourOverlay({ placement = 'canvas' }: { placement?: 'canvas' | 'sheet' }) {
  const { t } = useLanguage();
  const isDemoPlaying = useSolarStore((s) => s.isDemoPlaying);
  const demoStep = useSolarStore((s) => s.demoStep);
  const building = useSolarStore((s) => s.getSelectedBuilding());
  const stopDemoTour = useSolarStore((s) => s.stopDemoTour);

  if (!isDemoPlaying && demoStep === 0) return null;

  // Status lines come from the translations, so the banner follows the language switch mid-demo.
  const d = t.demoTour;
  const name = building ? localizeBuildingName(building, t) : '';
  const demoStatusText = [
    '',
    d.status1.replace('{building}', name),
    d.status2.replace('{building}', name),
    d.step3,
    d.status4.replace('{kwh}', String(building?.defaultMonthlyKWh ?? '')),
    d.step5,
    d.step6,
  ][demoStep] ?? '';

  if (placement === 'sheet') {
    return (
      <div id="demo-banner" className="flex items-center gap-2 min-w-0">
        <div className="flex-1 min-w-0">
          <div className="font-semibold text-primary flex items-center gap-2">
            <span className="truncate">{t.demoTour.title}</span>
            <span className="shrink-0 text-xs px-2 py-0.5 rounded-full bg-amber-500/20 text-accent tabular-nums">
              {t.demoTour.step} {demoStep}/6
            </span>
          </div>
          <div className="text-xs font-normal text-secondary tabular-nums mt-0.5 line-clamp-2">{demoStatusText}</div>
        </div>
        <button
          type="button"
          onClick={stopDemoTour}
          className="shrink-0 w-11 h-11 flex items-center justify-center rounded-lg text-secondary hover:text-primary hover:bg-surface-2 transition-colors"
          title={t.demoTour.closeBanner}
          aria-label={t.demoTour.closeBanner}
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <div id="demo-banner" className="absolute top-2 lg:top-20 left-1/2 -translate-x-1/2 max-lg:w-[calc(100%-1rem)] xl:w-max xl:max-w-[calc(100%-36rem)] z-20 pointer-events-auto">
      <div className="glass-panel border-amber-500/40 rounded-2xl px-5 py-3 max-lg:px-3 max-lg:py-1.5 shadow-2xl flex items-center gap-4 max-lg:gap-2 text-sm max-lg:text-xs animate-pulse-subtle">
        <div className="max-lg:hidden w-8 h-8 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-accent">
          {isDemoPlaying ? (
            <Play className="w-4 h-4 fill-amber-400" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-success" />
          )}
        </div>

        <div className="max-lg:flex-1 max-lg:min-w-0">
          <div className="font-semibold text-primary flex items-center gap-2">
            <span>{t.demoTour.title}</span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500/20 text-accent tabular-nums">
              {t.demoTour.step} {demoStep}/6
            </span>
          </div>
          <div className="text-xs text-secondary tabular-nums mt-0.5 max-w-md max-lg:line-clamp-2">
            {demoStatusText}
          </div>
        </div>

        <button
          onClick={stopDemoTour}
          className="p-1 rounded-lg text-secondary hover:text-primary hover:bg-slate-800 transition-colors"
          title={t.demoTour.closeBanner}
          aria-label={t.demoTour.closeBanner}
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
