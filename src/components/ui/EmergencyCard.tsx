'use client';

import React from 'react';
import { Emergency } from '@/types';
import {
  formatUtcDateTime,
  formatUtcTime,
  severityLabels,
  severityStyles,
  statusLabels,
  statusStyles,
} from '@/lib/demo-data';

interface EmergencyCardProps {
  emergency: Emergency;
  onClick?: () => void;
  onGeneratePlan?: (emergency: Emergency) => void;
  compact?: boolean;
}

export function EmergencyCard({
  emergency,
  onClick,
  onGeneratePlan,
  compact = false,
}: EmergencyCardProps) {
  const sevStyle = severityStyles[emergency.severity];
  const statusStyle = statusStyles[emergency.status];

  const barColor =
    emergency.severity === 'critical'
      ? '#dc3c3d'
      : emergency.severity === 'serious'
      ? '#f18a59'
      : emergency.severity === 'warning'
      ? '#fbb315'
      : '#338ced';

  if (compact) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="w-full text-left p-3.5 rounded-xl border border-slate-800 bg-slate-950/50 hover:bg-slate-800/60 hover:border-slate-600/70 transition-all duration-200 group"
        aria-label={`Inspect emergency ${emergency.code ?? emergency.id}: ${emergency.title}`}
      >
        <div className="flex items-start gap-3">
          <span
            className="w-1.5 self-stretch rounded-full flex-shrink-0"
            style={{ backgroundColor: barColor }}
            aria-hidden="true"
          />
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <p className="font-medium text-white truncate text-sm group-hover:text-blue-300 transition-colors">
                {emergency.title}
              </p>
              <span
                className={`flex-shrink-0 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider rounded-full border ${sevStyle.text} ${sevStyle.bg} ${sevStyle.border}`}
              >
                {severityLabels[emergency.severity]}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1 truncate">{emergency.location.address}</p>
            <div className="flex flex-wrap items-center justify-between gap-2 mt-2 text-[11px] text-slate-500">
              <div className="flex items-center gap-3 min-w-0">
                <span className="truncate">{emergency.location.zone}</span>
                <span className="font-mono tabular-nums flex-shrink-0">
                  {formatUtcTime(emergency.reportedAt)}
                </span>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <span
                  className={`px-2 py-0.5 text-[10px] font-semibold uppercase rounded-full border ${statusStyle.text} ${statusStyle.bg} ${statusStyle.border}`}
                >
                  {statusLabels[emergency.status]}
                </span>
                <span className="font-mono tabular-nums text-slate-400">
                  {emergency.affectedPopulation} ppl
                </span>
              </div>
            </div>
          </div>
        </div>
      </button>
    );
  }

  return (
    <article
      onClick={onClick}
      onKeyDown={(e) => {
        if (onClick && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onClick();
        }
      }}
      tabIndex={onClick ? 0 : undefined}
      role={onClick ? 'button' : undefined}
      className="relative p-5 transition-all duration-200 hover:bg-slate-800/40 cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-500"
      aria-label={`Emergency ${emergency.code ?? emergency.id}: ${emergency.title}`}
    >
      <div
        className="absolute left-0 top-3 bottom-3 w-1 rounded-r"
        style={{ backgroundColor: barColor }}
        aria-hidden="true"
      />

      <div className="flex flex-col sm:flex-row sm:items-start gap-4 pl-2">
        <div
          className={`flex-shrink-0 w-10 h-10 rounded-xl border flex items-center justify-center text-base ${sevStyle.bg} ${sevStyle.border}`}
          aria-hidden="true"
        >
          {sevStyle.icon}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-1.5">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 mb-0.5">
                <span className="text-xs font-mono text-slate-500">
                  {emergency.code ?? emergency.id}
                </span>
                <span className="text-xs text-slate-600">•</span>
                <span className="text-xs text-slate-400">{emergency.location.zone}</span>
              </div>
              <h3 className="font-semibold text-white text-base sm:text-lg truncate pr-2">
                {emergency.title}
              </h3>
              <p className="text-xs sm:text-sm text-slate-400 mt-0.5 flex items-center gap-1.5">
                <svg className="w-3.5 h-3.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                <span className="truncate">{emergency.location.address}</span>
              </p>
            </div>

            <div className="flex items-center gap-2 flex-shrink-0">
              <span
                className={`px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider rounded-full border ${sevStyle.text} ${sevStyle.bg} ${sevStyle.border}`}
              >
                {severityLabels[emergency.severity]}
              </span>
              <span
                className={`px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider rounded-full border ${statusStyle.text} ${statusStyle.bg} ${statusStyle.border}`}
              >
                {statusLabels[emergency.status]}
              </span>
            </div>
          </div>

          <p className="text-sm text-slate-300/90 mb-3 line-clamp-2">{emergency.description}</p>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-400">
              <span className="font-mono tabular-nums">
                Reported: {formatUtcDateTime(emergency.reportedAt)}
              </span>
              {emergency.dispatchedAt && (
                <span className="text-blue-400 font-mono tabular-nums">
                  Dispatched: {formatUtcTime(emergency.dispatchedAt)}
                </span>
              )}
              <span className="font-mono tabular-nums">
                {emergency.affectedPopulation.toLocaleString()} affected
              </span>
              <span>{emergency.requiredSupplies.length} supply items</span>
            </div>

            {onGeneratePlan && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onGeneratePlan(emergency);
                }}
                className="px-3 py-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/35 border border-blue-500/40 text-xs font-medium text-blue-300 transition-colors"
              >
                Generate AI Relief Plan
              </button>
            )}
          </div>

          {emergency.requiredSupplies.length > 0 && (
            <div className="mt-3 pt-3 border-t border-slate-800/80 flex flex-wrap gap-1.5">
              {emergency.requiredSupplies.slice(0, 4).map((supply, idx) => (
                <span
                  key={idx}
                  className="px-2 py-0.5 text-xs rounded-md bg-slate-800/70 border border-slate-700/60 text-slate-300"
                >
                  {supply.item} ({supply.quantity} {supply.unit})
                </span>
              ))}
              {emergency.requiredSupplies.length > 4 && (
                <span className="px-2 py-0.5 text-xs rounded-md bg-slate-800/50 border border-slate-700/40 text-slate-400">
                  +{emergency.requiredSupplies.length - 4} more
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
