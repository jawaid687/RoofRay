import { useEffect, useState } from 'react';
import { Square, Volume2 } from 'lucide-react';
import { useSolarStore } from '../../store/useSolarStore';
import { useLanguage } from '../../i18n/useLanguage';
import { spokenSummary } from '../../utils/shareSummary';

/** Reads the result aloud with the browser's own voice: free, offline-capable, no AI involved. */
export function ListenButton({ className = '' }: { className?: string }) {
  const t = useLanguage((s) => s.t);
  const language = useLanguage((s) => s.language);
  const energy = useSolarStore((s) => s.energyProfile);
  const financial = useSolarStore((s) => s.financialResult);
  const currency = useSolarStore((s) => s.currency);
  const [speaking, setSpeaking] = useState(false);
  const supported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  // Leaving the screen stops the voice.
  useEffect(() => () => { if (supported) window.speechSynthesis.cancel(); }, [supported]);

  if (!supported || energy.panelCount === 0) return null;

  const toggle = () => {
    const synth = window.speechSynthesis;
    if (speaking) { synth.cancel(); setSpeaking(false); return; }
    const lang = language === 'bn' ? 'bn-BD' : 'en-US';
    const utterance = new SpeechSynthesisUtterance(spokenSummary(t, {
      building: '', city: '',
      kw: energy.installedCapacityKW,
      panels: energy.panelCount,
      cost: financial.totalSystemCost,
      monthlySaving: Math.round(financial.annualSavings / 12),
      paybackYears: financial.paybackYears,
      currency,
    }));
    utterance.lang = lang;
    const voice = synth.getVoices().find((v) => v.lang.toLowerCase().startsWith(lang.slice(0, 2)));
    if (voice) utterance.voice = voice;
    utterance.rate = 0.95;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    synth.cancel();
    synth.speak(utterance);
    setSpeaking(true);
  };

  return (
    <button
      type="button"
      data-testid="listen"
      onClick={toggle}
      aria-pressed={speaking}
      className={`min-h-[36px] px-3 rounded-lg text-sm font-medium inline-flex items-center gap-2 border border-default hover:bg-surface-2 ${className}`}
    >
      {speaking ? <Square className="w-4 h-4" aria-hidden="true" /> : <Volume2 className="w-4 h-4 text-accent" aria-hidden="true" />}
      <span>{speaking ? t.listen.stop : t.listen.play}</span>
    </button>
  );
}
