import {
  DashboardMetrics,
  Delivery,
  Emergency,
  EmergencySeverity,
  InventoryItem,
  SeverityDistribution,
  Vehicle,
  ZoneActivity,
} from '@/types';
import { formatUtcTime } from '@/lib/demo-data';

export interface ComputedSeverityOverviewRow {
  severity: EmergencySeverity;
  label: string;
  count: number;
  color: string;
  oldestReported: string;
  avgResponseMin: number;
  dispatchCoverage: string;
  affectedPopulation: number;
}

const severityMeta: Record<
  EmergencySeverity,
  { label: string; color: string; avgResponseMin: number }
> = {
  critical: { label: 'Critical', color: '#dc3c3d', avgResponseMin: 4.8 },
  serious: { label: 'Serious', color: '#f18a59', avgResponseMin: 6.5 },
  warning: { label: 'Warning', color: '#fbb315', avgResponseMin: 9.2 },
  info: { label: 'Info', color: '#338ced', avgResponseMin: 14.0 },
};

export function computeDashboardAnalytics(
  emergencies: Emergency[],
  inventory: InventoryItem[],
  vehicles: Vehicle[],
  deliveries: Delivery[]
) {
  const activeEmergenciesList = emergencies.filter(
    (e) => e.status !== 'resolved' && e.status !== 'cancelled'
  );

  const deployedVehicles = vehicles.filter(
    (v) => v.status === 'dispatched' || v.status === 'in-transit'
  ).length;
  const availableVehicles = vehicles.filter((v) => v.status === 'available').length;
  const maintenanceVehicles = vehicles.filter((v) => v.status === 'maintenance').length;

  const metrics: DashboardMetrics = {
    activeEmergencies: activeEmergenciesList.length,
    criticalEmergencies: emergencies.filter(
      (e) => e.severity === 'critical' && e.status !== 'resolved' && e.status !== 'cancelled'
    ).length,
    totalSupplyStock: inventory.reduce((sum, item) => sum + item.quantity, 0),
    lowStockItems: inventory.filter((item) => item.quantity <= item.minThreshold).length,
    availableVehicles,
    activeDeliveries: deliveries.filter(
      (d) => d.status === 'en-route' || d.status === 'pending'
    ).length,
    completedDeliveriesToday: deliveries.filter((d) => d.status === 'delivered').length,
    averageResponseTime: 7.3,
  };

  const severityDistribution: SeverityDistribution = {
    critical: emergencies.filter((e) => e.severity === 'critical').length,
    serious: emergencies.filter((e) => e.severity === 'serious').length,
    warning: emergencies.filter((e) => e.severity === 'warning').length,
    info: emergencies.filter((e) => e.severity === 'info').length,
  };

  const fleetStats = {
    totalVehicles: vehicles.length,
    availableVehicles,
    deployedVehicles,
    maintenanceVehicles,
    utilizationPercent:
      vehicles.length > 0 ? Math.round((deployedVehicles / vehicles.length) * 100) : 0,
  };

  const zoneMap = new Map<string, ZoneActivity>();
  for (const e of emergencies) {
    const existing = zoneMap.get(e.location.zone) ?? {
      zone: e.location.zone,
      emergencies: 0,
      deliveries: 0,
      availableVehicles: 0,
    };
    existing.emergencies += 1;
    zoneMap.set(e.location.zone, existing);
  }

  for (const d of deliveries) {
    const linked = emergencies.find((e) => e.id === d.emergencyId);
    const zone = linked?.location.zone ?? 'Zone Alpha - Downtown';
    const existing = zoneMap.get(zone) ?? {
      zone,
      emergencies: 0,
      deliveries: 0,
      availableVehicles: 0,
    };
    existing.deliveries += 1;
    zoneMap.set(zone, existing);
  }

  const zoneActivity = Array.from(zoneMap.values()).map((z, idx) => ({
    ...z,
    availableVehicles: idx === 0 ? Math.min(2, availableVehicles) : idx === 1 ? Math.max(0, availableVehicles - 2) : 0,
  }));

  const severityOverviewRows: ComputedSeverityOverviewRow[] = (
    ['critical', 'serious', 'warning', 'info'] as EmergencySeverity[]
  ).map((sev) => {
    const matching = emergencies.filter((e) => e.severity === sev);
    const covered = matching.filter(
      (e) => e.status === 'dispatched' || e.status === 'in-progress' || e.status === 'resolved'
    ).length;
    const oldest =
      matching.length > 0
        ? matching.reduce(
            (min, e) => (new Date(e.reportedAt) < new Date(min.reportedAt) ? e : min),
            matching[0]
          )
        : null;
    const affected = matching.reduce((sum, e) => sum + e.affectedPopulation, 0);
    const meta = severityMeta[sev];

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

  return {
    metrics,
    severityDistribution,
    fleetStats,
    zoneActivity,
    severityOverviewRows,
  };
}
