import { useSolarStore } from '../../store/useSolarStore';
import { useRouter } from '../../router/Router';
import { useLanguage } from '../../i18n/useLanguage';
import { Menu, type MenuEntry } from '../ui/primitives/Menu';
import { useHelpEntries } from '../../tour/useHelpEntries';
import { Play, RotateCcw, Home, FileText, HelpCircle, Menu as MenuIcon, Languages, SlidersHorizontal } from 'lucide-react';
import { useReportStore } from '../../store/useReportStore';
import { usePreferencesStore } from '../../store/usePreferencesStore';
import { switchUiMode } from '../../store/uiMode';
import { SegmentedControl } from '../ui/SegmentedControl';
import { RoofRayLogo } from '../ui/RoofRayLogo';
import { ThemeToggle } from '../ui/ThemeToggle';

export function Header() {
  const resetToDefaultView = useSolarStore((s) => s.resetToDefaultView);
  const startDemoTour = useSolarStore((s) => s.startDemoTour);
  const isDemoPlaying = useSolarStore((s) => s.isDemoPlaying);
  const helpEntries = useHelpEntries();

  const { navigate } = useRouter();
  const { language, toggleLanguage, t } = useLanguage();
  const openReport = useReportStore((s) => s.openReport);
  const uiMode = usePreferencesStore((s) => s.uiMode);

  return (
    <>
      <header className="h-header w-full glass-panel border-b border-default bg-bg/95 px-4 max-[399px]:px-2 sm:px-5 flex items-center justify-between z-[45] shrink-0">
        {/* Brand */}
        <div className="flex items-center gap-3 sm:gap-4">
          <div
            className="flex items-center gap-2.5 cursor-pointer group"
            onClick={() => navigate('/')}
            title={t.nav.landingTitle}
          >
            <RoofRayLogo size={28} className="max-[339px]:sr-only" />
            <img src="/solar-favicon.svg" alt="" className="hidden max-[339px]:block w-7 h-7" />
          </div>

        </div>

        {/* Phones (below 640px): every action is in one menu, so the header stays one compact row */}
        <div className="sm:hidden flex items-center gap-2">
          <ThemeToggle className="w-11 h-11 flex items-center justify-center" />
          <HeaderMenu />
        </div>

        {/* Action Controls */}
        <div className="hidden sm:flex items-center gap-1.5 max-[399px]:gap-1 sm:gap-2">
          {/* Back to Home Button */}
          <button
            onClick={() => navigate('/')}
            className="hidden md:block p-2 rounded-lg border border-default bg-surface-1/80 hover:bg-slate-800 text-secondary hover:text-white text-xs font-medium transition-all"
            title={t.nav.home}
            aria-label={t.nav.home}
          >
            <Home className="w-4 h-4 text-secondary" />
          </button>

          {/* Simple / Advanced view (phones: in the menu) */}
          <SegmentedControl
            label={t.app.uiModeLabel}
            value={uiMode}
            onChange={switchUiMode}
            options={[
              { value: 'simple', label: t.app.uiModeSimple },
              { value: 'advanced', label: t.app.uiModeAdvanced },
            ]}
          />

          <ThemeToggle />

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
            className="p-2 rounded-lg border border-default bg-surface-1/80 hover:bg-slate-800 text-primary text-xs font-medium transition-all flex items-center gap-1.5"
            title={t.nav.exportReport}
            aria-label={t.nav.exportReport}
          >
            <FileText className="w-4 h-4 text-info" />
            <span className="hidden xl:inline">{t.nav.exportReport}</span>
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

          {/* Help: the tour, the Manual Studio walkthrough and the documentation */}
          <Menu
            id="help-menu"
            tour="help"
            label={t.nav.help}
            icon={<HelpCircle className="w-4 h-4 text-accent" />}
            entries={helpEntries}
            className="p-2 rounded-lg border border-default bg-surface-1/80 hover:bg-slate-800 text-primary transition-all"
          />

          {/* Run Demo Button (Primary Hackathon CTA) */}
          <button
            onClick={startDemoTour}
            disabled={isDemoPlaying}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold shadow-sm transition-all ${
              isDemoPlaying
                ? 'bg-amber-600/50 text-amber-200 cursor-not-allowed'
                : 'bg-accent hover:bg-accent/90 text-bg font-bold active:scale-95'
            }`}
            title={t.nav.runDemo}
            aria-label={t.nav.runDemo}
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span className="hidden md:inline lg:hidden xl:inline whitespace-nowrap">{t.nav.runDemo}</span>
          </button>
        </div>
      </header>
    </>
  );
}

/** Phones: every header action is in one menu, so the header stays one compact row. */
function HeaderMenu() {
  const { language, toggleLanguage, t } = useLanguage();
  const { navigate } = useRouter();
  const openReport = useReportStore((s) => s.openReport);
  const helpEntries = useHelpEntries();
  const resetToDefaultView = useSolarStore((s) => s.resetToDefaultView);
  const startDemoTour = useSolarStore((s) => s.startDemoTour);
  const isDemoPlaying = useSolarStore((s) => s.isDemoPlaying);
  const uiMode = usePreferencesStore((s) => s.uiMode);

  const entries: MenuEntry[] = [
    { id: 'view', label: uiMode === 'simple' ? t.app.switchToAdvanced : t.app.switchToSimple, icon: <SlidersHorizontal className="w-4 h-4 text-secondary" />, onSelect: () => switchUiMode(uiMode === 'simple' ? 'advanced' : 'simple') },
    { id: 'language', label: language === 'en' ? 'বাংলা' : 'English', icon: <Languages className="w-4 h-4 text-secondary" />, onSelect: toggleLanguage },
    { id: 'report', label: t.nav.exportReport, icon: <FileText className="w-4 h-4 text-info" />, onSelect: openReport },
    { id: 'demo', label: t.nav.runDemo, icon: <Play className="w-4 h-4 text-accent fill-current" />, onSelect: startDemoTour, disabled: isDemoPlaying },
    { id: 'reset', label: t.nav.resetCamera, icon: <RotateCcw className="w-4 h-4 text-secondary" />, onSelect: resetToDefaultView },
    ...helpEntries,
    { id: 'home', label: t.nav.home, icon: <Home className="w-4 h-4 text-secondary" />, onSelect: () => navigate('/') },
  ];

  return (
    <Menu
      id="header-menu"
      tour="help"
      label={t.app.moreActions}
      icon={<MenuIcon className="w-5 h-5" />}
      entries={entries}
      className="w-11 h-11 rounded-lg border border-default bg-surface-1/80 hover:bg-surface-2 text-primary flex items-center justify-center"
    />
  );
}
