import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { donutArcs, signedScale } from '../../utils/visualData';
import { useTip } from './useTip';

const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent';

/** A status marker: short words on screen, the full notice on hover or tap. */
export function Badge({ icon: Icon, label, tip, tone = 'text-secondary', 'data-testid': testId }: { icon: LucideIcon; label: string; tip: string; tone?: string; 'data-testid'?: string }) {
  const { bind, node } = useTip();
  return (
    <>
      <button type="button" {...bind(tip)} data-testid={testId} aria-label={`${label}. ${tip}`} className={`ui-touch-target min-h-9 rounded-lg bg-surface-2 px-2.5 inline-flex items-center gap-1.5 text-xs font-medium text-left ${tone} ${FOCUS}`}>
        <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
        {label}
      </button>
      {node}
    </>
  );
}

/** One headline figure with its name. */
export function Stat({ icon: Icon, title, value, note, tone = 'text-primary', testId }: { icon: LucideIcon; title: string; value: string; note?: string; tone?: string; testId?: string }) {
  return (
    <div data-card="figure" className="min-w-0 rounded-xl border border-default bg-surface-1 p-2.5 flex flex-col gap-1">
      <span className="text-xs font-semibold text-secondary leading-snug break-words">{title}</span>
      <div className="mt-auto flex items-center gap-2 min-w-0">
        <Icon className={`w-5 h-5 shrink-0 ${tone}`} aria-hidden="true" />
        <span data-testid={testId} className={`min-w-0 text-lg font-bold tabular-nums break-words ${tone}`}>{value}</span>
      </div>
      {note && <span className="text-xs text-muted leading-snug break-words">{note}</span>}
    </div>
  );
}

export function ChartCard({ icon: Icon, title, note, tour, aside, children }: { icon: LucideIcon; title: string; note?: string; tour?: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section data-card="chart" data-tour={tour} aria-label={title} className="min-w-0 rounded-xl border border-default bg-surface-1 p-3 space-y-2">
      <div>
        <h3 className="min-w-0 flex items-start gap-1.5 text-xs font-semibold text-primary leading-snug">
          <Icon className="w-4 h-4 shrink-0 text-accent" aria-hidden="true" />
          <span className="break-words">{title}</span>
        </h3>
        {note && <p className="text-xs text-muted leading-snug">{note}</p>}
      </div>
      {aside && <div className="text-right">{aside}</div>}
      {children}
    </section>
  );
}

/** What each colour in a chart stands for. */
export function Legend({ items }: { items: { color: string; label: string }[] }) {
  return (
    <ul className="flex flex-wrap justify-center gap-x-3 gap-y-1 text-xs text-secondary">
      {items.map((item) => (
        <li key={item.label} className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: item.color }} aria-hidden="true" />
          {item.label}
        </li>
      ))}
    </ul>
  );
}

export interface Slice {
  value: number;
  color: string;
  tip: string;
}

export function Donut({ slices, center, testId }: { slices: Slice[]; center: ReactNode; testId?: string }) {
  const { bind, node } = useTip();
  const arcs = donutArcs(slices.map((s) => s.value));
  return (
    <div className="relative w-32 h-32 mx-auto">
      <svg viewBox="0 0 42 42" className="w-full h-full" role="group">
        <circle cx="21" cy="21" r="15.915" fill="none" style={{ stroke: 'var(--chart-track)' }} strokeWidth="7" />
        {slices.map((s, i) => (
          <circle
            key={i}
            {...bind(s.tip)}
            aria-label={s.tip}
            cx="21"
            cy="21"
            r="15.915"
            fill="none"
            style={{ stroke: s.color }}
            strokeWidth="7"
            strokeDasharray={`${arcs[i].length} ${100 - arcs[i].length}`}
            strokeDashoffset={25 - arcs[i].start}
            className="cursor-pointer hover:opacity-80 focus:opacity-80 outline-none"
          />
        ))}
      </svg>
      <span data-testid={testId} className="absolute inset-0 flex items-center justify-center pointer-events-none text-sm font-bold text-primary tabular-nums">
        {center}
      </span>
      {node}
    </div>
  );
}

export interface Column {
  value: number;
  tip: string;
  color?: string;
  /** Set on columns that can be picked. */
  onSelect?: () => void;
  selected?: boolean;
}

/** Columns with a zero line; negative values hang below it. */
export function Columns({ columns, ticks, height = 'h-28' }: { columns: Column[]; ticks?: [string, string]; height?: string }) {
  const { bind, node } = useTip();
  const scale = signedScale(columns.map((c) => c.value));
  return (
    <div>
      <div className={`relative flex gap-px ${height}`}>
        {columns.map((c, i) => {
          const bar = scale.bar(c.value);
          return (
            <button key={i} type="button" {...bind(c.tip)} aria-label={c.tip} data-testid="chart-column" onClick={c.onSelect} aria-pressed={c.onSelect ? !!c.selected : undefined} className={`relative flex-1 min-w-0 h-full rounded hover:bg-surface-2 aria-pressed:bg-surface-2 aria-pressed:ring-1 aria-pressed:ring-info ${FOCUS}`}>
              <span
                className="absolute inset-x-[10%] rounded-sm"
                style={{ height: `${bar.height}%`, bottom: `${bar.bottom}%`, background: c.color ?? (c.value < 0 ? 'var(--chart-bad)' : 'var(--chart-good)') }}
              />
            </button>
          );
        })}
        <span className="absolute inset-x-0 h-px bg-slate-500 pointer-events-none" style={{ bottom: `${scale.zero}%` }} aria-hidden="true" />
      </div>
      {ticks && (
        <div className="flex justify-between text-xs text-muted pt-1" aria-hidden="true">
          <span>{ticks[0]}</span>
          <span>{ticks[1]}</span>
        </div>
      )}
      {node}
    </div>
  );
}

/** One horizontal bar split into parts. */
export function SplitBar({ slices }: { slices: Slice[] }) {
  const { bind, node } = useTip();
  return (
    <div className="flex h-7 gap-0.5 rounded-lg overflow-hidden">
      {slices.filter((s) => s.value > 0).map((s, i) => (
        <button key={i} type="button" {...bind(s.tip)} aria-label={s.tip} className={`min-w-[6px] hover:opacity-80 ${FOCUS}`} style={{ flexGrow: s.value, flexBasis: 0, background: s.color }} />
      ))}
      {node}
    </div>
  );
}

/** A count drawn as icons: `filled` lit out of `total`. */
export function Pictogram({ icon: Icon, filled, total, tip, tone }: { icon: LucideIcon; filled: number; total: number; tip: string; tone: string }) {
  const { bind, node } = useTip();
  const shown = Math.max(0, Math.min(60, total));
  const lit = total > 0 ? Math.round((filled / total) * shown) : 0;
  return (
    <>
      <button type="button" {...bind(tip)} aria-label={tip} className={`w-full flex flex-wrap justify-center gap-1 ${FOCUS}`}>
        {Array.from({ length: shown }, (_, i) => (
          <Icon key={i} className={`w-4 h-4 ${i < lit ? tone : ''}`} style={i < lit ? undefined : { color: 'var(--chart-grey)' }} strokeDasharray={i < lit ? undefined : '3 3'} aria-hidden="true" />
        ))}
      </button>
      {node}
    </>
  );
}
