import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ChevronDown, ChevronUp, Info, Menu, Minus, Pause, Play, Sun } from 'lucide-react';
import { useSolarStore } from '../../store/useSolarStore';
import { usePreferencesStore } from '../../store/usePreferencesStore';
import { useLanguage } from '../../i18n/useLanguage';
import { SegmentedControl } from '../ui/SegmentedControl';
import { SunKey, chooseRoofColours } from '../ui/HeatmapLegend';
import { usePanelYieldView } from '../../three/panelYieldView';
import { trackStaticMode } from './heatmapToggle';
import { DayTimeline, YearTimeline } from './SunTimeline';

/**
 * The sun player along the foot of the 3D view (side layouts). On a portrait phone or tablet (U4) the same
 * body sits in a section of the bottom sheet instead, opened from the sheet's title row.
 */
export function ViewportControls() {
  // A low dock, so it can stay out on a wide screen; on small ones the roof needs the room.
  const [isExpanded, setIsExpanded] = useState(() => window.matchMedia('(min-width: 1024px)').matches);

  return (
    <div
      className={`absolute bottom-2 left-2 right-2 lg:bottom-5 lg:left-5 lg:right-5 pointer-events-none flex flex-col items-start lg:items-center justify-end ${
        isExpanded ? 'top-2 z-30 lg:z-10' : 'z-10'
      }`}
    >
      {isExpanded ? (
        <div id="sun-controls" className="glass-panel bg-surface-1/95 rounded-xl px-3 py-2.5 lg:px-4 shadow-xl w-full lg:max-w-[46rem] min-h-0 max-lg:overflow-y-auto pointer-events-auto">
          <SunControlsBody onMinimize={() => setIsExpanded(false)} />
        </div>
      ) : (
        <SunControlsToggle expanded={false} onToggle={() => setIsExpanded(true)} className="shadow-xl pointer-events-auto" />
      )}
    </div>
  );
}

/** The time button that opens the sun controls (id sun-controls-toggle; one layout renders it at a time). */
export function SunControlsToggle({ expanded, onToggle, className = '' }: { expanded: boolean; onToggle: () => void; className?: string }) {
  const { t } = useLanguage();
  const formattedTime = useSolarStore((s) => s.sunState.formattedTime);
  return (
    <button
      type="button"
      id="sun-controls-toggle"
      onClick={onToggle}
      aria-expanded={expanded}
      aria-controls="sun-controls"
      aria-label={t.viewportControls.noaaSunModel}
      title={t.viewportControls.noaaSunModel}
      className={`shrink-0 h-11 px-3 rounded-xl glass-panel bg-surface-1/95 border border-default flex items-center gap-2 text-xs tabular-nums font-bold text-accent ${className}`}
    >
      <Sun className="w-4 h-4" />
      <span>{formattedTime}</span>
      {expanded ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
    </button>
  );
}

/** One thing the 3D view can show, as a labelled on/off switch. */
function SceneSwitch({ checked, onClick, label, title }: { checked: boolean; onClick: () => void; label: string; title: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onClick}
      title={title}
      className="group w-full h-8 max-lg:min-h-11 flex items-center !justify-between gap-3 text-xs text-primary"
    >
      <span>{label}</span>
      <span
        aria-hidden="true"
        className={`w-8 h-[1.125rem] p-0.5 rounded-full border transition-colors ${checked ? 'bg-accent border-accent' : 'bg-surface-2 border-strong group-hover:bg-bg'}`}
      >
        <span className={`block w-3 h-3 rounded-full transition-transform duration-200 ease-out motion-reduce:transition-none ${checked ? 'translate-x-3.5 bg-surface-1' : 'bg-[rgb(var(--color-text-secondary))]'}`} />
      </span>
    </button>
  );
}

/** A setting with its choices under its name. */
function Setting({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="py-2 space-y-1.5 border-t border-default [&_[role=group]]:w-full [&_[role=group]>button]:flex-1">
      <div className="text-xs text-secondary">{label}</div>
      {children}
    </div>
  );
}

/** Opens above the dock on wide screens, and inside it, under the timelines, on small ones. */
const dockCard = 'max-lg:mt-2 max-lg:border-t border-default lg:absolute lg:right-0 lg:bottom-full lg:mb-5 lg:rounded-xl lg:border lg:bg-surface-1 lg:shadow-xl';

const iconButton =
  'w-8 h-8 max-lg:min-h-11 max-lg:min-w-11 flex items-center justify-center rounded-lg text-secondary hover:text-primary hover:bg-surface-2 transition-colors';

/** Runs the timeline beside it by itself; the same button stops it. */
function PlayButton({ playing, label, onClick, className }: { playing: boolean; label: string; onClick: () => void; className: string }) {
  const { t } = useLanguage();
  const Icon = playing ? Pause : Play;
  const name = playing ? t.viewportControls.pause : label;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={name}
      title={name}
      className={`w-8 h-8 max-lg:min-h-11 max-lg:min-w-11 flex items-center justify-center rounded-full border transition-colors ${
        playing ? 'bg-accent text-bg border-accent' : 'border-strong text-accent hover:bg-surface-2'
      } ${className}`}
    >
      <Icon className={`w-3.5 h-3.5 fill-current ${playing ? '' : 'translate-x-px'}`} aria-hidden="true" />
    </button>
  );
}

/**
 * The sun player: the content of #sun-controls in every layout. The day and the year each have their own
 * play button and timeline, both always in view. The i button explains the roof colours and the menu holds
 * the settings; one of the two is open at a time.
 */
export function SunControlsBody({ onMinimize }: { onMinimize?: () => void }) {
  const { t, language } = useLanguage();
  const vc = t.viewportControls;
  // Sun angles and the sun path are engineering detail: Advanced Studio only.
  const advanced = usePreferencesStore((s) => s.uiMode === 'advanced');
  const hasBuilding = useSolarStore((s) => !!s.selectedBuildingId);
  const dateTime = useSolarStore((s) => s.dateTime);
  const sunState = useSolarStore((s) => s.sunState);
  const hasPanels = useSolarStore((s) => s.placedPanels.length > 0);
  const showHeatmap = useSolarStore((s) => s.showHeatmap);
  const setShowHeatmap = useSolarStore((s) => s.setShowHeatmap);
  const showShadows = useSolarStore((s) => s.showShadows);
  const setShowShadows = useSolarStore((s) => s.setShowShadows);
  const showSunPath = useSolarStore((s) => s.showSunPath);
  const setShowSunPath = useSolarStore((s) => s.setShowSunPath);
  const showCompass = useSolarStore((s) => s.showCompass);
  const setShowCompass = useSolarStore((s) => s.setShowCompass);
  const heatmapMode = useSolarStore((s) => s.heatmapMode);
  const setHeatmapMode = useSolarStore((s) => s.setHeatmapMode);
  // Last static view (Annual or Monthly), so leaving Live returns to it instead of dropping Monthly.
  const lastStaticMode = trackStaticMode(heatmapMode);
  const modeLabel = {
    live: t.locationTime.liveMode,
    annual: t.locationTime.annualMode,
    monthly: t.locationTime.monthlyMode,
  };

  // Playback state (FR-2.4)
  const isPlayingDay = useSolarStore((s) => s.isPlayingDay);
  const isPlayingYear = useSolarStore((s) => s.isPlayingYear);
  const togglePlayDay = useSolarStore((s) => s.togglePlayDay);
  const togglePlayYear = useSolarStore((s) => s.togglePlayYear);
  const playSpeed = useSolarStore((s) => s.playSpeed);
  const setPlaySpeed = useSolarStore((s) => s.setPlaySpeed);

  const panelColours = usePanelYieldView((s) => s.enabled) && hasPanels;

  const [open, setOpen] = useState<'key' | 'menu' | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const keyButton = useRef<HTMLButtonElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  // Like any program's menu, a press elsewhere closes it. The key stays, to be read beside the roof.
  useEffect(() => {
    if (open !== 'menu') return;
    const onDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!menuRef.current?.contains(target) && !menuButton.current?.contains(target)) setOpen(null);
    };
    document.addEventListener('pointerdown', onDown, true);
    return () => document.removeEventListener('pointerdown', onDown, true);
  }, [open]);

  const formattedDate = useMemo(
    () =>
      new Date(dateTime.year, dateTime.month - 1, dateTime.day).toLocaleDateString(language === 'bn' ? 'bn-BD' : 'en-US', {
        month: 'long',
        day: 'numeric',
      }),
    [dateTime.year, dateTime.month, dateTime.day, language],
  );

  return (
    <div
      role="group"
      aria-label={vc.noaaSunModel}
      className="sun-player relative"
      onKeyDown={(e) => {
        if (e.key !== 'Escape' || !open) return;
        (open === 'key' ? keyButton : menuButton).current?.focus();
        setOpen(null);
      }}
    >
      <div className="sun-player-bar">
        <PlayButton playing={isPlayingDay} label={vc.playDay} onClick={togglePlayDay} className="[grid-area:playday]" />
        <div className="[grid-area:time] h-8 flex items-center text-2xl font-semibold text-primary tabular-nums whitespace-nowrap">{sunState.formattedTime}</div>
        <div className="[grid-area:day] min-w-0">
          <DayTimeline />
        </div>

        <PlayButton playing={isPlayingYear} label={vc.playYear} onClick={togglePlayYear} className="[grid-area:playyear]" />
        <div className="[grid-area:date] h-8 flex items-center text-sm font-semibold text-primary tabular-nums whitespace-nowrap" title={`${vc.simulationDate}: ${formattedDate}`}>{formattedDate}</div>
        <div className="[grid-area:year] min-w-0">
          <YearTimeline />
        </div>

        {(hasBuilding || advanced) && (
          <button
            ref={keyButton}
            type="button"
            data-testid="sun-key-button"
            onClick={() => setOpen(open === 'key' ? null : 'key')}
            aria-expanded={open === 'key'}
            aria-controls="sun-key-card"
            aria-label={t.app.legendChip}
            title={t.app.legendChip}
            className={`${iconButton} [grid-area:key] ${open === 'key' ? 'bg-surface-2 !text-primary' : ''}`}
          >
            <Info className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
        <button
          ref={menuButton}
          type="button"
          data-testid="sun-menu-button"
          onClick={() => setOpen(open === 'menu' ? null : 'menu')}
          aria-expanded={open === 'menu'}
          aria-controls="sun-menu-card"
          aria-label={vc.settings}
          title={vc.settings}
          className={`${iconButton} [grid-area:menu] ${open === 'menu' ? 'bg-surface-2 !text-primary' : ''}`}
        >
          <Menu className="w-4 h-4" aria-hidden="true" />
        </button>
        {onMinimize && (
          <button
            type="button"
            data-testid="sun-minimize"
            onClick={onMinimize}
            aria-controls="sun-controls"
            aria-expanded
            aria-label={t.visual.minimize}
            title={t.visual.minimize}
            className={`${iconButton} [grid-area:fold]`}
          >
            <Minus className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {open === 'key' && (
        <div id="sun-key-card" className={`${dockCard} lg:w-80 max-lg:pt-3 lg:p-3 space-y-3`}>
          {hasBuilding && <SunKey />}
          {advanced && (
            <div className="flex items-center justify-between gap-3 text-xs text-secondary tabular-nums">
              <span title={vc.elevationTitle}>{vc.elev}: {sunState.elevationDeg}°</span>
              <span title={vc.azimuthTitle}>{vc.az}: {sunState.azimuthDeg}°</span>
            </div>
          )}
        </div>
      )}

      {open === 'menu' && (
        <div ref={menuRef} id="sun-menu-card" role="group" aria-label={vc.settings} className={`${dockCard} lg:w-60 max-lg:pt-1 lg:px-3 lg:py-1`}>
          <div className="py-1">
            <SceneSwitch checked={showShadows} onClick={() => setShowShadows(!showShadows)} label={t.viewportControls.shadowsLabel} title={showShadows ? vc.hideShadowsTitle : vc.showShadowsTitle} />
            {advanced && (
              <SceneSwitch checked={showSunPath} onClick={() => setShowSunPath(!showSunPath)} label={t.viewportControls.sunPathLabel} title={showSunPath ? vc.hideSunPathTitle : vc.showSunPathTitle} />
            )}
            <SceneSwitch checked={showCompass} onClick={() => setShowCompass(!showCompass)} label={t.viewportControls.compassLabel} title={showCompass ? vc.hideCompassTitle : vc.showCompassTitle} />
          </div>
          <Setting label={vc.heatmapLabel}>
            {/* Once there are panels their colours are a choice too, so one side is always the one on the roof. */}
            <SegmentedControl<string>
              label={t.locationTime.heatmapModeTitle}
              value={panelColours ? 'panels' : showHeatmap ? heatmapMode : ''}
              onChange={(mode) => {
                if (mode === 'panels') {
                  chooseRoofColours('panels');
                  return;
                }
                setHeatmapMode(mode as typeof heatmapMode);
                setShowHeatmap(true);
              }}
              options={[
                ...(hasPanels ? [{ value: 'panels', label: t.panelYield.switchPanels }] : []),
                ...([lastStaticMode, 'live'] as const).map((mode) => ({ value: mode, label: modeLabel[mode] })),
              ]}
            />
          </Setting>
          <Setting label={t.locationTime.speed}>
            <SegmentedControl
              label={t.locationTime.speed}
              value={playSpeed}
              onChange={setPlaySpeed}
              options={[1, 2, 4].map((spd) => ({ value: spd, label: `${spd}x` }))}
            />
          </Setting>
        </div>
      )}
    </div>
  );
}
