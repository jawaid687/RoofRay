import { useEffect, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { useSolarStore } from '../../store/useSolarStore';
import { useLanguage } from '../../i18n/useLanguage';
import { cityDisplayName, localizeBuildingName } from '../../i18n/localize';
import { whatsappShareUrl, whatsappSummary } from '../../utils/shareSummary';

/**
 * Opens WhatsApp with a few lines about the plan and the plan link. A link, not a script-opened
 * window, so browsers do not block it; the address is rebuilt whenever the figures change.
 */
export function WhatsAppShare({ className = '', compact = false }: { className?: string; compact?: boolean }) {
  const t = useLanguage((s) => s.t);
  const building = useSolarStore((s) => s.buildings.find((b) => b.id === s.selectedBuildingId));
  const city = useSolarStore((s) => s.location.city);
  const energy = useSolarStore((s) => s.energyProfile);
  const financial = useSolarStore((s) => s.financialResult);
  const currency = useSolarStore((s) => s.currency);
  const placedPanels = useSolarStore((s) => s.placedPanels);
  const buildShareLink = useSolarStore((s) => s.buildShareLink);
  const [href, setHref] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    if (!building || energy.panelCount === 0) { setHref(null); return; }
    buildShareLink(`${window.location.origin}${window.location.pathname}`).then((link) => {
      if (!live) return;
      const text = whatsappSummary(t, {
        building: localizeBuildingName(building, t),
        city: cityDisplayName(city, t),
        kw: energy.installedCapacityKW,
        panels: energy.panelCount,
        cost: financial.totalSystemCost,
        monthlySaving: Math.round(financial.annualSavings / 12),
        paybackYears: financial.paybackYears,
        currency,
      }, link);
      setHref(whatsappShareUrl(text));
    }).catch(() => live && setHref(null));
    return () => { live = false; };
  }, [t, building, city, energy, financial, currency, placedPanels, buildShareLink]);

  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      data-testid="whatsapp-share"
      aria-label={t.quote.whatsapp}
      className={`min-h-[36px] px-3 rounded-lg text-sm font-medium inline-flex items-center gap-2 border border-default hover:bg-surface-2 ${className}`}
    >
      <MessageCircle className="w-4 h-4 text-[#25D366]" aria-hidden="true" />
      <span className={compact ? 'hidden sm:inline' : undefined}>{t.quote.whatsapp}</span>
    </a>
  );
}
