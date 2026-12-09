'use client';

import React, { useState } from 'react';
import { Emergency, EmergencySeverity, SupplyCategory } from '@/types';

interface EmergencyFormModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (emergency: Emergency) => void;
}

const ZONE_COORDS: Record<string, { lat: number; lng: number }> = {
  'Zone Alpha - Downtown': { lat: 37.7749, lng: -122.4194 },
  'Zone Bravo - Industrial': { lat: 37.7349, lng: -122.3894 },
  'Zone Charlie - Western': { lat: 37.7549, lng: -122.4394 },
  'Zone Delta - Southern': { lat: 37.7149, lng: -122.4794 },
  'Zone Echo - Medical': { lat: 37.7699, lng: -122.4594 },
};

export function EmergencyFormModal({ open, onClose, onCreated }: EmergencyFormModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [severity, setSeverity] = useState<EmergencySeverity>('serious');
  const [locationAddress, setLocationAddress] = useState('');
  const [locationZone, setLocationZone] = useState('Zone Alpha - Downtown');
  const [affectedPopulation, setAffectedPopulation] = useState('40');
  const [supplyCategory, setSupplyCategory] = useState<SupplyCategory>('medical');
  const [supplyItem, setSupplyItem] = useState('Trauma Kit (Advanced)');
  const [supplyQuantity, setSupplyQuantity] = useState('8');
  const [supplyUnit, setSupplyUnit] = useState('kits');
  const [contactName, setContactName] = useState('Dispatch Coordinator');
  const [contactPhone, setContactPhone] = useState('+1-415-555-0190');
  const [contactOrganization, setContactOrganization] = useState('ResQNet Field Ops');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const coords = ZONE_COORDS[locationZone] ?? { lat: 37.7749, lng: -122.4194 };

    try {
      const res = await fetch('/api/emergencies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          description,
          severity,
          locationAddress,
          locationZone,
          locationLat: coords.lat,
          locationLng: coords.lng,
          affectedPopulation: Math.max(1, parseInt(affectedPopulation, 10) || 1),
          requiredSupplies: supplyItem.trim()
            ? [
                {
                  category: supplyCategory,
                  item: supplyItem.trim(),
                  quantity: Math.max(1, parseInt(supplyQuantity, 10) || 1),
                  unit: supplyUnit.trim() || 'units',
                  priority: severity === 'critical' ? 'high' : 'medium',
                },
              ]
            : [],
          contactName,
          contactPhone,
          contactOrganization,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to submit emergency request.');
      }

      const created: Emergency = {
        ...data.emergency,
        reportedAt: new Date(data.emergency.reportedAt),
      };

      onCreated(created);
      setTitle('');
      setDescription('');
      setLocationAddress('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create emergency request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-emergency-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl overflow-hidden animate-slide-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h2 id="create-emergency-title" className="text-base font-semibold text-white">
              Submit Emergency Request
            </h2>
            <p className="text-xs text-slate-400">
              Persists a simulated incident to Supabase for AI Swarm coordination
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
            aria-label="Close emergency form"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {error && (
            <div className="p-3 rounded-lg bg-red-950/60 border border-red-500/40 text-xs sm:text-sm text-red-200">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Incident Title *
            </label>
            <input
              required
              minLength={3}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Coastal substation transformer fire"
              className="w-full px-3.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Situation Description *
            </label>
            <textarea
              required
              minLength={5}
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe hazards, casualties, structural damage, and urgent constraints..."
              className="w-full px-3.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Severity *</label>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value as EmergencySeverity)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white"
              >
                <option value="critical">Critical</option>
                <option value="serious">Serious</option>
                <option value="warning">Warning</option>
                <option value="info">Info</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Operational Zone *
              </label>
              <select
                value={locationZone}
                onChange={(e) => setLocationZone(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white"
              >
                {Object.keys(ZONE_COORDS).map((z) => (
                  <option key={z} value={z}>
                    {z}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Affected Pop. *
              </label>
              <input
                type="number"
                min={1}
                required
                value={affectedPopulation}
                onChange={(e) => setAffectedPopulation(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Location Address *
            </label>
            <input
              required
              minLength={3}
              value={locationAddress}
              onChange={(e) => setLocationAddress(e.target.value)}
              placeholder="e.g., 750 Howard St, San Francisco, CA 94103"
              className="w-full px-3.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white"
            />
          </div>

          {/* Primary Requested Supply */}
          <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Primary Requested Supply
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
              <select
                value={supplyCategory}
                onChange={(e) => setSupplyCategory(e.target.value as SupplyCategory)}
                className="px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
              >
                <option value="medical">Medical</option>
                <option value="equipment">Equipment</option>
                <option value="water">Water</option>
                <option value="food">Food</option>
                <option value="shelter">Shelter</option>
                <option value="fuel">Fuel</option>
                <option value="communication">Communication</option>
              </select>
              <input
                value={supplyItem}
                onChange={(e) => setSupplyItem(e.target.value)}
                placeholder="Item name"
                className="sm:col-span-2 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
              />
              <div className="flex gap-1.5">
                <input
                  type="number"
                  min={1}
                  value={supplyQuantity}
                  onChange={(e) => setSupplyQuantity(e.target.value)}
                  className="w-16 px-2 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white font-mono"
                />
                <input
                  value={supplyUnit}
                  onChange={(e) => setSupplyUnit(e.target.value)}
                  placeholder="unit"
                  className="w-full px-2 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Contact Name</label>
              <input
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Contact Phone</label>
              <input
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Agency</label>
              <input
                value={contactOrganization}
                onChange={(e) => setContactOrganization(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
              />
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm text-slate-200 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-sm font-medium text-white disabled:opacity-50"
            >
              {submitting ? 'Saving to Supabase...' : 'Submit Emergency Request'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
