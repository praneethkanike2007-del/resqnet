'use client';

import React, { useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { SimulatedDataBanner } from '@/components/ui/SimulatedDataBanner';
import { StatCard } from '@/components/ui/StatCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { vehicleTypeIcons } from '@/lib/demo-data';
import { useDashboardData } from '@/lib/use-dashboard-data';
import { Vehicle, VehicleStatus } from '@/types';

export default function VehiclesPage() {
  const { data, loading, error, refresh } = useDashboardData();
  const [statusFilter, setStatusFilter] = useState<VehicleStatus | 'all'>('all');
  const [typeFilter, setTypeFilter] = useState<Vehicle['type'] | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const vehicles = data?.vehicles ?? [];
  const fleetStats = data?.fleetStats ?? {
    totalVehicles: 0,
    availableVehicles: 0,
    deployedVehicles: 0,
    maintenanceVehicles: 0,
    utilizationPercent: 0,
  };

  const filteredVehicles = vehicles.filter((v) => {
    const matchesStatus = statusFilter === 'all' || v.status === statusFilter;
    const matchesType = typeFilter === 'all' || v.type === typeFilter;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      v.callsign.toLowerCase().includes(q) ||
      (v.code ?? v.id).toLowerCase().includes(q) ||
      v.driver.name.toLowerCase().includes(q) ||
      (v.location.address?.toLowerCase().includes(q) ?? false);
    return matchesStatus && matchesType && matchesSearch;
  });

  const getStatusTone = (status: VehicleStatus) => {
    switch (status) {
      case 'available':
        return 'success' as const;
      case 'dispatched':
        return 'info' as const;
      case 'in-transit':
        return 'purple' as const;
      case 'maintenance':
        return 'warning' as const;
      default:
        return 'neutral' as const;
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
      pageTitle="Vehicles"
      pageDescription="Fleet readiness — monitor deployed units, payload capacity, and fuel telemetry"
      badgeCounts={badgeCounts}
      onAuthChanged={() => void refresh()}
    >
      <SimulatedDataBanner
        source={data?.source}
        configured={data?.configured}
        context="Fleet callsigns, coordinates, payload capacities, and crew assignments are synthetic demonstration data."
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

      {/* Fleet Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <StatCard
          title="Total Fleet"
          value={fleetStats.totalVehicles}
          subtitle="Ground, air & marine units"
          status="info"
          icon={
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 17h8M8 17a2 2 0 11-4 0 2 2 0 014 0zm8 0a2 2 0 104 0 2 2 0 00-4 0zM4 17V9a2 2 0 012-2h7l4 4v6" />
            </svg>
          }
        />
        <StatCard
          title="Available Ready"
          value={fleetStats.availableVehicles}
          subtitle="Staged for immediate dispatch"
          status="normal"
          icon={
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          }
        />
        <StatCard
          title="Active Deployed"
          value={fleetStats.deployedVehicles}
          subtitle={`${fleetStats.utilizationPercent}% fleet utilization`}
          status="critical"
          icon={
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          }
        />
        <StatCard
          title="Maintenance"
          value={fleetStats.maintenanceVehicles}
          subtitle="Scheduled depot service"
          status="warning"
          icon={
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            </svg>
          }
        />
      </div>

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
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              placeholder="Search by callsign, unit code, operator, or sector..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search vehicles"
              className="w-full pl-9 pr-4 py-2.5 rounded-lg bg-slate-950/70 border border-slate-700/70 text-sm text-white placeholder-slate-500 focus:border-blue-500 transition-colors"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as VehicleStatus | 'all')}
            aria-label="Filter by vehicle status"
            className="px-3.5 py-2.5 rounded-lg bg-slate-950/70 border border-slate-700/70 text-sm text-white min-w-[165px]"
          >
            <option value="all">All Statuses</option>
            <option value="available">Available</option>
            <option value="dispatched">Dispatched</option>
            <option value="in-transit">In Transit</option>
            <option value="maintenance">Maintenance</option>
            <option value="offline">Offline</option>
          </select>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as Vehicle['type'] | 'all')}
            aria-label="Filter by vehicle type"
            className="px-3.5 py-2.5 rounded-lg bg-slate-950/70 border border-slate-700/70 text-sm text-white min-w-[165px]"
          >
            <option value="all">All Unit Types</option>
            <option value="truck">Trucks</option>
            <option value="ambulance">Ambulances</option>
            <option value="van">Command / Support Vans</option>
            <option value="helicopter">Helicopters</option>
            <option value="drone">Drones</option>
            <option value="boat">Rescue Boats</option>
          </select>
        </div>
      </div>

      {/* Vehicle Grid */}
      {loading && !data ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-56 rounded-xl skeleton" />
          ))}
        </div>
      ) : filteredVehicles.length === 0 ? (
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-12 text-center text-slate-400">
          {vehicles.length === 0
            ? 'No vehicles found in Supabase.'
            : 'No fleet units match your filters.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredVehicles.map((vehicle) => {
            const payloadPct =
              vehicle.capacity.weight > 0
                ? Math.min(
                    100,
                    Math.round((vehicle.currentLoad.weight / vehicle.capacity.weight) * 100)
                  )
                : 0;
            return (
              <article
                key={vehicle.id}
                className="rounded-xl border border-slate-800 bg-slate-900/65 p-5 card-hover flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="w-11 h-11 rounded-xl bg-slate-800/80 border border-slate-700/70 flex items-center justify-center text-xl flex-shrink-0"
                        aria-hidden="true"
                      >
                        {vehicleTypeIcons[vehicle.type]}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h2 className="text-base font-bold font-mono text-white truncate">
                            {vehicle.callsign}
                          </h2>
                          <span className="text-xs font-mono text-slate-500">
                            {vehicle.code ?? vehicle.id}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 capitalize">
                          {vehicle.type} · Max {vehicle.averageSpeed} km/h
                        </p>
                      </div>
                    </div>

                    <StatusBadge
                      label={vehicle.status.replace('-', ' ')}
                      tone={getStatusTone(vehicle.status)}
                      pulse={vehicle.status === 'in-transit' || vehicle.status === 'available'}
                    />
                  </div>

                  <p className="text-xs text-slate-300 mb-3 truncate">
                    <span className="text-slate-500">Location:</span>{' '}
                    {vehicle.location.address || `${vehicle.location.lat}, ${vehicle.location.lng}`}
                  </p>

                  {/* Telemetry Bars */}
                  <div className="space-y-2.5 p-3 rounded-lg bg-slate-950/60 border border-slate-800/80">
                    <div>
                      <div className="flex justify-between text-[11px] mb-1">
                        <span className="text-slate-400">Payload Utilization</span>
                        <span className="font-mono text-slate-200 tabular-nums">
                          {vehicle.currentLoad.weight.toLocaleString()} /{' '}
                          {vehicle.capacity.weight.toLocaleString()} kg ({payloadPct}%)
                        </span>
                      </div>
                      <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-blue-500 rounded-full transition-all duration-500"
                          style={{ width: `${payloadPct}%` }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-[11px] mb-1">
                        <span className="text-slate-400">Fuel / Battery Reserve</span>
                        <span
                          className={`font-mono tabular-nums ${
                            vehicle.fuelLevel < 55 ? 'text-amber-400' : 'text-emerald-400'
                          }`}
                        >
                          {vehicle.fuelLevel}%
                        </span>
                      </div>
                      <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${vehicle.fuelLevel}%`,
                            backgroundColor: vehicle.fuelLevel < 55 ? '#fbb315' : '#0aac23',
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Operator & Assignment */}
                <div className="pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="text-slate-300 font-medium truncate">{vehicle.driver.name}</p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {vehicle.driver.certification.length > 0
                        ? vehicle.driver.certification.join(' · ')
                        : 'Depot Maintenance'}
                    </p>
                  </div>
                  {vehicle.assignedEmergencyId ? (
                    <span className="px-2.5 py-1 rounded-md bg-red-500/15 border border-red-500/30 text-red-300 font-mono text-[11px]">
                      Assigned
                    </span>
                  ) : (
                    <span className="text-[11px] text-slate-500 font-mono">Unassigned</span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </DashboardLayout>
  );
}
