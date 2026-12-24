/** Geometry for the small charts, and the order the workspace tabs are walked in. */
import type { WorkspaceTab } from '../store/uiMode';

/** Arcs of a ring whose circumference is 100 units. */
export function donutArcs(values: number[]): { start: number; length: number }[] {
  const total = values.reduce((sum, v) => sum + Math.max(0, v), 0);
  let start = 0;
  return values.map((v) => {
    const length = total > 0 ? (Math.max(0, v) / total) * 100 : 0;
    const arc = { start, length };
    start += length;
    return arc;
  });
}

/** Columns above and below a shared zero line, in percent of the chart height. */
export function signedScale(values: number[]) {
  const max = Math.max(0, ...values);
  const min = Math.min(0, ...values);
  const span = max - min || 1;
  const zero = (-min / span) * 100;
  return {
    zero,
    bar: (value: number) => {
      const height = (Math.abs(value) / span) * 100;
      return { height, bottom: value < 0 ? zero - height : zero };
    },
  };
}

export const TAB_FLOW: WorkspaceTab[] = ['planner', 'analytics', 'advisor', 'rationale'];

export const nextTab = (tab: WorkspaceTab): WorkspaceTab | null => {
  const i = TAB_FLOW.indexOf(tab);
  return i < 0 ? null : TAB_FLOW[i + 1] ?? null;
};

export const previousTab = (tab: WorkspaceTab): WorkspaceTab | null => TAB_FLOW[TAB_FLOW.indexOf(tab) - 1] ?? null;
