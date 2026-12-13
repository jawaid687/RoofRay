import { readOnboardingStatus, useGuidanceStore } from '../../store/useGuidanceStore';
import { useSolarStore } from '../../store/useSolarStore';
import { useLanguage } from '../../i18n/useLanguage';
import {
  X,
  Compass,
  Building2,
  MousePointer,
  BarChart3,
  Sparkles,
  HelpCircle,
  Play,
  RotateCcw,
  CheckCircle2,
  Flag,
  Maximize2,
} from 'lucide-react';
import { TutorialSectionKey } from '../../config/tutorialContent';

interface GuideItem {
  id: 'start' | 'camera' | TutorialSectionKey;
  icon: React.ReactNode;
  titleKey: string;
  descKey: string;
}

export function GuideHelpModal() {
  const isHelpModalOpen = useGuidanceStore((s) => s.isHelpModalOpen);
  const closeHelpModal = useGuidanceStore((s) => s.closeHelpModal);
  const openStartCard = useGuidanceStore((s) => s.openStartCard);
  const fitFullModel = useSolarStore((s) => s.fitFullModel);
  const startSectionTutorial = useGuidanceStore((s) => s.startSectionTutorial);
  const isSectionCompleted = useGuidanceStore((s) => s.isSectionCompleted);

  const { t } = useLanguage();

  if (!isHelpModalOpen) return null;

  const guideItems: GuideItem[] = [
    {
      id: 'start',
      icon: <Flag className="w-4 h-4 text-accent" />,
      titleKey: t.guideHelp.gettingStarted,
      descKey: t.guideHelp.gettingStartedDesc,
    },
    {
      id: 'camera',
      icon: <Compass className="w-4 h-4 text-accent" />,
      titleKey: t.guideHelp?.cameraGuide || 'Camera & 3D Navigation Guide',
      descKey: t.guideHelp?.cameraDesc || 'Explore orbit rotation, panning, zoom, and full neighborhood framing.',
    },
    {
      id: 'planner',
      icon: <Building2 className="w-4 h-4 text-accent" />,
      titleKey: t.guideHelp?.plannerGuide || 'Planner Guide',
      descKey: t.guideHelp?.plannerDesc || 'Learn building selection, ephemeris sun paths, and 3D raycasting.',
    },
    {
      id: 'manual',
      icon: <MousePointer className="w-4 h-4 text-accent" />,
      titleKey: t.guideHelp?.manualGuide || 'Manual Studio Guide',
      descKey: t.guideHelp?.manualDesc || 'Master panel placement, rotation, setbacks, and heuristic layout.',
    },
    {
      id: 'analytics',
      icon: <BarChart3 className="w-4 h-4 text-info" />,
      titleKey: t.guideHelp?.economicsGuide || 'Economics Guide',
      descKey: t.guideHelp?.economicsDesc || 'Understand CapEx, payback, tariffs, net metering, and 20-year ROI.',
    },
    {
      id: 'advisor',
      icon: <Sparkles className="w-4 h-4 text-accent" />,
      titleKey: t.guideHelp?.advisorGuide || 'AI Advisor Guide',
      descKey: t.guideHelp?.advisorDesc || 'Consult the conversational AI engineer grounded in regional regulations.',
    },
    {
      id: 'rationale',
      icon: <HelpCircle className="w-4 h-4 text-success" />,
      titleKey: t.guideHelp?.whyPlanGuide || 'Why Plan Guide',
      descKey: t.guideHelp?.whyPlanDesc || 'Review engineering rationale, obstacle setbacks, and shade avoidance.',
    },
  ];

  const handleLaunch = (item: GuideItem) => {
    closeHelpModal();
    if (item.id === 'start') {
      openStartCard();
      // Move keyboard focus to the card, which opens away from the dialog that was just closed.
      requestAnimationFrame(() => document.getElementById('start-card')?.focus());
    } else if (item.id === 'camera') {
      fitFullModel();
    } else {
      startSectionTutorial(item.id);
    }
  };

  return (
    <div id="guide-help-modal" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-bg/80 animate-fade-in">
      <div
        className="w-full max-w-xl glass-panel bg-surface-1 border border-strong/80 rounded-2xl shadow-2xl flex flex-col max-h-[85vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-default flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-accent">
              <HelpCircle className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white tracking-tight">
                {t.guideHelp?.title || 'Guide & Help'}
              </h3>
              <p className="text-xs text-secondary">
                {t.guideHelp?.subtitle || 'Interactive step-by-step guidance for RoofRay modules'}
              </p>
            </div>
          </div>

          <button
            id="guide-help-close-btn"
            onClick={closeHelpModal}
            className="p-1.5 rounded-lg text-secondary hover:text-white hover:bg-slate-800 transition-colors"
            title={t.guideHelp.close}
            aria-label={t.guideHelp.close}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Guides List */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-2.5">
          {guideItems.map((item) => {
            const completed =
              item.id === 'start'
                ? readOnboardingStatus() === 'completed'
                : item.id !== 'camera' && isSectionCompleted(item.id);

            return (
              <div
                key={item.id}
                id={`guide-card-${item.id}`}
                data-guide-id={item.id}
                className="p-3.5 rounded-xl border border-default bg-bg hover:bg-surface-1/90 hover:border-strong transition-all flex items-center justify-between gap-3 group"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="p-2 rounded-lg bg-surface-1 border border-default shrink-0 mt-0.5">
                    {item.icon}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h4 className="text-xs font-bold text-primary group-hover:text-white transition-colors truncate">
                        {item.titleKey}
                      </h4>
                      {completed && (
                        <span className="inline-flex items-center gap-1 text-xs font-mono px-2 py-0.5 rounded-full bg-emerald-500/10 text-success border border-emerald-500/20">
                          <CheckCircle2 className="w-2.5 h-2.5" />
                          <span>{t.guideHelp?.completed || 'Completed'}</span>
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-secondary leading-relaxed mt-0.5 line-clamp-2">
                      {item.descKey}
                    </p>
                  </div>
                </div>

                <button
                  id={`guide-launch-${item.id}`}
                  data-guide-launch={item.id}
                  onClick={() => handleLaunch(item)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 flex items-center gap-1.5 transition-all active:scale-95 ${
                    completed
                      ? 'bg-surface-2 hover:bg-slate-700 text-primary border border-strong'
                      : 'bg-accent hover:bg-amber-300 text-slate-950 font-bold'
                  }`}
                >
                  {completed ? (
                    <>
                      <RotateCcw className="w-3 h-3 text-accent" />
                      <span>{t.guideHelp.restart}</span>
                    </>
                  ) : (
                    <>
                      {item.id === 'camera' ? <Maximize2 className="w-3 h-3" /> : <Play className="w-3 h-3 fill-current" />}
                      <span>
                        {item.id === 'camera' ? t.guideHelp.fitModel : item.id === 'start' ? t.guideHelp.open : t.guideHelp.start}
                      </span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-default bg-bg flex items-center justify-between text-xs text-muted">
          <span>{t.guideHelp.footnote}</span>
          <button
            id="guide-help-footer-close-btn"
            onClick={closeHelpModal}
            className="px-3 py-1 rounded-lg bg-surface-2 hover:bg-slate-700 text-secondary hover:text-white transition-colors"
          >
            {t.guideHelp?.close || 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
}
