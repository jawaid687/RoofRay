import { useEffect, useRef, useState, type ReactNode } from 'react';
import { headerMenuKeyAction } from '../../layout/workspaceLayout';

export interface MenuEntry {
  id: string;
  label: string;
  /** A short quiet note at the end of the row. */
  detail?: string;
  icon: ReactNode;
  onSelect: () => void;
  disabled?: boolean;
}

/**
 * A menu button (WAI-ARIA): the menu opens below, focus moves to the first item, arrow keys, Home and
 * End move, Escape or a tap outside closes and focus returns to the button.
 */
export function Menu({ id, label, icon, entries, className, tour }: { id: string; label: string; icon: ReactNode; entries: MenuEntry[]; className: string; tour?: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const close = () => {
    setIsOpen(false);
    buttonRef.current?.focus();
  };

  useEffect(() => {
    if (!isOpen) return;
    itemRefs.current[0]?.focus();
    // Inside a scrolling panel the list can open below the visible part.
    menuRef.current?.scrollIntoView({ block: 'nearest' });
    const onDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!menuRef.current?.contains(target) && !buttonRef.current?.contains(target)) setIsOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [isOpen]);

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        type="button"
        id={`${id}-button`}
        data-tour={tour}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={id}
        aria-label={label}
        title={label}
        onClick={() => setIsOpen(!isOpen)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' && !isOpen) {
            e.preventDefault();
            setIsOpen(true);
          }
        }}
        className={className}
      >
        {icon}
      </button>
      {isOpen && (
        <div
          ref={menuRef}
          id={id}
          role="menu"
          aria-labelledby={`${id}-button`}
          onKeyDown={(e) => {
            const items = itemRefs.current.filter((el): el is HTMLButtonElement => !!el);
            const action = headerMenuKeyAction(e.key, items.indexOf(document.activeElement as HTMLButtonElement), items.length);
            if (action.type === 'none') {
              if (e.key === 'Tab') setIsOpen(false);
              return;
            }
            e.preventDefault();
            e.stopPropagation();
            if (action.type === 'close') close();
            else items[action.index]?.focus();
          }}
          className="absolute right-0 top-full mt-2 z-50 w-max min-w-[14rem] max-w-[calc(100vw-1rem)] flex flex-col gap-2 p-2 rounded-xl border border-default bg-surface-1 shadow-2xl"
        >
          {entries.map((entry, i) => (
            <button
              key={entry.id}
              ref={(el) => {
                itemRefs.current[i] = el;
              }}
              type="button"
              role="menuitem"
              data-menu-item={entry.id}
              tabIndex={-1}
              aria-disabled={entry.disabled || undefined}
              title={entry.label}
              onClick={() => {
                if (entry.disabled) return;
                // Focus returns to the menu button first, so a dialog opened here hands focus back to it
                close();
                entry.onSelect();
              }}
              className={`w-full min-h-11 px-3 rounded-lg flex items-center justify-start gap-3 text-sm text-left text-primary hover:bg-surface-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${
                entry.disabled ? 'opacity-50 cursor-not-allowed' : ''
              }`}
            >
              {entry.icon}
              <span>{entry.label}</span>
              {entry.detail && <span className="ml-auto text-xs text-secondary tabular-nums text-right">{entry.detail}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
