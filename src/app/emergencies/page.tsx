'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { EmergencyCard } from '@/components/ui/EmergencyCard';
import { EmergencyDetailModal } from '@/components/ui/EmergencyDetailModal';
import { EmergencyFormModal } from '@/components/ui/EmergencyFormModal';
import { SimulatedDataBanner } from '@/components/ui/SimulatedDataBanner';
import { useDashboardData } from '@/lib/use-dashboard-data';
import { Emergency, EmergencySeverity, EmergencyStatus } from '@/types';

export default function EmergenciesPage() {
  const router = useRouter();
  const { data, loading, error, refresh } = useDashboardData();
  const [filterSeverity, setFilterSeverity] = useState<EmergencySeverity | 'all'>('all');
  const [filterStatus, setFilterStatus] = useState<EmergencyStatus | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEmergency, setSelectedEmergency] = useState<Emergency | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const emergencies = data?.emergencies ?? [];

  const filteredEmergencies = emergencies.filter((e) => {
    const matchesSeverity = filterSeverity === 'all' || e.severity === filterSeverity;
    const matchesStatus = filterStatus === 'all' || e.status === filterStatus;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      e.title.toLowerCase().includes(q) ||
      (e.code ?? e.id).toLowerCase().includes(q) ||
      e.location.address.toLowerCase().includes(q) ||
      e.location.zone.toLowerCase().includes(q);
    return matchesSeverity && matchesStatus && matchesSearch;
  });

  const severityOptions: { value: EmergencySeverity | 'all'; label: string }[] = [
    { value: 'all', label: 'All Severities' },
    { value: 'critical', label: 'Critical' },
    { value: 'serious', label: 'Serious' },
    { value: 'warning', label: 'Warning' },
    { value: 'info', label: 'Info' },
  ];

  const statusOptions: { value: EmergencyStatus | 'all'; label: string }[] = [
    { value: 'all', label: 'All Statuses' },
    { value: 'pending', label: 'Pending' },
    { value: 'dispatched', label: 'Dispatched' },
    { value: 'in-progress', label: 'In Progress' },
    { value: 'resolved', label: 'Resolved' },
    { value: 'cancelled', label: 'Cancelled' },
  ];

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
      pageTitle="Emergencies"
      pageDescription="Active emergency incidents — submit requests, inspect manifests, and launch AI Swarm planning"
      badgeCounts={badgeCounts}
      onAuthChanged={() => void refresh()}
      actions={
        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="px-3.5 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs sm:text-sm font-medium transition-colors flex items-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          New Emergency
        </button>
      }
    >
      <SimulatedDataBanner
        source={data?.source}
        configured={data?.configured}
        context="Emergency incidents are synthetic hackathon scenarios stored in Supabase when configured."
      />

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

      {/* Filters */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 mb-6">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="flex-1 relative">
            <svg
              className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
            <input
              type="text"
              placeholder="Search by code, title, zone, or address..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search emergencies"
              className="w-full pl-9 pr-4 py-2.5 rounded-lg bg-slate-950/70 border border-slate-700/70 text-sm text-white placeholder-slate-500 focus:border-blue-500 transition-colors"
            />
          </div>
          <select
            value={filterSeverity}
            onChange={(e) => setFilterSeverity(e.target.value as EmergencySeverity | 'all')}
            aria-label="Filter by severity"
            className="px-3.5 py-2.5 rounded-lg bg-slate-950/70 border border-slate-700/70 text-sm text-white min-w-[165px]"
          >
            {severityOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as EmergencyStatus | 'all')}
            aria-label="Filter by status"
            className="px-3.5 py-2.5 rounded-lg bg-slate-950/70 border border-slate-700/70 text-sm text-white min-w-[165px]"
          >
            {statusOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Emergency List */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/60 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-200">
            Emergency Incidents ({filteredEmergencies.length})
          </h2>
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400 font-mono">
            <span className="text-red-400">
              Critical: {emergencies.filter((e) => e.severity === 'critical').length}
            </span>
            <span className="text-orange-400">
              Serious: {emergencies.filter((e) => e.severity === 'serious').length}
            </span>
            <span className="text-amber-400">
              Warning: {emergencies.filter((e) => e.severity === 'warning').length}
            </span>
            <span className="text-blue-400">
              Info: {emergencies.filter((e) => e.severity === 'info').length}
            </span>
          </div>
        </div>

        {loading && !data ? (
          <div className="p-6 space-y-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-28 rounded-xl skeleton" />
            ))}
          </div>
        ) : (
          <div className="divide-y divide-slate-800/80">
            {filteredEmergencies.length === 0 ? (
              <div className="p-12 text-center">
                <p className="text-slate-400 text-sm">
                  {emergencies.length === 0
                    ? 'No emergency requests in Supabase yet. Click "New Emergency" to submit one.'
                    : 'No emergencies match your current filters.'}
                </p>
              </div>
            ) : (
              filteredEmergencies.map((emergency) => (
                <EmergencyCard
                  key={emergency.id}
                  emergency={emergency}
                  onClick={() => setSelectedEmergency(emergency)}
                  onGeneratePlan={(em) =>
                    router.push(`/ai-coordination?emergencyId=${encodeURIComponent(em.id)}`)
                  }
                />
              ))
            )}
          </div>
        )}
      </div>

      <EmergencyDetailModal
        emergency={selectedEmergency}
        vehicles={data?.vehicles ?? []}
        onClose={() => setSelectedEmergency(null)}
      />

      <EmergencyFormModal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onCreated={(created) => {
          void refresh();
          setSelectedEmergency(created);
        }}
      />
    </DashboardLayout>
  );
}
