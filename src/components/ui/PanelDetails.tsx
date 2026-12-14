import type { PanelDetailRow } from './panelDetailRows';

interface PanelDetailsProps {
  rows: readonly PanelDetailRow[];
  /** hover: the 3D hover card's label-value lines. inspect: the touch inspect strip, three columns on phones. */
  variant: 'hover' | 'inspect';
  className?: string;
}

const ROW = {
  hover: 'flex justify-between gap-3',
  inspect: 'flex flex-col justify-between lg:flex-row lg:gap-3',
};
const LABEL = {
  hover: 'text-secondary',
  inspect: 'text-secondary max-lg:leading-tight',
};
const VALUE = {
  hover: 'font-mono',
  inspect: 'font-mono whitespace-nowrap max-lg:text-[15px] max-lg:font-semibold max-[389px]:text-[13px] max-[359px]:text-[11px]',
};

/** The panel figures shared by the hover card and the inspect card (rows from panelDetailRows). */
export function PanelDetails({ rows, variant, className }: PanelDetailsProps) {
  return (
    <dl className={className}>
      {rows.map(({ label, value }) => (
        <div key={label} className={ROW[variant]}>
          <dt className={LABEL[variant]}>{label}</dt>
          <dd className={VALUE[variant]}>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
