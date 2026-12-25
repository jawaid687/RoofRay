import { BookOpen, Compass, MousePointer } from 'lucide-react';
import { useLanguage } from '../i18n/useLanguage';
import { useRouter } from '../router/Router';
import { usePreferencesStore } from '../store/usePreferencesStore';
import { useChosen } from '../store/usePlanChoices';
import type { MenuEntry } from '../components/ui/primitives/Menu';
import { useTourStore } from './tourStore';

/** Everything Help offers. The desktop Help button and the phone header menu list the same entries. */
export function useHelpEntries(): MenuEntry[] {
  const { t } = useLanguage();
  const { navigate } = useRouter();
  const advanced = usePreferencesStore((s) => s.uiMode === 'advanced');
  const { ready } = useChosen();
  const start = useTourStore((s) => s.start);
  const icon = 'w-4 h-4 text-secondary';

  return [
    { id: 'tour', label: t.tour.replay, icon: <Compass className={icon} />, onSelect: () => start('main') },
    // Manual Studio's tools exist only once there is a roof to use them on.
    ...(advanced && ready
      ? [{ id: 'tour-manual', label: t.tour.manualReplay, icon: <MousePointer className={icon} />, onSelect: () => start('manual') }]
      : []),
    { id: 'docs', label: t.nav.docs, icon: <BookOpen className={icon} />, onSelect: () => navigate('/docs') },
  ];
}
