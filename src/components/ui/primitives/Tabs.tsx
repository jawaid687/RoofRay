import React, { useRef } from 'react';
import { tabIndexForKey } from './tabKeys';

export interface TabItem<T extends string> {
  id: T;
  label: React.ReactNode;
  icon?: React.ReactNode;
}

interface TabsProps<T extends string> {
  items: ReadonlyArray<TabItem<T>>;
  value: T;
  onChange: (id: T) => void;
  /** Accessible name of the tab list, already translated. */
  label: string;
  /** Prefix for the tab and panel ids; see tabId and tabPanelId. */
  idPrefix: string;
  className?: string;
}

export const tabId = (prefix: string, id: string) => `${prefix}-tab-${id}`;
export const tabPanelId = (prefix: string) => `${prefix}-panel`;

/**
 * An accessible tab list (WAI-ARIA tabs, manual activation): arrow keys, Home and End move focus
 * between tabs; Enter, Space or a click selects. Only the selected tab is in the Tab order.
 * The caller renders one panel with id={tabPanelId(prefix)}, role="tabpanel" and
 * aria-labelledby={tabId(prefix, value)}.
 */
export function Tabs<T extends string>({ items, value, onChange, label, idPrefix, className = '' }: TabsProps<T>) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const current = refs.current.findIndex((el) => el === document.activeElement);
    const next = tabIndexForKey(e.key, current, items.length);
    if (next === null) return;
    e.preventDefault();
    refs.current[next]?.focus();
  };

  return (
    <div role="tablist" aria-label={label} aria-orientation="horizontal" onKeyDown={onKeyDown} className={className}>
      {items.map((item, i) => {
        const selected = item.id === value;
        return (
          <button
            key={item.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={tabId(idPrefix, item.id)}
            aria-selected={selected}
            aria-controls={tabPanelId(idPrefix)}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(item.id)}
            className={`flex-1 py-1.5 px-2 max-lg:min-h-11 rounded-lg text-xs flex items-center justify-center gap-1.5 transition-all whitespace-nowrap focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${
              selected
                ? 'bg-surface-2 text-accent font-semibold border border-strong/80 shadow-sm'
                : 'text-secondary hover:text-primary hover:bg-surface-1/60 border border-transparent font-medium'
            }`}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        );
      })}
    </div>
  );
}
