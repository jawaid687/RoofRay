import { SIMULATION_ASSUMPTIONS } from '../config/assumptions';
import type { BackupResult, BackupSettings } from '../types';

/**
 * How long a battery runs the essentials in a power cut, and how many times an average day of the
 * roof's solar could refill it. Null when any input is missing.
 */
export function calculateBackup(annualGenerationKWh: number, settings: BackupSettings): BackupResult | null {
  if (!(annualGenerationKWh > 0) || !(settings.batteryKWh > 0) || !(settings.essentialLoadW > 0)) return null;
  const A = SIMULATION_ASSUMPTIONS;
  const usableKWh = Math.round(settings.batteryKWh * A.backupUsableShare * 100) / 100;
  const hours = Math.round(((usableKWh * A.backupInverterEfficiency) / (settings.essentialLoadW / 1000)) * 100) / 100;
  const dailySolarKWh = Math.round((annualGenerationKWh / 365) * 10) / 10;
  return {
    ...settings,
    usableKWh,
    hours,
    dailySolarKWh,
    refillsPerDay: Math.round((dailySolarKWh / usableKWh) * 10) / 10,
  };
}
