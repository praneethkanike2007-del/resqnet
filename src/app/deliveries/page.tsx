'use client';

import React, { useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { SimulatedDataBanner } from '@/components/ui/SimulatedDataBanner';
import { StatCard } from '@/components/ui/StatCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatUtcTime } from '@/lib/demo-data';
import { useDashboardData } from '@/lib/use-dashboard-data';
import { DeliveryStatus } from '@/types';

export default function DeliveriesPage() {
  const { data, loading, error, refresh } = useDashboardData();
  const [statusFilter, setStatusFilter] = useState<DeliveryStatus | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const deliveries = data?.deliveries ?? [];
  const vehicles = data?.vehicles ?? [];
  const emergencies = data?.emergencies ?? [];

  const filteredDeliveries = deliveries.filter((d) => {
    const matchesStatus = statusFilter === 'all' || d.status === statusFilter;
    const vehicle = vehicles.find((v) => v.id === d.vehicleId);
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      (d.code ?? d.id).toLowerCase().includes(q) ||
      d.emergencyId.toLowerCase().includes(q) ||
      d.dropoffLocation.name.toLowerCase().includes(q) ||
      (vehicle?.callsign.toLowerCase().includes(q) ?? false);
    return matchesStatus && matchesSearch;
  });

  const enRouteCount = deliveries.filter((d) => d.status === 'en-route').length;
  const pendingCount = deliveries.filter((d) => d.status === 'pending').length;
  const deliveredCount = deliveries.filter((d) => d.status === 'delivered').length;

  const getStatusTone = (status: DeliveryStatus) => {
    switch (status) {
      case 'en-route':
        return 'info' as const;
      case 'delivered':
        return 'success' as const;
      case 'failed':
        return 'critical' as const;
      default:
        return 'warning' as const;
    }
  };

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
      pageTitle="Deliveries"
      pageDescription="Approved relief assignments — simulated route corridors, ETAs, and cargo manifests"
      badgeCounts={badgeCounts}
      onAuthChanged={() => void refresh()}
    >
      <SimulatedDataBanner
        source={data?.source}
        configured={data?.configured}
        context="Approved relief assignments are persisted in Supabase; route paths and ETAs are simulated estimates only (not live GPS navigation)."
      />

      {data && data.authenticated === false && (
        <div className="mb-6 p-4 rounded-xl bg-amber-950/40 border border-amber-500/35 text-xs sm:text-sm text-amber-200">
          Operator sign-in is required to view detailed relief assignment manifests (`GET /api/assignments`). Use the <strong>Operator Sign-In</strong> button in the header to authenticate.
        </div>
      )}

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-red-950/50 border border-red-500/40 flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm text-red-200">{error}</span>
          <button
            type="button"
            onClick={() => void refresh()}
            className="px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-xs font-medium text-white"
          >
            Retry
          </button>
        </div>
      )}

      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <StatCard
          title="Total Manifests"
          value={deliveries.length}
          subtitle="Approved relief runs"
          status="info"
          icon={
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          }
        />
        <StatCard
          title="En-Route Active"
          value={enRouteCount}
          subtitle="In transit to drop zones (sim)"
          status="critical"
          icon={
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l3.414 3.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1m-6 0h.01M17 16h.01" />
            </svg>
          }
        />
        <StatCard
          title="Pending Dispatch"
          value={pendingCount}
          subtitle="Staged at warehouse bay"
          status="warning"
          icon={
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          }
        />
        <StatCard
          title="Completed Today"
          value={deliveredCount}
          subtitle="Verified field handoffs"
          status="normal"
          icon={
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          }
        />
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 mb-6">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 relative">
            <svg
              className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              placeholder="Search manifest code, emergency ID, vehicle callsign, or dropoff..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search deliveries"
              className="w-full pl-9 pr-4 py-2.5 rounded-lg bg-slate-950/70 border border-slate-700/70 text-sm text-white placeholder-slate-500 focus:border-blue-500 transition-colors"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as DeliveryStatus | 'all')}
            aria-label="Filter by delivery status"
            className="px-3.5 py-2.5 rounded-lg bg-slate-950/70 border border-slate-700/70 text-sm text-white min-w-[175px]"
          >
            <option value="all">All Statuses</option>
            <option value="en-route">En-Route</option>
            <option value="pending">Pending</option>
            <option value="delivered">Delivered</option>
            <option value="failed">Failed</option>
          </select>
        </div>
      </div>

      {/* Deliveries List */}
      {loading && !data ? (
        <div className="space-y-4">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-44 rounded-xl skeleton" />
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredDeliveries.length === 0 ? (
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-12 text-center text-slate-400">
              {deliveries.length === 0
                ? 'No approved relief assignments saved yet. Generate and approve an AI Relief Plan in AI Coordination.'
                : 'No delivery manifests match your filters.'}
            </div>
          ) : (
            filteredDeliveries.map((delivery) => {
              const vehicle = vehicles.find((v) => v.id === delivery.vehicleId);
              const emergency = emergencies.find((e) => e.id === delivery.emergencyId);
              const progressPct =
                delivery.status === 'delivered'
                  ? 100
                  : delivery.status === 'en-route'
                  ? 68
                  : delivery.status === 'pending'
                  ? 15
                  : 0;

              return (
                <article
                  key={delivery.id}
                  className="rounded-xl border border-slate-800 bg-slate-900/65 p-5 card-hover"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="font-mono font-bold text-white text-sm">
                          {delivery.code ?? delivery.id}
                        </span>
                        <StatusBadge
                          label={delivery.status.replace('-', ' ')}
                          tone={getStatusTone(delivery.status)}
                          pulse={delivery.status === 'en-route'}
                        />
                        <span className="px-2 py-0.5 rounded bg-slate-800 text-xs font-mono text-blue-300">
                          {vehicle?.callsign ?? delivery.vehicleId}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-red-500/15 border border-red-500/30 text-xs font-mono text-red-300">
                          {emergency?.code ?? delivery.emergencyId}
                        </span>
                      </div>
                      <p className="text-sm text-slate-300">
                        {emergency?.title ?? 'Emergency Relief Dispatch'}
                      </p>
                    </div>

                    <div className="text-right font-mono text-xs">
                      <p className="text-slate-300 tabular-nums">
                        {delivery.distance.toFixed(1)} km · Sim Est. {delivery.estimatedDuration} min
                      </p>
                      <p className="text-slate-400 mt-0.5 tabular-nums">
                        {delivery.deliveredAt
                          ? `Delivered: ${formatUtcTime(new Date(delivery.deliveredAt))}`
                          : `Sim ETA: ${formatUtcTime(new Date(delivery.eta))}`}
                      </p>
                    </div>
                  </div>

                  {/* Route Progress */}
                  <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/80 mb-4 space-y-2">
                    <div className="flex items-center justify-between text-xs gap-2">
                      <span className="text-slate-300 font-medium truncate">
                        {delivery.pickupLocation.name}
                      </span>
                      <span className="text-slate-500 font-mono flex-shrink-0">→</span>
                      <span className="text-white font-medium truncate text-right">
                        {delivery.dropoffLocation.name}
                      </span>
                    </div>
                    <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          delivery.status === 'delivered'
                            ? 'bg-emerald-500'
                            : delivery.status === 'en-route'
                            ? 'bg-gradient-to-r from-blue-500 to-cyan-400'
                            : 'bg-amber-500'
                        }`}
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                    {delivery.suggestedRoute && (
                      <p className="text-[11px] text-slate-400 font-mono">
                        {delivery.suggestedRoute}
                      </p>
                    )}
                  </div>

                  {/* Cargo Manifest */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs text-slate-500 font-medium mr-1">Cargo:</span>
                      {delivery.supplies.map((s, idx) => (
                        <span
                          key={idx}
                          className="px-2.5 py-1 rounded-md bg-slate-800/70 border border-slate-700/60 text-xs text-slate-200"
                        >
                          {s.item} ·{' '}
                          <span className="font-mono text-blue-300">
                            {s.quantity} {s.unit}
                          </span>
                        </span>
                      ))}
                    </div>
                    {delivery.approvedBy && (
                      <span className="text-[11px] text-slate-500">
                        Approved by: {delivery.approvedBy}
                      </span>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </div>
      )}
    </DashboardLayout>
  );
}
