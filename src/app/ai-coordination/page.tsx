'use client';

import React, { Suspense, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { SimulatedDataBanner } from '@/components/ui/SimulatedDataBanner';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EmergencyFormModal } from '@/components/ui/EmergencyFormModal';
import { useDashboardData } from '@/lib/use-dashboard-data';
import { AgentRunRecord, SupplyAllocationProposal } from '@/types';
import { formatUtcDateTime } from '@/lib/demo-data';

export default function AICoordinationPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-950 text-slate-300 flex items-center justify-center text-sm">
          Loading AI Swarm Console...
        </div>
      }
    >
      <AICoordinationContent />
    </Suspense>
  );
}

function AICoordinationContent() {
  const searchParams = useSearchParams();
  const queryEmergencyId = searchParams.get('emergencyId') ?? '';
  const { data, loading, error: loadError, refresh } = useDashboardData();

  const [manualEmergencyId, setManualEmergencyId] = useState<string>('');
  const [runningAi, setRunningAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [activeRun, setActiveRun] = useState<AgentRunRecord | null>(null);
  const [reviewedAllocations, setReviewedAllocations] = useState<SupplyAllocationProposal[]>([]);
  const [reviewedVehicleId, setReviewedVehicleId] = useState<string>('');
  const [approving, setApproving] = useState(false);
  const [approvalResult, setApprovalResult] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [showEmergencyModal, setShowEmergencyModal] = useState(false);

  const emergencies = useMemo(() => data?.emergencies ?? [], [data?.emergencies]);
  const vehicles = useMemo(() => data?.vehicles ?? [], [data?.vehicles]);
  const availableVehicles = useMemo(
    () => vehicles.filter((v) => v.status === 'available'),
    [vehicles]
  );
  const agentRuns = data?.agentRuns ?? [];

  const selectedEmergencyId = useMemo(() => {
    if (emergencies.length === 0) return '';
    if (manualEmergencyId && emergencies.some((e) => e.id === manualEmergencyId)) {
      return manualEmergencyId;
    }
    if (queryEmergencyId && emergencies.some((e) => e.id === queryEmergencyId)) {
      return queryEmergencyId;
    }
    const preferred = emergencies.find((e) => e.status === 'pending') ?? emergencies[0];
    return preferred.id;
  }, [emergencies, manualEmergencyId, queryEmergencyId]);

  const selectedEmergency = emergencies.find((e) => e.id === selectedEmergencyId) ?? null;

  const hydrateReviewStateFromRun = (run: AgentRunRecord) => {
    setActiveRun(run);
    setReviewedAllocations(
      run.consolidatedPlan?.proposedAllocations
        ? run.consolidatedPlan.proposedAllocations.map((a) => ({ ...a }))
        : []
    );
    const recVehicleId = run.consolidatedPlan?.recommendedVehicleId ?? '';
    const isAvailable = availableVehicles.some((v) => v.id === recVehicleId);
    setReviewedVehicleId(isAvailable ? recVehicleId : availableVehicles[0]?.id ?? '');
  };

  const handleGeneratePlan = async () => {
    if (!selectedEmergencyId) return;
    setRunningAi(true);
    setAiError(null);
    setApprovalResult(null);

    try {
      const res = await fetch('/api/ai/coordinate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ emergencyId: selectedEmergencyId }),
      });
      const json = await res.json();

      if (!res.ok) {
        throw new Error(json.error || 'AI coordinator failed to generate a relief plan.');
      }

      const run = json.agentRun as AgentRunRecord;
      hydrateReviewStateFromRun(run);
      await refresh();
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Failed to run Gemini coordinator.');
      setActiveRun(null);
    } finally {
      setRunningAi(false);
    }
  };

  const handleAllocationQtyChange = (inventoryItemId: string, value: string) => {
    const parsed = Math.max(0, parseInt(value, 10) || 0);
    setReviewedAllocations((prev) =>
      prev.map((item) => {
        if (item.inventoryItemId !== inventoryItemId) return item;
        const clamped = Math.min(parsed, item.availableQuantity);
        return { ...item, quantityToAllocate: clamped };
      })
    );
  };

  const handleApproveAssignment = async () => {
    if (!activeRun || !activeRun.consolidatedPlan || !selectedEmergency) return;

    const nonZeroAllocations = reviewedAllocations
      .filter((a) => a.quantityToAllocate > 0)
      .map((a) => ({
        inventoryItemId: a.inventoryItemId,
        quantity: a.quantityToAllocate,
      }));

    if (nonZeroAllocations.length === 0) {
      setApprovalResult({
        type: 'err',
        text: 'Select at least 1 supply unit to allocate before approving this assignment.',
      });
      return;
    }

    setApproving(true);
    setApprovalResult(null);

    try {
      const res = await fetch('/api/assignments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          emergencyId: selectedEmergency.id,
          vehicleId: reviewedVehicleId || null,
          agentRunId: activeRun.id.startsWith('LOCAL-') ? null : activeRun.id,
          allocations: nonZeroAllocations,
          pickupName: activeRun.consolidatedPlan.pickupWarehouse || 'Central Warehouse Depot',
          suggestedRoute: activeRun.consolidatedPlan.suggestedRoute,
          distanceKm: activeRun.consolidatedPlan.estimatedDistanceKm,
          estimatedDurationMin: activeRun.consolidatedPlan.estimatedDurationMinutes,
          approvedBy: 'Command Operator',
          notes: `Approved AI Relief Plan (${activeRun.modelName})`,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Failed to save relief assignment.');
      }

      setApprovalResult({
        type: 'ok',
        text: `Approved assignment ${json.assignment.code ?? json.assignment.id} saved to Supabase and inventory updated.`,
      });
      setActiveRun((prev) => (prev ? { ...prev, status: 'approved' } : prev));
      await refresh();
    } catch (err) {
      setApprovalResult({
        type: 'err',
        text: err instanceof Error ? err.message : 'Approval failed.',
      });
    } finally {
      setApproving(false);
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
      pageTitle="AI Coordination"
      pageDescription="4-Agent Gemini Emergency Swarm — Disaster Analyst, Supply Manager, Logistics Planner & Safety Monitor"
      badgeCounts={badgeCounts}
      onAuthChanged={() => void refresh()}
      actions={
        <button
          type="button"
          onClick={() => setShowEmergencyModal(true)}
          className="px-3.5 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs sm:text-sm font-medium transition-colors flex items-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Submit Emergency
        </button>
      }
    >
      <SimulatedDataBanner
        source={data?.source}
        configured={data?.configured}
        context="Gemini AI agents run strictly server-side over synthetic demonstration scenarios. Human operator approval is required before saving assignments or modifying stock."
      />

      {data && data.authenticated === false && (
        <div className="mb-6 p-4 rounded-xl bg-amber-950/40 border border-amber-500/35 text-xs sm:text-sm text-amber-200">
          Operator sign-in is required to run the Gemini AI Coordinator, inspect AI run history, or approve relief assignments. Click <strong>Operator Sign-In</strong> in the top bar.
        </div>
      )}

      {loadError && (
        <div className="mb-6 p-4 rounded-xl bg-red-950/50 border border-red-500/40 flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm text-red-200">{loadError}</span>
          <button
            type="button"
            onClick={() => void refresh()}
            className="px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-xs font-medium text-white"
          >
            Retry
          </button>
        </div>
      )}

      {/* Control Panel: Select Emergency & Run Coordinator */}
      <div className="rounded-xl border border-blue-500/30 bg-gradient-to-br from-blue-950/35 via-slate-900/80 to-slate-900/80 p-5 mb-6">
        <div className="flex flex-col lg:flex-row lg:items-end gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-2">
              <StatusBadge label="Server-Side Gemini Swarm" tone="info" />
              <span className="text-xs font-mono text-slate-400">
                Human-in-the-Loop Dispatch Gate
              </span>
            </div>
            <label
              htmlFor="emergency-select"
              className="block text-xs font-medium text-slate-300 mb-1.5"
            >
              Select Emergency Request to Coordinate
            </label>
            <select
              id="emergency-select"
              value={selectedEmergencyId}
              onChange={(e) => {
                setManualEmergencyId(e.target.value);
                setAiError(null);
              }}
              disabled={loading || emergencies.length === 0}
              className="w-full px-3.5 py-2.5 rounded-lg bg-slate-950/80 border border-slate-700 text-sm text-white"
            >
              {emergencies.length === 0 ? (
                <option value="">No emergency requests found</option>
              ) : (
                emergencies.map((em) => (
                  <option key={em.id} value={em.id}>
                    [{em.severity.toUpperCase()}] {em.code ?? em.id} — {em.title} ({em.status})
                  </option>
                ))
              )}
            </select>
          </div>

          <button
            type="button"
            onClick={handleGeneratePlan}
            disabled={runningAi || !selectedEmergencyId}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white text-sm font-semibold shadow-lg shadow-blue-950/50 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 flex-shrink-0"
          >
            {runningAi ? (
              <>
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Coordinating 4 Agents...
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
                Generate AI Relief Plan
              </>
            )}
          </button>
        </div>

        {selectedEmergency && (
          <div className="mt-4 pt-4 border-t border-slate-800/80 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div>
              <span className="text-slate-500">Location:</span>{' '}
              <span className="text-slate-200">{selectedEmergency.location.address}</span>
            </div>
            <div>
              <span className="text-slate-500">Zone &amp; Impact:</span>{' '}
              <span className="text-slate-200">
                {selectedEmergency.location.zone} ·{' '}
                {selectedEmergency.affectedPopulation.toLocaleString()} affected
              </span>
            </div>
            <div>
              <span className="text-slate-500">Reported:</span>{' '}
              <span className="font-mono text-slate-300">
                {formatUtcDateTime(new Date(selectedEmergency.reportedAt))}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Explicit AI Failure Banner (never fabricate fallback AI results) */}
      {aiError && (
        <div
          role="alert"
          className="mb-6 p-4 rounded-xl bg-red-950/60 border border-red-500/40 text-sm text-red-200 space-y-1 animate-slide-in"
        >
          <p className="font-semibold text-red-300">AI Coordinator Error</p>
          <p>{aiError}</p>
        </div>
      )}

      {/* Active Run Results: 4 Specialized Agents + Consolidated Plan */}
      {activeRun && activeRun.status !== 'failed' && activeRun.consolidatedPlan && (
        <div className="space-y-6 mb-8 animate-slide-in">
          {/* 4 Agent Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Agent 1: Disaster Analyst */}
            {activeRun.disasterAnalystOutput && (
              <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-mono text-red-400 uppercase">Agent 1</span>
                    <h2 className="text-base font-semibold text-white">Disaster Analyst</h2>
                  </div>
                  <StatusBadge
                    label={activeRun.disasterAnalystOutput.priorityLevel}
                    tone={
                      activeRun.disasterAnalystOutput.severityAssessment === 'critical'
                        ? 'critical'
                        : 'warning'
                    }
                  />
                </div>
                <p className="text-sm text-slate-200 font-medium">
                  {activeRun.disasterAnalystOutput.incidentClassification}
                </p>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                    Estimated Required Supplies
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {activeRun.disasterAnalystOutput.requiredSupplies.map((s, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 rounded-md bg-slate-950 border border-slate-800 text-xs text-slate-200"
                      >
                        {s.item}:{' '}
                        <span className="font-mono text-blue-300">
                          {s.quantity} {s.unit}
                        </span>
                      </span>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                    Immediate Recommendations
                  </p>
                  <ul className="list-disc list-inside space-y-1 text-xs text-slate-300">
                    {activeRun.disasterAnalystOutput.immediateRecommendations.map((rec, i) => (
                      <li key={i}>{rec}</li>
                    ))}
                  </ul>
                </div>
              </section>
            )}

            {/* Agent 2: Supply Manager */}
            {activeRun.supplyManagerOutput && (
              <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-mono text-amber-400 uppercase">Agent 2</span>
                    <h2 className="text-base font-semibold text-white">Supply Manager</h2>
                  </div>
                  <StatusBadge
                    label={
                      activeRun.supplyManagerOutput.shortages.length > 0
                        ? `${activeRun.supplyManagerOutput.shortages.length} Shortage(s)`
                        : 'Stock Verified'
                    }
                    tone={activeRun.supplyManagerOutput.shortages.length > 0 ? 'warning' : 'success'}
                  />
                </div>
                <p className="text-xs text-slate-300">
                  <span className="text-slate-500">Primary Warehouse:</span>{' '}
                  {activeRun.supplyManagerOutput.warehouseSelection}
                </p>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
                    Recommended Allocation (Capped at Available Stock)
                  </p>
                  {activeRun.supplyManagerOutput.recommendedAllocation.length === 0 ? (
                    <p className="text-xs text-amber-300">No matching inventory items allocated.</p>
                  ) : (
                    <div className="space-y-1.5">
                      {activeRun.supplyManagerOutput.recommendedAllocation.map((a) => (
                        <div
                          key={a.inventoryItemId}
                          className="flex items-center justify-between text-xs px-3 py-2 rounded-lg bg-slate-950/70 border border-slate-800"
                        >
                          <span className="text-slate-200 font-medium">{a.itemName}</span>
                          <span className="font-mono text-emerald-300 tabular-nums">
                            {a.quantityToAllocate} / {a.availableQuantity} {a.unit}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                {activeRun.supplyManagerOutput.shortages.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-red-400 mb-1">
                      Identified Shortages
                    </p>
                    <ul className="space-y-1 text-xs text-red-200">
                      {activeRun.supplyManagerOutput.shortages.map((sh, i) => (
                        <li key={i}>
                          {sh.item}: deficit {sh.deficit} {sh.unit} (needed {sh.requestedQuantity}, avail{' '}
                          {sh.availableQuantity})
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </section>
            )}

            {/* Agent 3: Logistics Planner */}
            {activeRun.logisticsPlannerOutput && (
              <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-mono text-sky-400 uppercase">Agent 3</span>
                    <h2 className="text-base font-semibold text-white">Logistics Planner</h2>
                  </div>
                  <StatusBadge
                    label={`Capacity: ${activeRun.logisticsPlannerOutput.vehicleCapacityCheck.status}`}
                    tone={
                      activeRun.logisticsPlannerOutput.vehicleCapacityCheck.status === 'pass'
                        ? 'success'
                        : activeRun.logisticsPlannerOutput.vehicleCapacityCheck.status === 'warning'
                        ? 'warning'
                        : 'critical'
                    }
                  />
                </div>
                <div className="p-3 rounded-lg bg-slate-950/70 border border-slate-800 text-xs space-y-1">
                  <p className="text-slate-200 font-medium">
                    Recommended Unit:{' '}
                    <span className="font-mono text-blue-300">
                      {activeRun.logisticsPlannerOutput.recommendedVehicle
                        ? `${activeRun.logisticsPlannerOutput.recommendedVehicle.callsign} (${activeRun.logisticsPlannerOutput.recommendedVehicle.type})`
                        : 'None available'}
                    </span>
                  </p>
                  <p className="text-slate-400">
                    {activeRun.logisticsPlannerOutput.vehicleCapacityCheck.notes}
                  </p>
                </div>
                <p className="text-xs text-slate-300">
                  {activeRun.logisticsPlannerOutput.deliveryPlan}
                </p>
                <div className="p-3 rounded-lg bg-amber-950/30 border border-amber-500/25 text-xs space-y-1">
                  <p className="font-mono text-amber-200">
                    {activeRun.logisticsPlannerOutput.suggestedRoute}
                  </p>
                  <p className="text-slate-300 font-mono">
                    Simulated Est.: {activeRun.logisticsPlannerOutput.estimatedDistanceKm} km ·{' '}
                    {activeRun.logisticsPlannerOutput.estimatedDurationMinutes} min
                  </p>
                  <p className="text-[11px] text-amber-300/80">
                    {activeRun.logisticsPlannerOutput.simulationDisclaimer}
                  </p>
                </div>
              </section>
            )}

            {/* Agent 4: Safety Monitor */}
            {activeRun.safetyMonitorOutput && (
              <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-mono text-purple-400 uppercase">Agent 4</span>
                    <h2 className="text-base font-semibold text-white">Safety Monitor</h2>
                  </div>
                  <StatusBadge
                    label={`Risk: ${activeRun.safetyMonitorOutput.overallRiskLevel}`}
                    tone={
                      activeRun.safetyMonitorOutput.overallRiskLevel === 'high'
                        ? 'critical'
                        : activeRun.safetyMonitorOutput.overallRiskLevel === 'medium'
                        ? 'warning'
                        : 'success'
                    }
                  />
                </div>
                <div className="space-y-2 text-xs">
                  {activeRun.safetyMonitorOutput.safetyConcerns.length > 0 && (
                    <div>
                      <p className="font-semibold text-slate-400 uppercase">Safety Concerns</p>
                      <ul className="list-disc list-inside text-slate-300">
                        {activeRun.safetyMonitorOutput.safetyConcerns.map((c, i) => (
                          <li key={i}>{c}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {activeRun.safetyMonitorOutput.riskWarnings.length > 0 && (
                    <div>
                      <p className="font-semibold text-amber-400 uppercase">Risk Warnings</p>
                      <ul className="list-disc list-inside text-amber-200">
                        {activeRun.safetyMonitorOutput.riskWarnings.map((w, i) => (
                          <li key={i}>{w}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {activeRun.safetyMonitorOutput.missingInformation.length > 0 && (
                    <div>
                      <p className="font-semibold text-slate-400 uppercase">Missing Information</p>
                      <ul className="list-disc list-inside text-slate-300">
                        {activeRun.safetyMonitorOutput.missingInformation.map((m, i) => (
                          <li key={i}>{m}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </section>
            )}
          </div>

          {/* Consolidated Relief Plan + Human Approval Review */}
          <section className="rounded-xl border border-emerald-500/35 bg-slate-900/85 p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <StatusBadge
                    label={
                      activeRun.status === 'approved'
                        ? 'Approved & Saved'
                        : 'Consolidated Relief Plan'
                    }
                    tone={activeRun.status === 'approved' ? 'success' : 'info'}
                  />
                  <span className="text-xs font-mono text-slate-400">
                    Model: {activeRun.modelName}
                    {activeRun.durationMs ? ` · ${(activeRun.durationMs / 1000).toFixed(1)}s` : ''}
                  </span>
                </div>
                <h2 className="text-lg font-semibold text-white">
                  {activeRun.consolidatedPlan.summary}
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 mt-1">
                  {activeRun.consolidatedPlan.recommendedAction}
                </p>
              </div>
            </div>

            {activeRun.consolidatedPlan.contradictionsDetected.length > 0 && (
              <div className="p-3.5 rounded-xl bg-amber-950/40 border border-amber-500/35 text-xs text-amber-200 space-y-1">
                <p className="font-semibold text-amber-300 uppercase">
                  Coordinator Audit Flags ({activeRun.consolidatedPlan.contradictionsDetected.length})
                </p>
                <ul className="list-disc list-inside space-y-0.5">
                  {activeRun.consolidatedPlan.contradictionsDetected.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Operator Review: Vehicle & Stock Allocation */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="lg:col-span-2 space-y-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Review Proposed Supply Allocation (Inventory unchanged until approved)
                </h3>
                {reviewedAllocations.length === 0 ? (
                  <p className="text-xs text-amber-300">
                    No allocatable inventory items proposed in this run.
                  </p>
                ) : (
                  <div className="rounded-xl border border-slate-800 divide-y divide-slate-800 bg-slate-950/60">
                    {reviewedAllocations.map((alloc) => (
                      <div
                        key={alloc.inventoryItemId}
                        className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm"
                      >
                        <div className="min-w-0">
                          <p className="font-medium text-white">{alloc.itemName}</p>
                          <p className="text-xs text-slate-400">
                            {alloc.warehouseLocation} · Available: {alloc.availableQuantity}{' '}
                            {alloc.unit}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <label className="text-xs text-slate-400">Approve Qty:</label>
                          <input
                            type="number"
                            min={0}
                            max={alloc.availableQuantity}
                            disabled={activeRun.status === 'approved'}
                            value={alloc.quantityToAllocate}
                            onChange={(e) =>
                              handleAllocationQtyChange(alloc.inventoryItemId, e.target.value)
                            }
                            className="w-20 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white font-mono text-right"
                          />
                          <span className="text-xs text-slate-400">{alloc.unit}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Confirm Dispatch Unit
                </h3>
                <select
                  value={reviewedVehicleId}
                  disabled={activeRun.status === 'approved'}
                  onChange={(e) => setReviewedVehicleId(e.target.value)}
                  aria-label="Confirm vehicle for dispatch"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white"
                >
                  <option value="">No vehicle (supplies staging only)</option>
                  {availableVehicles.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.callsign} ({v.type} · {v.capacity.weight} kg max)
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-slate-400">
                  {activeRun.consolidatedPlan.disclaimer}
                </p>
              </div>
            </div>

            {approvalResult && (
              <div
                className={`p-3.5 rounded-xl border text-xs sm:text-sm ${
                  approvalResult.type === 'ok'
                    ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
                    : 'bg-red-950/50 border-red-500/40 text-red-200'
                }`}
              >
                {approvalResult.text}{' '}
                {approvalResult.type === 'ok' && (
                  <Link href="/deliveries" className="underline font-semibold ml-1">
                    View in Deliveries →
                  </Link>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={handleApproveAssignment}
                disabled={
                  approving ||
                  activeRun.status === 'approved' ||
                  reviewedAllocations.every((a) => a.quantityToAllocate === 0)
                }
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {activeRun.status === 'approved'
                  ? 'Assignment Saved to Supabase'
                  : approving
                  ? 'Saving Assignment...'
                  : 'Approve & Save Relief Assignment'}
              </button>
            </div>
          </section>
        </div>
      )}

      {/* Past Saved AI Runs from Supabase */}
      <section className="rounded-xl border border-slate-800 bg-slate-900/60 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-200">Recent AI Coordination Runs</h2>
            <p className="text-xs text-slate-500">
              Persisted in Supabase `agent_runs` table — click a completed run to review
            </p>
          </div>
          <span className="text-xs font-mono text-slate-400">{agentRuns.length} run(s)</span>
        </div>

        {agentRuns.length === 0 ? (
          <div className="p-10 text-center text-xs sm:text-sm text-slate-400">
            No AI coordination runs saved yet. Select an emergency above and click &ldquo;Generate AI Relief Plan&rdquo;.
          </div>
        ) : (
          <div className="divide-y divide-slate-800/80">
            {agentRuns.map((run) => {
              const linkedEmergency = emergencies.find((e) => e.id === run.emergencyId);
              return (
                <div
                  key={run.id}
                  className="p-4 sm:px-5 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-800/30 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <StatusBadge
                        label={run.status}
                        tone={
                          run.status === 'approved'
                            ? 'success'
                            : run.status === 'failed'
                            ? 'critical'
                            : 'info'
                        }
                      />
                      <span className="text-xs font-mono text-slate-400">{run.modelName}</span>
                      <span className="text-xs font-mono text-slate-500">
                        {formatUtcDateTime(new Date(run.createdAt))}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-white truncate">
                      {linkedEmergency?.title ?? run.consolidatedPlan?.summary ?? run.id}
                    </p>
                    {run.errorMessage && (
                      <p className="text-xs text-red-300 mt-0.5">{run.errorMessage}</p>
                    )}
                  </div>
                  {run.consolidatedPlan && (
                    <button
                      type="button"
                      onClick={() => hydrateReviewStateFromRun(run)}
                      className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-blue-600/30 border border-slate-700 text-xs font-medium text-slate-200 transition-colors"
                    >
                      Inspect Plan
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <EmergencyFormModal
        open={showEmergencyModal}
        onClose={() => setShowEmergencyModal(false)}
        onCreated={(created) => {
          void refresh();
          setManualEmergencyId(created.id);
        }}
      />
    </DashboardLayout>
  );
}
