import React, { useLayoutEffect, useRef, useState } from 'react';
import { tabIndexForKey } from './tabKeys';

export interface TabItem<T extends string> {
  id: T;
  label: React.ReactNode;
  icon?: React.ReactNode;
  /** data-tour value, when the product tour points at this tab. */
  tour?: string;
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

  const [thumb, setThumb] = useState<{ left: number; width: number } | null>(null);

  // The highlight follows the selected tab; re-measured when labels (language) or the row width change.
  useLayoutEffect(() => {
    const el = refs.current[items.findIndex((item) => item.id === value)];
    const row = el?.parentElement;
    if (!el || !row) return;
    const measure = () => setThumb({ left: el.offsetLeft, width: el.offsetWidth });
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(row);
    refs.current.forEach((button) => button && observer.observe(button));
    return () => observer.disconnect();
  }, [items, value]);

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const current = refs.current.findIndex((el) => el === document.activeElement);
    const next = tabIndexForKey(e.key, current, items.length);
    if (next === null) return;
    e.preventDefault();
    refs.current[next]?.focus();
  };

  return (
    <div role="tablist" aria-label={label} aria-orientation="horizontal" onKeyDown={onKeyDown} className={`relative ${className}`}>
      {thumb && (
        <span
          aria-hidden="true"
          className="absolute left-0 bottom-0 h-0.5 rounded-full bg-accent transition-[transform,width] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
          style={{ width: thumb.width, transform: `translateX(${thumb.left}px)` }}
        />
      )}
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
            data-tour={item.tour}
            id={tabId(idPrefix, item.id)}
            aria-selected={selected}
            aria-controls={tabPanelId(idPrefix)}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(item.id)}
            className={`flex-1 py-3 px-2 max-lg:min-h-11 text-xs flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent ${
              selected ? 'text-accent font-semibold' : 'text-secondary hover:text-primary font-medium'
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
