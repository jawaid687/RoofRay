import { useEffect, useState } from 'react';
import { Check, Copy, Link2, Printer, X } from 'lucide-react';
import { useSolarStore } from '../../store/useSolarStore';
import { usePreferencesStore } from '../../store/usePreferencesStore';
import { useLanguage } from '../../i18n/useLanguage';
import { PANEL_TYPES } from '../../data/panelTypes';
import { Dialog } from './primitives/Dialog';
import { ReportSheet } from './report/ReportSheet';
import { QuoteSheet } from './report/QuoteSheet';
import { WhatsAppShare } from './WhatsAppShare';

interface SolarReportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/** The computed results as JSON, for people who work with the figures. */
function reportData() {
  const { buildings, selectedBuildingId, location, energyProfile, financialResult, environmentalResult, selectedPanelTypeId, currency, layoutStatus } = useSolarStore.getState();
  const building = buildings.find((b) => b.id === selectedBuildingId);
  return {
    reportType: 'Rooftop solar estimate',
    date: new Date().toISOString(),
    layoutStatus,
    site: {
      building: building?.name,
      city: location.city,
      country: location.country,
      latitude: location.latitude,
      longitude: location.longitude,
      roofWidthM: building?.width,
      roofLengthM: building?.length,
    },
    panelType: PANEL_TYPES.find((p) => p.id === selectedPanelTypeId)?.name,
    currency,
    energy: energyProfile,
    financial: financialResult,
    emissions: environmentalResult,
  };
}

export function SolarReportModal({ isOpen, onClose }: SolarReportModalProps) {
  const copy = useLanguage((s) => s.t.report);
  const quote = useLanguage((s) => s.t.quote);
  const building = useSolarStore((s) => s.buildings.find((b) => b.id === s.selectedBuildingId));
  const advanced = usePreferencesStore((s) => s.uiMode) === 'advanced';
  const [copied, setCopied] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const buildShareLink = useSolarStore((s) => s.buildShareLink);

  // If the building disappears while the report is open, close it so it cannot reopen by itself.
  useEffect(() => {
    if (isOpen && !building) onClose();
  }, [isOpen, building, onClose]);

  if (!isOpen || !building) return null;

  const copyData = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(reportData(), null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // The browser refused the clipboard: the button keeps its label, so it does not claim success.
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(await buildShareLink(`${window.location.origin}${window.location.pathname}`));
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2000);
    } catch {
      // Clipboard refused: the label stays, so it does not claim the link was copied.
    }
  };

  const button = 'min-h-[36px] px-3 rounded-lg text-sm font-medium inline-flex items-center gap-2 transition-colors';
  return (
    // Dialog: focus moves in on open, Tab stays inside, Escape closes, focus returns to the opener.
    <Dialog
      onClose={onClose}
      labelledBy="report-modal-title"
      backdropClassName="report-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[rgb(15_23_42/0.55)] overflow-y-auto"
      className="report-modal-container relative w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden rounded-2xl bg-surface-1 text-primary shadow-2xl"
    >
      <div className="px-4 sm:px-6 py-3 border-b border-default flex items-center justify-between gap-3 shrink-0 print:hidden">
        <h2 id="report-modal-title" className="text-base font-semibold">{copy.title}</h2>
        <div className="flex items-center gap-2">
          {advanced && (
            <button type="button" onClick={copyData} aria-label={copy.copy} className={`${button} border border-default hover:bg-surface-2`}>
              {copied ? <Check className="w-4 h-4" aria-hidden="true" /> : <Copy className="w-4 h-4" aria-hidden="true" />}
              <span className="hidden sm:inline" aria-live="polite">{copied ? copy.copied : copy.copy}</span>
            </button>
          )}
          <button type="button" onClick={copyLink} aria-label={quote.shareLink} data-testid="share-link" className={`${button} border border-default hover:bg-surface-2`}>
            {linkCopied ? <Check className="w-4 h-4" aria-hidden="true" /> : <Link2 className="w-4 h-4" aria-hidden="true" />}
            <span className="hidden sm:inline" aria-live="polite">{linkCopied ? quote.shareCopied : quote.shareLink}</span>
          </button>
          <WhatsAppShare compact />
          <button type="button" onClick={() => window.print()} aria-label={copy.print} className={`${button} bg-action hover:bg-action-hover text-onaction`}>
            <Printer className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">{copy.print}</span>
          </button>
          <button type="button" onClick={onClose} aria-label={copy.close} title={copy.close} className={`${button} hover:bg-surface-2`}>
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      </div>
      <div className="overflow-auto bg-white">
        <ReportSheet building={building} />
        {advanced && <QuoteSheet building={building} />}
      </div>
    </Dialog>
  );
}
