import { useSolarStore } from '../../store/useSolarStore';
import { useGuidanceStore } from '../../store/useGuidanceStore';
import { useLanguage } from '../../i18n/useLanguage';
import { Maximize2, X, Compass } from 'lucide-react';

export function CameraGuidanceToast() {
  const isCameraGuidanceOpen = useGuidanceStore((s) => s.isCameraGuidanceOpen);
  const dismissCameraGuidance = useGuidanceStore((s) => s.dismissCameraGuidance);
  const fitFullModel = useSolarStore((s) => s.fitFullModel);
  const { t } = useLanguage();

  if (!isCameraGuidanceOpen) return null;

  const handleFitFull = () => {
    fitFullModel();
    dismissCameraGuidance(true);
  };

  const handleGotIt = () => {
    dismissCameraGuidance(true);
  };

  return (
    <div
      id="camera-guidance-toast"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-md pointer-events-auto animate-fade-in p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="camera-guidance-heading"
    >
      <div className="glass-panel bg-[#0d1628]/95 border border-slate-700/80 rounded-2xl p-6 sm:p-7 shadow-2xl backdrop-blur-2xl flex flex-col gap-4 max-w-md w-full relative animate-in fade-in zoom-in-95 duration-200">
        {/* Dismiss Cross Button */}
        <button
          onClick={handleGotIt}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          title="Dismiss notice"
          aria-label="Dismiss notice"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Modal Header */}
        <div className="flex items-start gap-3.5 pr-6">
          <div className="w-11 h-11 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-center shrink-0 text-amber-400 shadow-sm mt-0.5">
            <Compass className="w-5 h-5" />
          </div>

          <div className="flex-1">
            <h3
              id="camera-guidance-heading"
              className="text-base sm:text-lg font-bold text-white tracking-tight"
            >
              {t.cameraGuidance?.heading || 'Welcome to RoofRay!'}
            </h3>
            <p className="text-[11px] sm:text-xs text-amber-400 font-medium mt-0.5">
              3D Solar Rooftop Planning & Simulation
            </p>
          </div>
        </div>

        {/* Modal Body / Explanation */}
        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
          {t.cameraGuidance?.message || 'Zoom out for a better view of the complete 3D building model.'}
        </p>

        {/* Modal Actions */}
        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-800">
          <button
            onClick={handleFitFull}
            className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs sm:text-sm flex items-center gap-2 transition-all shadow-md active:scale-95"
            title="Reset camera to complete neighborhood view"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span>{t.cameraGuidance?.fitFullModel || 'Fit Full Model'}</span>
          </button>

          <button
            onClick={handleGotIt}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white text-xs sm:text-sm font-semibold transition-colors"
          >
            {t.cameraGuidance?.gotIt || 'Got It'}
          </button>
        </div>
      </div>
    </div>
  );
}
