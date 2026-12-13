import React, { useId } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';

interface DisclosureProps {
  title: string;
  icon?: React.ReactNode;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
  /** Keep the content in the page while closed, so what was typed into it survives. */
  keepMounted?: boolean;
}

/** Collapsible section card: a full-width header button that shows or hides its content. */
export function Disclosure({ title, icon, open, onToggle, children, keepMounted }: DisclosureProps) {
  const contentId = useId();
  const Chevron = open ? ChevronDown : ChevronRight;

  return (
    <div className="rounded-xl border border-default bg-surface-1 overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={open || keepMounted ? contentId : undefined}
        className="w-full p-3 flex items-center justify-between gap-2 text-left text-xs font-semibold text-primary hover:bg-surface-2 transition-colors"
      >
        <span className="flex items-center gap-2 min-w-0">
          {icon}
          <span>{title}</span>
        </span>
        <Chevron className="w-3.5 h-3.5 shrink-0 text-secondary" aria-hidden="true" />
      </button>
      {(open || keepMounted) && (
        <div id={contentId} hidden={!open} className="p-3 pt-0 border-t border-default">
          {children}
        </div>
      )}
    </div>
  );
}
