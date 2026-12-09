'use client';

import React from 'react';

type BadgeTone = 'critical' | 'serious' | 'warning' | 'info' | 'success' | 'neutral' | 'purple';

interface StatusBadgeProps {
  label: string;
  tone?: BadgeTone;
  pulse?: boolean;
  className?: string;
}

const toneClasses: Record<BadgeTone, string> = {
  critical: 'bg-red-500/15 text-red-300 border-red-500/35',
  serious: 'bg-orange-500/15 text-orange-300 border-orange-500/35',
  warning: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
  info: 'bg-blue-500/15 text-blue-300 border-blue-500/35',
  success: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
  purple: 'bg-purple-500/15 text-purple-300 border-purple-500/35',
  neutral: 'bg-slate-700/40 text-slate-300 border-slate-600/40',
};

const dotClasses: Record<BadgeTone, string> = {
  critical: 'bg-red-400',
  serious: 'bg-orange-400',
  warning: 'bg-amber-400',
  info: 'bg-blue-400',
  success: 'bg-emerald-400',
  purple: 'bg-purple-400',
  neutral: 'bg-slate-400',
};

export function StatusBadge({ label, tone = 'neutral', pulse = false, className = '' }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-semibold uppercase tracking-wider whitespace-nowrap ${toneClasses[tone]} ${className}`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${dotClasses[tone]} ${pulse ? 'animate-pulse' : ''}`}
        aria-hidden="true"
      />
      {label}
    </span>
  );
}
