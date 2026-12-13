import React from 'react';

interface MetricCardProps {
  icon?: React.ReactNode;
  label: string;
  value: string | number;
  unit?: string;
  subtext?: string;
  variant?: 'default' | 'highlight' | 'success' | 'warning';
}

export function MetricCard({
  icon,
  label,
  value,
  unit,
  subtext,
  variant = 'default',
}: MetricCardProps) {
  const borderStyles = {
    default: 'border-default bg-surface-2/60',
    highlight: 'border-info/40 bg-surface-2/60',
    success: 'border-success/40 bg-surface-2/60',
    warning: 'border-accent/40 bg-surface-2/60',
  };

  return (
    <div
      className={`p-3 rounded-xl border ${borderStyles[variant]}`}
    >
      <div className="flex items-center justify-between text-secondary text-xs font-medium mb-1">
        <span>{label}</span>
        {icon && <span className="opacity-80 shrink-0 ml-1">{icon}</span>}
      </div>
      <div className="flex items-baseline gap-1">
        <span className="text-lg font-bold text-primary font-mono tracking-tight">
          {value}
        </span>
        {unit && <span className="text-xs text-secondary font-mono">{unit}</span>}
      </div>
      {subtext && (
        <div className="text-xs text-secondary mt-1 break-words">
          {subtext}
        </div>
      )}
    </div>
  );
}
