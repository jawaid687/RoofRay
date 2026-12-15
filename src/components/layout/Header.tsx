import { useSolarStore } from '../../store/useSolarStore';
import { useBuildingSwitch } from '../../store/useBuildingSwitch';
import { useGuidanceStore } from '../../store/useGuidanceStore';
import { useRouter } from '../../router/Router';
import { useLanguage } from '../../i18n/useLanguage';
import { useEffect, useRef, useState } from 'react';
import { Play, RotateCcw, Building2, Home, FileText, HelpCircle, BookOpen, Menu, Languages, SlidersHorizontal } from 'lucide-react';
import { useReportStore } from '../../store/useReportStore';
import { usePreferencesStore } from '../../store/usePreferencesStore';
import { switchUiMode } from '../../store/uiMode';
import { SegmentedControl } from '../ui/SegmentedControl';
import { RoofRayLogo } from '../ui/RoofRayLogo';
import { headerMenuKeyAction } from './workspaceLayout';

export function Header() {
  const selectedBuildingId = useSolarStore((s) => s.selectedBuildingId);
  const buildings = useSolarStore((s) => s.buildings);
  const selectedBuilding = buildings.find((b) => b.id === selectedBuildingId);
  const resetToDefaultView = useSolarStore((s) => s.resetToDefaultView);
  const startDemoTour = useSolarStore((s) => s.startDemoTour);
  const isDemoPlaying = useSolarStore((s) => s.isDemoPlaying);
  const requestBuildingSwitch = useBuildingSwitch((s) => s.request);
  const openHelpModal = useGuidanceStore((s) => s.openHelpModal);

  const { navigate } = useRouter();
  const { language, toggleLanguage, t } = useLanguage();
  const openReport = useReportStore((s) => s.openReport);
  const uiMode = usePreferencesStore((s) => s.uiMode);

  return (
    <>
      <header className="h-header w-full glass-panel border-b border-default bg-bg/95 px-4 max-[399px]:px-2 sm:px-5 flex items-center justify-between z-[45] shrink-0">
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
              <span className="hidden xl:inline text-secondary text-xs whitespace-nowrap">{t.nav.activeBuilding}</span>
              <select
                value={selectedBuilding?.id || ''}
                onChange={(e) => requestBuildingSwitch(e.target.value)}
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

        {/* Phones (below 640px): every action is in one menu, so the header stays one compact row */}
        <div className="sm:hidden">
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
            <span className="hidden md:inline lg:hidden xl:inline whitespace-nowrap">{t.nav.runDemo}</span>
          </button>
        </div>
      </header>
    </>
  );
}

interface MenuEntry {
  id: string;
  label: string;
  icon: React.ReactNode;
  onSelect: () => void;
  disabled?: boolean;
}

/**
 * U4 phone header menu (WAI-ARIA menu button): opens below the button, focus moves to the first item,
 * arrow keys, Home and End move, Escape or a tap outside closes and focus returns to the button.
 */
function HeaderMenu() {
  const { language, toggleLanguage, t } = useLanguage();
  const { navigate } = useRouter();
  const openReport = useReportStore((s) => s.openReport);
  const openHelpModal = useGuidanceStore((s) => s.openHelpModal);
  const resetToDefaultView = useSolarStore((s) => s.resetToDefaultView);
  const startDemoTour = useSolarStore((s) => s.startDemoTour);
  const isDemoPlaying = useSolarStore((s) => s.isDemoPlaying);
  const uiMode = usePreferencesStore((s) => s.uiMode);
  const [isOpen, setIsOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const entries: MenuEntry[] = [
    { id: 'view', label: uiMode === 'simple' ? t.app.switchToAdvanced : t.app.switchToSimple, icon: <SlidersHorizontal className="w-4 h-4 text-secondary" />, onSelect: () => switchUiMode(uiMode === 'simple' ? 'advanced' : 'simple') },
    { id: 'language', label: language === 'en' ? 'বাংলা' : 'English', icon: <Languages className="w-4 h-4 text-secondary" />, onSelect: toggleLanguage },
    { id: 'report', label: t.nav.exportReport, icon: <FileText className="w-4 h-4 text-info" />, onSelect: openReport },
    { id: 'help', label: t.nav.guideHelp, icon: <HelpCircle className="w-4 h-4 text-accent" />, onSelect: openHelpModal },
    { id: 'demo', label: t.nav.runDemo, icon: <Play className="w-4 h-4 text-accent fill-current" />, onSelect: startDemoTour, disabled: isDemoPlaying },
    { id: 'reset', label: t.nav.resetCamera, icon: <RotateCcw className="w-4 h-4 text-secondary" />, onSelect: resetToDefaultView },
    { id: 'docs', label: t.nav.docs, icon: <BookOpen className="w-4 h-4 text-secondary" />, onSelect: () => navigate('/docs') },
    { id: 'home', label: t.nav.home, icon: <Home className="w-4 h-4 text-secondary" />, onSelect: () => navigate('/') },
  ];

  const close = () => {
    setIsOpen(false);
    buttonRef.current?.focus();
  };

  useEffect(() => {
    if (!isOpen) return;
    itemRefs.current[0]?.focus();
    const onDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!menuRef.current?.contains(target) && !buttonRef.current?.contains(target)) setIsOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [isOpen]);

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        type="button"
        id="header-menu-button"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls="header-menu"
        aria-label={t.app.moreActions}
        title={t.app.moreActions}
        onClick={() => setIsOpen(!isOpen)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' && !isOpen) {
            e.preventDefault();
            setIsOpen(true);
          }
        }}
        className="w-11 h-11 rounded-lg border border-default bg-surface-1/80 hover:bg-surface-2 text-primary flex items-center justify-center"
      >
        <Menu className="w-5 h-5" />
      </button>
      {isOpen && (
        <div
          ref={menuRef}
          id="header-menu"
          role="menu"
          aria-labelledby="header-menu-button"
          onKeyDown={(e) => {
            const items = itemRefs.current.filter((el): el is HTMLButtonElement => !!el);
            const action = headerMenuKeyAction(e.key, items.indexOf(document.activeElement as HTMLButtonElement), items.length);
            if (action.type === 'none') {
              if (e.key === 'Tab') setIsOpen(false);
              return;
            }
            e.preventDefault();
            e.stopPropagation();
            if (action.type === 'close') close();
            else items[action.index]?.focus();
          }}
          className="absolute right-0 top-full mt-2 z-50 min-w-[14rem] max-w-[calc(100vw-1rem)] flex flex-col gap-2 p-2 rounded-xl border border-default bg-surface-1 shadow-2xl"
        >
          {entries.map((entry, i) => (
            <button
              key={entry.id}
              ref={(el) => {
                itemRefs.current[i] = el;
              }}
              type="button"
              role="menuitem"
              tabIndex={-1}
              aria-disabled={entry.disabled || undefined}
              title={entry.label}
              onClick={() => {
                if (entry.disabled) return;
                // Focus returns to the menu button first, so a dialog opened here hands focus back to it
                close();
                entry.onSelect();
              }}
              className={`w-full min-h-11 px-3 rounded-lg flex items-center justify-start gap-3 text-sm text-left text-primary hover:bg-surface-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${
                entry.disabled ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            >
              {entry.icon}
              <span>{entry.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
