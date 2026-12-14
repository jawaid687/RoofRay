import type { PlacedPanel } from '../../types';
import type { TranslationSchema } from '../../i18n/translations';
import { formatShadingLossPct, getPanelShadingLossPct } from '../../three/panelYieldView';
import { formatCurrency } from '../../utils/currency';

export interface PanelDetailRow {
  label: string;
  value: string;
}

export interface PanelDetailSystem {
  systemSavings: number;
  systemKWh: number;
  currency: Parameters<typeof formatCurrency>[1];
}

/**
 * The three figures the panel hover card and the panel inspect card both show: this panel's
 * kWh per year, its shading loss and its share of the system's annual savings. Reads only what is
 * already stored on the panel and in the financial result.
 */
export function panelDetailRows(
  panel: Pick<PlacedPanel, 'annualKWh' | 'unshadedAnnualKWh'>,
  t: TranslationSchema,
  { systemSavings, systemKWh, currency }: PanelDetailSystem,
): PanelDetailRow[] {
  const kWh = panel.annualKWh;
  return [
    { label: t.panelYield.energy, value: kWh !== undefined ? `${Math.round(kWh)} kWh${t.common.perYear}` : '—' },
    { label: t.panelYield.shadingLoss, value: formatShadingLossPct(getPanelShadingLossPct(panel as PlacedPanel)) },
    {
      label: t.panelYield.savingsShare,
      value: kWh !== undefined && systemKWh > 0 ? `${formatCurrency((systemSavings * kWh) / systemKWh, currency)}${t.common.perYear}` : '—',
    },
  ];
}
