'use client';

import React from 'react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  trend?: {
    value: number;
    label: string;
    positive: boolean;
  };
  status?: 'normal' | 'warning' | 'critical' | 'info';
  className?: string;
}

export function StatCard({
  title,
  value,
  subtitle,
  icon,
  trend,
  status = 'normal',
  className = '',
}: StatCardProps) {
  const statusStyles = {
    normal: 'border-slate-800 bg-slate-900/70 hover:border-emerald-500/40',
    warning: 'border-amber-500/30 bg-gradient-to-br from-amber-950/30 to-slate-900/80 hover:border-amber-400/50',
    critical: 'border-red-500/30 bg-gradient-to-br from-red-950/35 to-slate-900/80 hover:border-red-400/50',
    info: 'border-blue-500/30 bg-gradient-to-br from-blue-950/30 to-slate-900/80 hover:border-blue-400/50',
  };

  const valueColors = {
    normal: 'text-white',
    warning: 'text-amber-300',
    critical: 'text-red-300',
    info: 'text-blue-300',
  };

  const iconContainerStyles = {
    normal: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400',
    warning: 'bg-amber-500/10 border-amber-500/20 text-amber-400',
    critical: 'bg-red-500/10 border-red-500/25 text-red-400',
    info: 'bg-blue-500/10 border-blue-500/20 text-blue-400',
  };

  return (
    <div
      className={`relative rounded-xl border p-5 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-slate-950/60 ${statusStyles[status]} ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
            {title}
          </p>
          <p className={`text-3xl font-mono font-bold tabular-nums tracking-tight ${valueColors[status]}`}>
            {value}
          </p>
          {subtitle && (
            <p className="text-xs text-slate-400 mt-1.5 truncate">{subtitle}</p>
          )}
        </div>
        <div
          className={`flex-shrink-0 w-11 h-11 rounded-xl border flex items-center justify-center ${iconContainerStyles[status]}`}
        >
          {icon}
        </div>
      </div>

      {trend && (
        <div className="mt-3.5 pt-3 border-t border-slate-800/70 flex items-center gap-1.5">
          <span
            className={`text-xs font-mono font-semibold ${
              trend.positive ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {trend.positive ? '▲' : '▼'} {Math.abs(trend.value)}%
          </span>
          <span className="text-xs text-slate-500">{trend.label}</span>
        </div>
      )}
    </div>
  );
}
