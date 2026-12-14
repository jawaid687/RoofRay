import { useSolarStore } from '../../store/useSolarStore';
import { useGuidanceStore } from '../../store/useGuidanceStore';
import { useRouter } from '../../router/Router';
import { useLanguage } from '../../i18n/useLanguage';
import { Play, RotateCcw, Building2, Home, FileText, HelpCircle, BookOpen } from 'lucide-react';
import { useReportStore } from '../../store/useReportStore';
import { RoofRayLogo } from '../ui/RoofRayLogo';

export function Header() {
  const selectedBuildingId = useSolarStore((s) => s.selectedBuildingId);
  const buildings = useSolarStore((s) => s.buildings);
  const selectedBuilding = buildings.find((b) => b.id === selectedBuildingId);
  const resetToDefaultView = useSolarStore((s) => s.resetToDefaultView);
  const startDemoTour = useSolarStore((s) => s.startDemoTour);
  const isDemoPlaying = useSolarStore((s) => s.isDemoPlaying);
  const selectBuilding = useSolarStore((s) => s.selectBuilding);
  const openHelpModal = useGuidanceStore((s) => s.openHelpModal);

  const { navigate } = useRouter();
  const { language, toggleLanguage, t } = useLanguage();
  const openReport = useReportStore((s) => s.openReport);

  return (
    <>
      <header className="h-header w-full glass-panel border-b border-default bg-bg/95 px-4 max-[399px]:px-2 sm:px-5 flex items-center justify-between z-20 shrink-0">
        {/* Brand & Building Selection */}
        <div className="flex items-center gap-3 sm:gap-4">
          <div
            className="flex items-center gap-2.5 cursor-pointer group"
            onClick={() => navigate('/')}
            title={t.nav.landingTitle}
          >
            <RoofRayLogo size={28} />
            <span className="text-base font-bold tracking-tight text-white font-sans max-[399px]:sr-only">
              RoofRay
            </span>
          </div>

          {/* Building Selector Dropdown */}
          <div data-tour="building-selector" className="hidden lg:flex items-center ml-2 pl-3 border-l border-default">
            <div className="flex items-center gap-2 text-xs text-secondary">
              <Building2 className="w-3.5 h-3.5 text-accent" />
              <span className="text-secondary text-xs">{t.nav.activeBuilding}</span>
              <select
                value={selectedBuilding?.id || ''}
                onChange={(e) => selectBuilding(e.target.value || null)}
                className="bg-surface-1 border border-control rounded-md px-2.5 py-1 text-xs text-primary focus:outline-none focus:border-amber-400 font-medium cursor-pointer"
              >
                {buildings.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.width}m × {b.length}m)
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-1.5 max-[399px]:gap-1 sm:gap-2">
          {/* Back to Home Button */}
          <button
            onClick={() => navigate('/')}
            className="hidden sm:block p-2 rounded-lg border border-default bg-surface-1/80 hover:bg-slate-800 text-secondary hover:text-white text-xs font-medium transition-all"
            title={t.nav.home}
            aria-label={t.nav.home}
          >
            <Home className="w-4 h-4 text-secondary" />
          </button>

          {/* Language Switcher */}
          <button
            onClick={toggleLanguage}
            className="px-2.5 py-1.5 rounded-lg border border-default bg-surface-1/80 hover:bg-slate-800 text-secondary hover:text-white text-xs font-semibold transition-all"
            title={t.nav.switchLanguageTitle}
            aria-label={t.nav.switchLanguageLabel}
          >
            <span>{language === 'en' ? 'বাংলা' : 'EN'}</span>
          </button>

          {/* Export Report Button */}
          <button
            onClick={openReport}
            className="p-2 rounded-lg border border-default bg-surface-1/80 hover:bg-slate-800 text-primary text-xs font-medium transition-all"
            title={t.nav.exportReport}
            aria-label={t.nav.exportReport}
          >
            <FileText className="w-4 h-4 text-info" />
          </button>

          {/* Documentation Button */}
          <button
            onClick={() => navigate('/docs')}
            className="p-2 rounded-lg border border-default bg-surface-1/80 hover:bg-slate-800 text-secondary hover:text-white text-xs font-medium transition-all"
            title={t.nav.docs}
            aria-label={t.nav.docs}
          >
            <BookOpen className="w-4 h-4 text-secondary" />
          </button>

          {/* Reset Camera Button */}
          <button
            data-tour="reset-camera"
            onClick={resetToDefaultView}
            className="p-2 rounded-lg border border-default bg-surface-1/80 hover:bg-slate-800 text-secondary hover:text-white text-xs font-medium transition-all"
            title={t.nav.resetCamera}
            aria-label={t.nav.resetCamera}
          >
            <RotateCcw className="w-4 h-4 text-secondary" />
          </button>

          {/* Guide & Help Button */}
          <button
            id="tour-guide-help"
            data-tour="guide-help"
            onClick={openHelpModal}
            className="p-2 rounded-lg border border-strong/80 bg-surface-1/90 hover:bg-slate-800 text-primary hover:text-white text-xs font-semibold transition-all shadow-sm"
            title={t.nav.guideHelp}
            aria-label={t.nav.guideHelp}
          >
            <HelpCircle className="w-4 h-4 text-accent" />
          </button>

          {/* Run Demo Button (Primary Hackathon CTA) */}
          <button
            onClick={startDemoTour}
            disabled={isDemoPlaying}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold shadow-sm transition-all ${
              isDemoPlaying
                ? 'bg-amber-600/50 text-amber-200 cursor-not-allowed'
                : 'bg-accent hover:bg-amber-300 text-slate-950 font-bold active:scale-95'
            }`}
            title={t.nav.runDemo}
            aria-label={t.nav.runDemo}
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span className="hidden sm:inline">{t.nav.runDemo}</span>
          </button>
        </div>
      </header>
    </>
  );
}
