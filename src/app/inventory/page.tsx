'use client';

import React, { useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { SimulatedDataBanner } from '@/components/ui/SimulatedDataBanner';
import { StatCard } from '@/components/ui/StatCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { categoryIcons } from '@/lib/demo-data';
import { useDashboardData } from '@/lib/use-dashboard-data';
import { InventoryItem, SupplyCategory } from '@/types';

export default function InventoryPage() {
  const { data, loading, error, refresh } = useDashboardData();
  const [filterCategory, setFilterCategory] = useState<SupplyCategory | 'all'>('all');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [newQuantity, setNewQuantity] = useState('');
  const [saving, setSaving] = useState(false);
  const [actionMessage, setActionMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  const inventory = data?.inventory ?? [];

  const filteredInventory = inventory.filter((item) => {
    const matchesCategory = filterCategory === 'all' || item.category === filterCategory;
    const matchesLowStock = !lowStockOnly || item.quantity <= item.minThreshold;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      item.name.toLowerCase().includes(q) ||
      (item.sku ?? item.id).toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.location.toLowerCase().includes(q);
    return matchesCategory && matchesLowStock && matchesSearch;
  });

  const lowStockItems = inventory.filter((item) => item.quantity <= item.minThreshold);
  const totalUnits = inventory.reduce((sum, i) => sum + i.quantity, 0);
  const totalValue = inventory.reduce((sum, i) => sum + i.quantity * i.costPerUnit, 0);

  const categories: { value: SupplyCategory | 'all'; label: string; icon: string }[] = [
    { value: 'all', label: 'All Categories', icon: '📦' },
    { value: 'medical', label: 'Medical', icon: '🏥' },
    { value: 'food', label: 'Food', icon: '🍱' },
    { value: 'water', label: 'Water', icon: '💧' },
    { value: 'shelter', label: 'Shelter', icon: '🏠' },
    { value: 'equipment', label: 'Equipment', icon: '🔧' },
    { value: 'fuel', label: 'Fuel', icon: '⛽' },
    { value: 'communication', label: 'Communication', icon: '📡' },
  ];

  const getStockStatus = (item: InventoryItem) => {
    if (item.quantity <= item.minThreshold) return { label: 'Low Stock', tone: 'critical' as const };
    if (item.quantity >= item.maxCapacity * 0.85)
      return { label: 'Optimal', tone: 'success' as const };
    return { label: 'Nominal', tone: 'info' as const };
  };

  const getStockPercent = (item: InventoryItem) => {
    return item.maxCapacity > 0
      ? Math.min(100, Math.round((item.quantity / item.maxCapacity) * 100))
      : 0;
  };

  const handleSaveQuantity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    setSaving(true);
    setActionMessage(null);

    try {
      const qty = parseInt(newQuantity, 10);
      const res = await fetch('/api/inventory', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: editingItem.id, quantity: qty }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Failed to update inventory quantity.');
      }

      setActionMessage({
        type: 'ok',
        text: `Updated ${editingItem.name} stock to ${qty} ${editingItem.unit} in Supabase.`,
      });
      setEditingItem(null);
      await refresh();
    } catch (err) {
      setActionMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'Inventory update failed.',
      });
    } finally {
      setSaving(false);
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
      pageTitle="Inventory"
      pageDescription="Supply chain logistics — track stock levels, thresholds, and warehouse bays"
      badgeCounts={badgeCounts}
      onAuthChanged={() => void refresh()}
    >
      <SimulatedDataBanner
        source={data?.source}
        configured={data?.configured}
        context="Warehouse stock quantities and valuations represent controlled hackathon simulation data."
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

      {actionMessage && (
        <div
          className={`mb-4 px-4 py-3 rounded-xl border text-xs sm:text-sm animate-slide-in ${
            actionMessage.type === 'ok'
              ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'
              : 'bg-red-950/60 border-red-500/40 text-red-200'
          }`}
        >
          {actionMessage.text}
        </div>
      )}

      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <StatCard
          title="Tracked SKUs"
          value={inventory.length}
          subtitle="Across 7 relief categories"
          status="info"
          icon={
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
            </svg>
          }
        />
        <StatCard
          title="Low Stock Alerts"
          value={lowStockItems.length}
          subtitle={lowStockItems.length > 0 ? 'At or below safety floor' : 'All items above floor'}
          status={lowStockItems.length > 0 ? 'critical' : 'normal'}
          icon={
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          }
        />
        <StatCard
          title="Total Stock Units"
          value={totalUnits.toLocaleString()}
          subtitle="Combined relief inventory"
          status="normal"
          icon={
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          }
        />
        <StatCard
          title="Est. Stock Value"
          value={`$${Math.round(totalValue).toLocaleString()}`}
          subtitle="Simulated valuation"
          status="warning"
          icon={
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          }
        />
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 mb-6 space-y-3">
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
              placeholder="Search items, SKUs, or warehouse bays..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search inventory"
              className="w-full pl-9 pr-4 py-2.5 rounded-lg bg-slate-950/70 border border-slate-700/70 text-sm text-white placeholder-slate-500 focus:border-blue-500 transition-colors"
            />
          </div>
          <button
            type="button"
            onClick={() => setLowStockOnly((prev) => !prev)}
            className={`px-4 py-2.5 rounded-lg border text-xs sm:text-sm font-medium transition-colors ${
              lowStockOnly
                ? 'bg-red-500/20 border-red-500/50 text-red-300'
                : 'bg-slate-950/70 border-slate-700/70 text-slate-300 hover:text-white'
            }`}
          >
            Low Stock Only ({lowStockItems.length})
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat.value}
              type="button"
              onClick={() => setFilterCategory(cat.value)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                filterCategory === cat.value
                  ? 'bg-blue-500/20 border-blue-500/50 text-blue-300'
                  : 'bg-slate-950/50 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              <span className="mr-1.5" aria-hidden="true">{cat.icon}</span>
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Inventory Table */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/60 overflow-hidden">
        {loading && !data ? (
          <div className="p-6 space-y-3">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-14 rounded-lg skeleton" />
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Category</th>
                  <th>Qty</th>
                  <th>Status</th>
                  <th className="min-w-[140px]">Capacity Fill</th>
                  <th>Min / Max</th>
                  <th>Warehouse Bay</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredInventory.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-5 py-12 text-center text-slate-400">
                      {inventory.length === 0
                        ? 'No inventory items found in Supabase.'
                        : 'No inventory items match your filters.'}
                    </td>
                  </tr>
                ) : (
                  filteredInventory.map((item) => {
                    const status = getStockStatus(item);
                    const percent = getStockPercent(item);
                    return (
                      <tr key={item.id}>
                        <td>
                          <div className="flex items-center gap-3">
                            <span className="text-xl" aria-hidden="true">
                              {categoryIcons[item.category]}
                            </span>
                            <div className="min-w-0">
                              <p className="font-medium text-white">{item.name}</p>
                              <p className="text-xs text-slate-400 truncate max-w-xs">
                                {item.sku ?? item.id} · {item.description}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-medium bg-slate-800/70 border border-slate-700/60 text-slate-300 capitalize">
                            {item.category}
                          </span>
                        </td>
                        <td className="font-mono tabular-nums text-white whitespace-nowrap">
                          {item.quantity.toLocaleString()} {item.unit}
                        </td>
                        <td>
                          <StatusBadge label={status.label} tone={status.tone} />
                        </td>
                        <td>
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden">
                              <div
                                className="h-full rounded-full transition-all duration-500"
                                style={{
                                  width: `${percent}%`,
                                  backgroundColor:
                                    percent <= 25
                                      ? '#dc3c3d'
                                      : percent <= 50
                                      ? '#fbb315'
                                      : '#0aac23',
                                }}
                              />
                            </div>
                            <span className="text-xs font-mono text-slate-400 tabular-nums w-9 text-right">
                              {percent}%
                            </span>
                          </div>
                        </td>
                        <td className="text-xs text-slate-400 font-mono tabular-nums whitespace-nowrap">
                          {item.minThreshold} / {item.maxCapacity}
                        </td>
                        <td className="text-xs text-slate-300 whitespace-nowrap">{item.location}</td>
                        <td>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingItem(item);
                              setNewQuantity(String(item.quantity));
                            }}
                            className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-blue-600/30 border border-slate-700 hover:border-blue-500/40 text-xs font-medium text-slate-200 transition-colors"
                          >
                            Update Stock
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Update Stock Modal */}
      {editingItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in"
          role="dialog"
          aria-modal="true"
          onClick={() => setEditingItem(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl p-6 space-y-4 animate-slide-in"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-base font-semibold text-white">
              Update Stock: {editingItem.name}
            </h2>
            <p className="text-xs text-slate-400">
              Current: <span className="font-mono text-white">{editingItem.quantity}</span>{' '}
              {editingItem.unit} · Max capacity:{' '}
              <span className="font-mono text-white">{editingItem.maxCapacity}</span>
            </p>
            <form onSubmit={handleSaveQuantity} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  New Quantity ({editingItem.unit})
                </label>
                <input
                  type="number"
                  min={0}
                  max={editingItem.maxCapacity}
                  required
                  value={newQuantity}
                  onChange={(e) => setNewQuantity(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white font-mono"
                />
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs sm:text-sm text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs sm:text-sm font-medium text-white disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save to Supabase'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
