import { useEffect, useState, useSyncExternalStore } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { useLanguage } from '../../i18n/useLanguage';
import { getProjectPersistence, saveNoticeView, type SaveStatus } from '../../store/projectPersistence';
import { Button, IconButton } from './primitives/Button';

const noop = () => () => {};

/**
 * Non-modal notice shown only while saving is blocked or paused because another tab saved (S1).
 * Dismissing hides the message only; saving stays paused until "Load latest" reads the saved project.
 */
export function SaveStatusNotice() {
  const { t } = useLanguage();
  const session = getProjectPersistence();
  const status: SaveStatus = useSyncExternalStore(
    session ? session.subscribeSaveStatus : noop,
    () => session?.saveStatus() ?? 'ok'
  );
  const [dismissed, setDismissed] = useState<SaveStatus | null>(null);

  // A new status shows the notice again.
  useEffect(() => {
    setDismissed((d) => (d === status ? d : null));
  }, [status]);

  const view = session ? saveNoticeView(status) : null;
  if (!session || !view || dismissed === status) return null;
  const n = t.saveNotice;

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-1rem)] max-w-md pointer-events-auto">
      <div role="status" aria-live="polite" className="glass-panel border border-amber-500/40 rounded-2xl px-4 py-3 shadow-2xl text-sm text-primary">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-4 h-4 mt-3 shrink-0 text-accent" aria-hidden="true" />
          <p className="flex-1 py-2">{view.kind === 'blocked' ? n.blocked : n.otherTab}</p>
          <IconButton
            label={n.dismiss}
            icon={<X className="w-4 h-4" aria-hidden="true" />}
            onClick={() => setDismissed(status)}
            className="shrink-0 min-w-11 min-h-11"
          />
        </div>
        {view.canLoadLatest && (
          <div className="mt-1 pl-7">
            <Button variant="primary" onClick={() => session.restoreNow()} className="min-h-11">
              {n.loadLatest}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
