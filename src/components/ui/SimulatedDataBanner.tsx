'use client';

import React from 'react';

interface SimulatedDataBannerProps {
  context?: string;
  source?: 'supabase' | 'simulated-fallback';
  configured?: boolean;
  hasError?: boolean;
  className?: string;
}

export function SimulatedDataBanner({
  context = 'All emergencies, inventory, vehicles, routes, and ETAs are controlled hackathon simulation data, not real-world emergency dispatch.',
  source,
  configured,
  hasError = false,
  className = '',
}: SimulatedDataBannerProps) {
  if (hasError || configured === undefined) {
    return null;
  }

  const isDbConnected = configured && source === 'supabase';

  return (
    <div
      role="status"
      className={`mb-6 px-4 py-3 rounded-xl border flex items-center justify-between gap-3 animate-slide-in ${
        isDbConnected
          ? 'bg-emerald-950/30 border-emerald-500/30'
          : 'bg-amber-950/40 border-amber-500/30'
      } ${className}`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <span
          className={`flex-shrink-0 w-8 h-8 rounded-lg border flex items-center justify-center ${
            isDbConnected
              ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
              : 'bg-amber-500/15 border-amber-500/30 text-amber-400'
          }`}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d={
                isDbConnected
                  ? 'M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2'
                  : 'M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z'
              }
            />
          </svg>
        </span>
        <p
          className={`text-xs sm:text-sm leading-snug ${
            isDbConnected ? 'text-emerald-100/90' : 'text-amber-200/90'
          }`}
        >
          <strong
            className={`font-semibold tracking-wide uppercase mr-1.5 ${
              isDbConnected ? 'text-emerald-300' : 'text-amber-300'
            }`}
          >
            {isDbConnected ? 'Supabase Connected · Simulation:' : 'Simulated Fallback Mode:'}
          </strong>
          {isDbConnected
            ? context
            : 'Supabase server environment variables are not configured yet — showing local synthetic preview. Add SUPABASE_URL and SUPABASE_SECRET_KEY in resqnet-ai/.env.local to persist live data.'}
        </p>
      </div>
      <span
        className={`hidden md:inline-flex flex-shrink-0 items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono uppercase tracking-wider border ${
          isDbConnected
            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
            : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
        }`}
      >
        <span
          className={`w-1.5 h-1.5 rounded-full ${isDbConnected ? 'bg-emerald-400' : 'bg-amber-400'}`}
          aria-hidden="true"
        />
        {isDbConnected ? 'DB Active' : 'Demo Fallback'}
      </span>
    </div>
  );
}
