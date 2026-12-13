import React from 'react';

export interface SegmentedOption<T extends string | number> {
  value: T;
  label: React.ReactNode;
  title?: string;
}

interface SegmentedControlProps<T extends string | number> {
  options: ReadonlyArray<SegmentedOption<T>>;
  value: T;
  onChange: (value: T) => void;
  /** Accessible name of the group, already translated. */
  label: string;
}

/** A small set of mutually exclusive choices. The selected one is filled with the accent colour. */
export function SegmentedControl<T extends string | number>({
  options,
  value,
  onChange,
  label,
}: SegmentedControlProps<T>) {
  return (
    <div role="group" aria-label={label} className="flex items-center gap-1 bg-bg p-1 rounded-lg border border-default">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          aria-pressed={value === option.value}
          title={option.title}
          className={`px-2 py-0.5 rounded text-xs font-semibold font-mono whitespace-nowrap transition-colors ${
            value === option.value ? 'bg-accent text-bg' : 'text-secondary hover:text-primary'
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
