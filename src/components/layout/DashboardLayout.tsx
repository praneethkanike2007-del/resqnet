'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Sidebar } from '@/components/ui/Sidebar';
import { OperatorAuthModal } from '@/components/ui/OperatorAuthModal';

interface DashboardLayoutProps {
  children: React.ReactNode;
  pageTitle: string;
  pageDescription?: string;
  actions?: React.ReactNode;
  badgeCounts?: {
    emergencies?: number;
    lowStock?: number;
    availableVehicles?: number;
    activeDeliveries?: number;
  };
  onAuthChanged?: () => void;
}

export function DashboardLayout({
  children,
  pageTitle,
  pageDescription,
  actions,
  badgeCounts,
  onAuthChanged,
}: DashboardLayoutProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authState, setAuthState] = useState<{
    configured: boolean;
    authenticated: boolean;
    operatorName: string | null;
  }>({ configured: true, authenticated: false, operatorName: null });

  const loadSession = useCallback(() => {
    fetch('/api/auth/session', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (json) {
          setAuthState({
            configured: Boolean(json.configured),
            authenticated: Boolean(json.authenticated),
            operatorName: json.operatorName ?? null,
          });
        }
      })
      .catch(() => {
        // Ignore transient session fetch errors
      });
  }, []);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    loadSession();
    onAuthChanged?.();
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        badgeCounts={badgeCounts}
      />

      {/* Main Content */}
      <div
        className={`transition-all duration-300 min-h-screen flex flex-col ${
          sidebarCollapsed ? 'lg:pl-20' : 'lg:pl-72'
        }`}
      >
        {/* Top Bar */}
        <header className="sticky top-0 z-30 border-b border-slate-800/70 bg-slate-950/85 backdrop-blur-md">
          <div className="flex items-center justify-between min-h-16 px-4 sm:px-6 lg:px-8 gap-3">
            {/* Mobile sidebar toggle */}
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/70 transition-colors"
              aria-label="Open navigation menu"
              aria-expanded={mobileOpen}
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>

            {/* Page Title */}
            <div className="flex-1 min-w-0">
              <h1 className="text-lg sm:text-xl font-semibold text-white truncate tracking-tight">
                {pageTitle}
              </h1>
              {pageDescription && (
                <p className="text-xs sm:text-sm text-slate-400 truncate">{pageDescription}</p>
              )}
            </div>

            {/* Status & Actions */}
            <div className="flex items-center gap-2.5 flex-shrink-0">
              <UtcClock />

              <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-950/50 border border-emerald-500/30">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" aria-hidden="true" />
                <span className="text-xs font-mono font-semibold tracking-wider text-emerald-300">
                  SIM LIVE
                </span>
              </div>

              {authState.authenticated ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Sign out operator session"
                  className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-medium text-emerald-300 transition-colors"
                >
                  {authState.operatorName ?? 'Operator'} · Sign Out
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(true)}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-amber-500/40 text-xs font-medium text-amber-300 transition-colors"
                >
                  Operator Sign-In
                </button>
              )}

              {actions && <div className="flex items-center gap-2">{actions}</div>}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto">
          {children}
        </main>
      </div>

      <OperatorAuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={() => {
          loadSession();
          onAuthChanged?.();
        }}
      />
    </div>
  );
}

function UtcClock() {
  const [timeText, setTimeText] = useState<string>('--:--:-- UTC');

  useEffect(() => {
    const updateTime = () => {
      setTimeText(
        new Date().toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
          timeZone: 'UTC',
        }) + ' UTC'
      );
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900/70 border border-slate-800">
      <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
      <span className="text-xs sm:text-sm font-mono tabular-nums text-slate-200">{timeText}</span>
    </div>
  );
}
