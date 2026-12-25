import { Moon, Sun } from 'lucide-react';
import { useLanguage } from '../../i18n/useLanguage';
import { usePreferencesStore } from '../../store/usePreferencesStore';

/** White / dark switch. The icon shows the theme a press switches to. */
export function ThemeToggle({ className = '' }: { className?: string }) {
  const { language } = useLanguage();
  const theme = usePreferencesStore((s) => s.theme);
  const toggleTheme = usePreferencesStore((s) => s.toggleTheme);
  const label =
    theme === 'light'
      ? language === 'bn' ? 'ডার্ক থিম চালু করুন' : 'Switch to dark theme'
      : language === 'bn' ? 'সাদা থিম চালু করুন' : 'Switch to white theme';
  const Icon = theme === 'light' ? Moon : Sun;
  return (
    <button
      type="button"
      data-testid="theme-toggle"
      onClick={toggleTheme}
      title={label}
      aria-label={label}
      className={`p-2 rounded-lg border border-default bg-surface-1 hover:bg-surface-2 text-secondary ${className}`}
    >
      <Icon className="w-4 h-4" />
    </button>
  );
}
