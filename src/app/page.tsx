'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { StatCard } from '@/components/ui/StatCard';
import { EmergencyCard } from '@/components/ui/EmergencyCard';
import { EmergencyDetailModal } from '@/components/ui/EmergencyDetailModal';
import { SimulatedDataBanner } from '@/components/ui/SimulatedDataBanner';
import {
  SeverityChart,
  ResponseTimeChart,
  ZoneActivityChart,
  SupplyTrendChart,
} from '@/components/ui/Charts';
import {
  demoResponseTimeData,
  demoSupplyTrendData,
  formatUtcTime,
} from '@/lib/demo-data';
import { useDashboardData } from '@/lib/use-dashboard-data';
import { Emergency, EmergencySeverity } from '@/types';

const SEVERITY_META: Record<
  EmergencySeverity,
  { label: string; color: string; avgResponseMin: number }
> = {
  critical: { label: 'Critical', color: '#dc3c3d', avgResponseMin: 4.8 },
  serious: { label: 'Serious', color: '#f18a59', avgResponseMin: 6.5 },
  warning: { label: 'Warning', color: '#fbb315', avgResponseMin: 9.2 },
  info: { label: 'Info', color: '#338ced', avgResponseMin: 14.0 },
};

export default function OverviewPage() {
  const router = useRouter();
  const { data, loading, error, refresh } = useDashboardData();
  const [selectedEmergency, setSelectedEmergency] = useState<Emergency | null>(null);

  const severityRows = useMemo(() => {
    const emergencies = data?.emergencies ?? [];
    return (['critical', 'serious', 'warning', 'info'] as EmergencySeverity[]).map((sev) => {
      const matching = emergencies.filter((e) => e.severity === sev);
      const covered = matching.filter(
        (e) =>
          e.status === 'dispatched' ||
          e.status === 'in-progress' ||
          e.status === 'resolved'
      ).length;
      const oldest =
        matching.length > 0
          ? matching.reduce(
              (min, e) => (new Date(e.reportedAt) < new Date(min.reportedAt) ? e : min),
              matching[0]
            )
          : null;
      const affected = matching.reduce((sum, e) => sum + e.affectedPopulation, 0);
      const meta = SEVERITY_META[sev];
      return {
        severity: sev,
        label: meta.label,
        count: matching.length,
        color: meta.color,
        oldestReported: oldest ? formatUtcTime(new Date(oldest.reportedAt)) : '—',
        avgResponseMin: matching.length > 0 ? meta.avgResponseMin : 0,
        dispatchCoverage:
          matching.length > 0 ? `${Math.round((covered / matching.length) * 100)}%` : '—',
        affectedPopulation: affected,
      };
    });
  }, [data?.emergencies]);

  const badgeCounts = data
    ? {
        emergencies: data.metrics.activeEmergencies,
        lowStock: data.metrics.lowStockItems,
        availableVehicles: data.metrics.availableVehicles,
        activeDeliveries: data.metrics.activeDeliveries,
      }
    : undefined;

  return (
    <DashboardLayout
      pageTitle="Overview"
      pageDescription="Emergency command center dashboard — real-time situational awareness"
      badgeCounts={badgeCounts}
      onAuthChanged={() => void refresh()}
      actions={
        <div className="flex items-center gap-2">
          <Link
            href="/ai-coordination"
            className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs sm:text-sm font-medium transition-colors"
          >
            AI Swarm Console
          </Link>
          <Link
            href="/emergencies"
            className="px-3.5 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs sm:text-sm font-medium transition-colors flex items-center gap-2"
          >
            <span className="w-2 h-2 rounded-full bg-white animate-pulse" aria-hidden="true" />
            Dispatch View
          </Link>
        </div>
      }
    >
      <SimulatedDataBanner
        source={data?.source}
        configured={data?.configured}
      />

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-red-950/50 border border-red-500/40 flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm text-red-200">
            <strong className="font-semibold">Database Error:</strong> {error}
          </div>
          <button
            type="button"
            onClick={() => void refresh()}
            className="px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-xs font-medium text-white"
          >
            Retry
          </button>
        </div>
      )}

      {loading && !data ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-32 rounded-xl border border-slate-800 skeleton" />
            ))}
          </div>
          <div className="h-80 rounded-xl border border-slate-800 skeleton" />
        </div>
      ) : data ? (
        <>
          {/* Key Metrics Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
            <StatCard
              title="Total Active Emergencies"
              value={data.metrics.activeEmergencies}
              subtitle={`${data.metrics.criticalEmergencies} critical priority`}
              icon={
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                  />
                </svg>
              }
              status="critical"
            />

            <StatCard
              title="Available Supply Stock"
              value={data.metrics.totalSupplyStock.toLocaleString()}
              subtitle={`${data.metrics.lowStockItems} item(s) below safety floor`}
              icon={
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
                  />
                </svg>
              }
              status="warning"
            />

            <StatCard
              title="Available Vehicles"
              value={data.metrics.availableVehicles}
              subtitle={`${data.fleetStats.deployedVehicles} deployed · ${data.fleetStats.maintenanceVehicles} maint.`}
              icon={
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M8 17h8M8 17a2 2 0 11-4 0 2 2 0 014 0zm8 0a2 2 0 104 0 2 2 0 00-4 0zM4 17V9a2 2 0 012-2h7l4 4v6"
                  />
                </svg>
              }
              status="normal"
            />

            <StatCard
              title="Active Deliveries"
              value={data.metrics.activeDeliveries}
              subtitle={`${data.metrics.completedDeliveriesToday} completed today`}
              icon={
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l3.414 3.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1m-6 0h.01M17 16h.01"
                  />
                </svg>
              }
              status="info"
            />
          </div>

          {/* Main Content Grid */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 mb-6">
            {/* Left Column - Charts */}
            <div className="xl:col-span-2 space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 card-hover">
                  <SeverityChart data={data.severityDistribution} />
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 card-hover">
                  <ResponseTimeChart data={demoResponseTimeData} />
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 card-hover">
                <ZoneActivityChart data={data.zoneActivity} />
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 card-hover">
                <SupplyTrendChart data={demoSupplyTrendData} />
              </div>
            </div>

            {/* Right Column - Recent Emergencies & Operational KPIs */}
            <div className="space-y-6">
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-200">
                      Recent Emergency Requests
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Click an incident to inspect or run AI planning
                    </p>
                  </div>
                  <Link
                    href="/emergencies"
                    className="text-xs text-blue-400 hover:text-blue-300 font-medium transition-colors"
                  >
                    View All →
                  </Link>
                </div>

                {data.emergencies.length === 0 ? (
                  <div className="py-12 text-center text-xs text-slate-400">
                    No emergency requests recorded yet.
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
                    {data.emergencies.slice(0, 8).map((emergency) => (
                      <EmergencyCard
                        key={emergency.id}
                        emergency={emergency}
                        compact
                        onClick={() => setSelectedEmergency(emergency)}
                        onGeneratePlan={(em) =>
                          router.push(`/ai-coordination?emergencyId=${encodeURIComponent(em.id)}`)
                        }
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* Quick Stats Cards */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] text-slate-400 uppercase tracking-wider font-semibold">
                      Avg Response
                    </span>
                    <span className="text-[11px] text-emerald-400 font-mono">SIM EST.</span>
                  </div>
                  <div className="text-2xl sm:text-3xl font-mono font-bold text-white tabular-nums">
                    {data.metrics.averageResponseTime}
                    <span className="text-sm font-normal text-slate-400 ml-1">min</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">Target: &lt; 8.0 min</p>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] text-slate-400 uppercase tracking-wider font-semibold">
                      Fleet Active
                    </span>
                    <span className="text-[11px] text-blue-400 font-mono tabular-nums">
                      {data.fleetStats.deployedVehicles}/{data.fleetStats.totalVehicles}
                    </span>
                  </div>
                  <div className="text-2xl sm:text-3xl font-mono font-bold text-white tabular-nums">
                    {data.fleetStats.utilizationPercent}%
                  </div>
                  <div className="mt-2 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 rounded-full transition-all duration-500"
                      style={{ width: `${data.fleetStats.utilizationPercent}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Emergency Severity Overview - Detailed Table */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-slate-200">
                  Emergency Severity Overview
                </h2>
                <p className="text-xs text-slate-500">
                  Aggregated incident volume, dispatch coverage, and affected population by severity
                </p>
              </div>
              <span className="text-xs font-mono text-slate-400">
                {data.source === 'supabase' ? 'Supabase Live Snapshot' : 'Simulated Snapshot'}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Severity</th>
                    <th>Incidents</th>
                    <th>Affected Pop.</th>
                    <th>Oldest Reported</th>
                    <th>Avg Response (Sim)</th>
                    <th>Dispatch Coverage</th>
                  </tr>
                </thead>
                <tbody>
                  {severityRows.map((row) => (
                    <tr key={row.severity}>
                      <td>
                        <span
                          className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full text-xs font-semibold border"
                          style={{
                            backgroundColor: `${row.color}20`,
                            borderColor: `${row.color}55`,
                            color: row.color,
                          }}
                        >
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: row.color }}
                          />
                          {row.label}
                        </span>
                      </td>
                      <td className="font-mono font-bold text-white tabular-nums">{row.count}</td>
                      <td className="font-mono text-slate-300 tabular-nums">
                        {row.affectedPopulation > 0 ? row.affectedPopulation.toLocaleString() : '—'}
                      </td>
                      <td className="text-slate-400 text-sm font-mono tabular-nums">
                        {row.oldestReported}
                      </td>
                      <td className="text-slate-300 font-mono tabular-nums">
                        {row.avgResponseMin > 0 ? `${row.avgResponseMin.toFixed(1)} min` : '—'}
                      </td>
                      <td className="text-emerald-400 font-mono tabular-nums font-semibold">
                        {row.dispatchCoverage}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : null}

      <EmergencyDetailModal
        emergency={selectedEmergency}
        vehicles={data?.vehicles ?? []}
        onClose={() => setSelectedEmergency(null)}
      />
    </DashboardLayout>
  );
}
