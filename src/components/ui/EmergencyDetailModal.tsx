'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { Emergency, Vehicle } from '@/types';
import {
  formatUtcDateTime,
  formatUtcTime,
  severityLabels,
  statusLabels,
} from '@/lib/demo-data';
import { StatusBadge } from '@/components/ui/StatusBadge';

interface EmergencyDetailModalProps {
  emergency: Emergency | null;
  vehicles?: Vehicle[];
  onClose: () => void;
}

export function EmergencyDetailModal({
  emergency,
  vehicles = [],
  onClose,
}: EmergencyDetailModalProps) {
  useEffect(() => {
    if (!emergency) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [emergency, onClose]);

  if (!emergency) return null;

  const assignedVehicle = emergency.assignedVehicleId
    ? vehicles.find((v) => v.id === emergency.assignedVehicleId)
    : undefined;

  const severityTone =
    emergency.severity === 'critical'
      ? 'critical'
      : emergency.severity === 'serious'
      ? 'serious'
      : emergency.severity === 'warning'
      ? 'warning'
      : 'info';

  const statusTone =
    emergency.status === 'resolved'
      ? 'success'
      : emergency.status === 'in-progress'
      ? 'purple'
      : emergency.status === 'dispatched'
      ? 'info'
      : emergency.status === 'cancelled'
      ? 'critical'
      : 'neutral';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="emergency-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl border border-slate-700/70 bg-slate-900 shadow-2xl overflow-hidden animate-slide-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-start justify-between gap-4 bg-slate-900/95">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className="text-xs font-mono text-slate-400">
                {emergency.code ?? emergency.id}
              </span>
              <StatusBadge
                label={severityLabels[emergency.severity]}
                tone={severityTone}
                pulse={emergency.severity === 'critical'}
              />
              <StatusBadge label={statusLabels[emergency.status]} tone={statusTone} />
            </div>
            <h2 id="emergency-modal-title" className="text-lg font-semibold text-white">
              {emergency.title}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            aria-label="Close incident details"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          <p className="text-sm text-slate-300 leading-relaxed">{emergency.description}</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-800/50 border border-slate-700/50">
              <p className="text-[11px] uppercase tracking-wider text-slate-500 mb-1">
                Location &amp; Zone
              </p>
              <p className="text-sm font-medium text-white">{emergency.location.address}</p>
              <p className="text-xs text-slate-400 mt-1">
                {emergency.location.zone} · ({emergency.location.lat.toFixed(4)},{' '}
                {emergency.location.lng.toFixed(4)})
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-800/50 border border-slate-700/50">
              <p className="text-[11px] uppercase tracking-wider text-slate-500 mb-1">
                Timeline &amp; Impact
              </p>
              <p className="text-sm font-medium text-white font-mono tabular-nums">
                Reported: {formatUtcDateTime(emergency.reportedAt)}
              </p>
              <p className="text-xs text-slate-400 mt-1">
                {emergency.dispatchedAt
                  ? `Dispatched: ${formatUtcTime(emergency.dispatchedAt)}`
                  : 'Awaiting dispatch'}{' '}
                ·{' '}
                <span className="text-amber-300 font-medium">
                  {emergency.affectedPopulation.toLocaleString()} affected
                </span>
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-800/50 border border-slate-700/50">
              <p className="text-[11px] uppercase tracking-wider text-slate-500 mb-1">
                Field Contact
              </p>
              <p className="text-sm font-medium text-white">{emergency.contactInfo.name}</p>
              <p className="text-xs text-slate-400 mt-1">
                {emergency.contactInfo.organization || 'Emergency Ops'} ·{' '}
                {emergency.contactInfo.phone}
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-800/50 border border-slate-700/50">
              <p className="text-[11px] uppercase tracking-wider text-slate-500 mb-1">
                Assigned Unit
              </p>
              {assignedVehicle ? (
                <>
                  <p className="text-sm font-medium text-blue-300 font-mono">
                    {assignedVehicle.callsign} ({assignedVehicle.code ?? assignedVehicle.id})
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    Driver: {assignedVehicle.driver.name} · Fuel {assignedVehicle.fuelLevel}%
                  </p>
                </>
              ) : (
                <p className="text-sm text-amber-300">No unit assigned yet</p>
              )}
            </div>
          </div>

          {/* Required Supplies */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
              Required Supply Manifest ({emergency.requiredSupplies.length})
            </h3>
            {emergency.requiredSupplies.length === 0 ? (
              <p className="text-xs text-slate-500">
                No supplies specified yet. AI Swarm can estimate requirements.
              </p>
            ) : (
              <div className="rounded-xl border border-slate-800 divide-y divide-slate-800/80 bg-slate-950/50">
                {emergency.requiredSupplies.map((supply, idx) => (
                  <div
                    key={idx}
                    className="px-4 py-2.5 flex items-center justify-between gap-3 text-sm"
                  >
                    <div>
                      <span className="text-white font-medium">{supply.item}</span>
                      <span className="ml-2 text-xs uppercase text-slate-500">
                        {supply.category}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-slate-200 tabular-nums">
                        {supply.quantity} {supply.unit}
                      </span>
                      <StatusBadge
                        label={supply.priority}
                        tone={
                          supply.priority === 'high'
                            ? 'critical'
                            : supply.priority === 'medium'
                            ? 'warning'
                            : 'info'
                        }
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-slate-800 bg-slate-900/95 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-slate-500">
            Simulated record — AI recommends, human operator approves
          </span>
          <div className="flex items-center gap-2">
            <Link
              href={`/ai-coordination?emergencyId=${encodeURIComponent(emergency.id)}`}
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs sm:text-sm font-medium text-white transition-colors"
            >
              Generate AI Relief Plan
            </Link>
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs sm:text-sm font-medium text-white transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
