import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useLanguage } from '../i18n/useLanguage';
import { Button, IconButton } from '../components/ui/primitives/Button';
import { useSolarStore } from '../store/useSolarStore';
import { useTourStore } from './tourStore';

/**
 * The first-visit offer. Not a dialog: nothing is covered and nothing has to be answered. It floats
 * in the 3D view, or sits at the top of the sheet on phones so it never covers the roof.
 */
export function TourInvite({ viewport = null, placement = 'canvas' }: { viewport?: HTMLElement | null; placement?: 'canvas' | 'sheet' }) {
  const invite = useTourStore((s) => s.invite);
  const demoShowing = useSolarStore((s) => s.isDemoPlaying || s.demoStep !== 0);
  const { t } = useLanguage();
  // Offered only once the workspace has drawn and the browser is idle.
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const idle = window.requestIdleCallback ?? ((run: () => void) => window.setTimeout(run, 1));
    const cancel = window.cancelIdleCallback ?? window.clearTimeout;
    const id = idle(() => setReady(true), { timeout: 1500 });
    return () => cancel(id);
  }, []);

  if (!invite || !ready || demoShowing) return null;
  const { dismissInvite, start } = useTourStore.getState();

  const card = (
    <section
      id="tour-invite"
      aria-labelledby="tour-invite-title"
      onKeyDown={(e) => {
        if (e.key === 'Escape') dismissInvite();
      }}
      className={`animate-fade-in rounded-xl border border-default bg-surface-1 p-3 ${
        placement === 'sheet' ? 'shrink-0 mb-2' : 'absolute top-3 right-3 z-20 w-[18rem] max-w-[calc(100%-1.5rem)] shadow-lg'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 id="tour-invite-title" className="text-sm font-semibold text-primary">
            {t.tour.inviteTitle}
          </h2>
          <p className="mt-0.5 text-xs text-muted">{t.tour.inviteBody}</p>
        </div>
        <IconButton label={t.tour.close} icon={<X className="w-4 h-4" aria-hidden="true" />} onClick={dismissInvite} className="-mr-1 -mt-1 shrink-0" />
      </div>
      <div className="mt-2 flex justify-end gap-2">
        <Button id="tour-invite-skip" variant="ghost" onClick={dismissInvite}>
          {t.tour.inviteSkip}
        </Button>
        <Button id="tour-invite-start" variant="primary" onClick={() => start('main')}>
          {t.tour.inviteStart}
        </Button>
      </div>
    </section>
  );

  if (placement === 'sheet') return card;
  return viewport ? createPortal(card, viewport) : null;
}
