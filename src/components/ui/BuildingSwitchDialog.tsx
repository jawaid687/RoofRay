import { useLanguage } from '../../i18n/useLanguage';
import { useBuildingSwitch } from '../../store/useBuildingSwitch';
import { Button } from './primitives/Button';
import { Dialog } from './primitives/Dialog';

export function BuildingSwitchDialog() {
  const { t } = useLanguage();
  const { pending, saveFailed, cancel, confirm } = useBuildingSwitch();
  if (!pending) return null;
  const copy = t.buildingSwitch;

  return (
    <Dialog
      onClose={cancel}
      labelledBy="building-switch-title"
      backdropClassName="fixed inset-0 z-[70] flex items-center justify-center bg-[rgb(15_23_42/0.4)] dark:bg-black/60 p-4"
      className="glass-panel w-full max-w-sm rounded-2xl border border-default bg-surface-1 p-5 text-primary shadow-2xl"
    >
      <h2 id="building-switch-title" className="text-lg font-semibold">{copy.title}</h2>
      <p className="mt-2 text-sm text-secondary">{copy.description}</p>
      {saveFailed && <p role="alert" className="mt-3 text-sm text-accent">{copy.saveFailed}</p>}
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <Button onClick={cancel}>{copy.stayHere}</Button>
        <Button variant="primary" onClick={confirm}>{copy.saveAndSwitch}</Button>
      </div>
    </Dialog>
  );
}
