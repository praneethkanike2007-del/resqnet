'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { demoDashboardMetrics } from '@/lib/demo-data';

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  badge?: string | number;
  badgeVariant?: 'critical' | 'warning' | 'info';
}

interface SidebarBadgeCounts {
  emergencies?: number;
  lowStock?: number;
  availableVehicles?: number;
  activeDeliveries?: number;
}

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  badgeCounts?: SidebarBadgeCounts;
}

const navItems: NavItem[] = [
  {
    label: 'Overview',
    href: '/',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
      </svg>
    ),
  },
  {
    label: 'Emergencies',
    href: '/emergencies',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
      </svg>
    ),
    badge: demoDashboardMetrics.activeEmergencies,
    badgeVariant: 'critical',
  },
  {
    label: 'Inventory',
    href: '/inventory',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
      </svg>
    ),
    badge: demoDashboardMetrics.lowStockItems,
    badgeVariant: 'warning',
  },
  {
    label: 'Vehicles',
    href: '/vehicles',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M8 17h8M8 17a2 2 0 11-4 0 2 2 0 014 0zm8 0a2 2 0 104 0 2 2 0 00-4 0zM4 17V9a2 2 0 012-2h7l4 4v6" />
      </svg>
    ),
    badge: demoDashboardMetrics.availableVehicles,
    badgeVariant: 'info',
  },
  {
    label: 'AI Coordination',
    href: '/ai-coordination',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
      </svg>
    ),
  },
  {
    label: 'Deliveries',
    href: '/deliveries',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l3.414 3.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1m-6 0h.01M17 16h.01" />
      </svg>
    ),
    badge: demoDashboardMetrics.activeDeliveries,
    badgeVariant: 'info',
  },
];

export function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  badgeCounts,
}: SidebarProps) {
  const pathname = usePathname();
  const resolvedItems = navItems.map((item) => {
    if (item.href === '/emergencies' && badgeCounts?.emergencies !== undefined) {
      return { ...item, badge: badgeCounts.emergencies };
    }
    if (item.href === '/inventory' && badgeCounts?.lowStock !== undefined) {
      return { ...item, badge: badgeCounts.lowStock };
    }
    if (item.href === '/vehicles' && badgeCounts?.availableVehicles !== undefined) {
      return { ...item, badge: badgeCounts.availableVehicles };
    }
    if (item.href === '/deliveries' && badgeCounts?.activeDeliveries !== undefined) {
      return { ...item, badge: badgeCounts.activeDeliveries };
    }
    return item;
  });

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/75 backdrop-blur-xs lg:hidden animate-fade-in"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label="Command Center Sidebar"
        className={`fixed left-0 top-0 z-50 h-full flex flex-col border-r border-slate-800/80 bg-slate-900/95 backdrop-blur-md transition-all duration-300 ${
          collapsed ? 'lg:w-20' : 'lg:w-72'
        } w-72 ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Logo Section */}
        <div
          className={`flex items-center justify-between h-16 px-4 border-b border-slate-800/80 ${
            collapsed ? 'lg:justify-center' : ''
          }`}
        >
          <Link
            href="/"
            onClick={onCloseMobile}
            className="flex items-center gap-3 min-w-0"
            title="ResQNet AI Command Center"
          >
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-red-500 via-orange-500 to-amber-500 flex items-center justify-center shadow-lg shadow-red-950/50 flex-shrink-0">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            {(!collapsed || mobileOpen) && (
              <div className={`flex flex-col min-w-0 ${collapsed ? 'lg:hidden' : ''}`}>
                <span className="text-white font-bold text-base tracking-tight leading-tight">
                  ResQNet <span className="text-orange-400">AI</span>
                </span>
                <span className="text-[11px] text-slate-400 font-medium truncate">
                  Logistics &amp; Response Swarm
                </span>
              </div>
            )}
          </Link>

          {/* Desktop Collapse Button */}
          <button
            onClick={onToggleCollapse}
            className="hidden lg:flex flex-shrink-0 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!collapsed}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d={collapsed ? 'M9 5l7 7-7 7' : 'M15 19l-7-7 7-7'}
              />
            </svg>
          </button>

          {/* Mobile Close Button */}
          <button
            onClick={onCloseMobile}
            className="lg:hidden flex-shrink-0 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors"
            aria-label="Close navigation menu"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Section Header */}
        <div className={`px-4 pt-4 pb-1 ${collapsed ? 'lg:hidden' : ''}`}>
          <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-500">
            Command Modules
          </p>
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-2 px-3 overflow-y-auto" aria-label="Main navigation">
          <ul className="space-y-1" role="list">
            {resolvedItems.map((item) => {
              const isActive =
                pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
              const badgeColor =
                item.badgeVariant === 'critical'
                  ? 'bg-red-500/20 text-red-300 border border-red-500/30'
                  : item.badgeVariant === 'warning'
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                  : 'bg-blue-500/20 text-blue-300 border border-blue-500/30';

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onCloseMobile}
                    className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 ${
                      isActive
                        ? 'bg-gradient-to-r from-blue-600/20 to-slate-800/70 text-white border border-blue-500/30 shadow-sm'
                        : 'text-slate-300 hover:text-white hover:bg-slate-800/50 border border-transparent'
                    } ${collapsed ? 'lg:justify-center' : ''}`}
                    aria-current={isActive ? 'page' : undefined}
                    title={collapsed ? item.label : undefined}
                  >
                    <span
                      className={`flex-shrink-0 w-5 h-5 flex items-center justify-center transition-colors ${
                        isActive ? 'text-blue-400' : 'text-slate-400 group-hover:text-slate-200'
                      }`}
                      aria-hidden="true"
                    >
                      {item.icon}
                    </span>
                    <span
                      className={`flex-1 font-medium text-sm truncate ${
                        collapsed ? 'lg:hidden' : ''
                      }`}
                    >
                      {item.label}
                    </span>
                    {item.badge !== undefined && (
                      <span
                        className={`flex-shrink-0 px-2 py-0.5 text-[11px] font-mono font-semibold rounded-full tabular-nums ${badgeColor} ${
                          collapsed ? 'lg:hidden' : ''
                        }`}
                        aria-label={`${item.badge} ${item.label.toLowerCase()}`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Footer - System Status */}
        <div className={`p-4 border-t border-slate-800/80 ${collapsed ? 'lg:hidden' : ''}`}>
          <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400 uppercase tracking-wider text-[10px] font-semibold">
                Simulation Telemetry
              </span>
              <span className="flex items-center gap-1.5 text-emerald-400 font-medium text-[11px]">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" aria-hidden="true" />
                Operational
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5 text-center">
              <div className="px-1.5 py-2 rounded-lg bg-slate-900/90 border border-slate-800/70">
                <p className="text-sm font-mono font-bold text-white tabular-nums">99.9%</p>
                <p className="text-[10px] text-slate-500">Uptime</p>
              </div>
              <div className="px-1.5 py-2 rounded-lg bg-slate-900/90 border border-slate-800/70">
                <p className="text-sm font-mono font-bold text-blue-400 tabular-nums">47ms</p>
                <p className="text-[10px] text-slate-500">Latency</p>
              </div>
              <div className="px-1.5 py-2 rounded-lg bg-slate-900/90 border border-slate-800/70">
                <p className="text-sm font-mono font-bold text-emerald-400 tabular-nums">4</p>
                <p className="text-[10px] text-slate-500">Swarm</p>
              </div>
            </div>
            <p className="text-[11px] text-slate-500 text-center">
              ResQNet Swarm · <span className="text-slate-400">Hackathon Demo</span>
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
