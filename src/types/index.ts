/**
 * ResQNet AI - Type Definitions
 * Core data models for the emergency response & supply chain logistics system
 */

export type EmergencySeverity = 'critical' | 'serious' | 'warning' | 'info';
export type EmergencyStatus = 'pending' | 'dispatched' | 'in-progress' | 'resolved' | 'cancelled';
export type VehicleStatus = 'available' | 'dispatched' | 'in-transit' | 'maintenance' | 'offline';
export type DeliveryStatus = 'pending' | 'en-route' | 'delivered' | 'failed';
export type SupplyCategory =
  | 'medical'
  | 'food'
  | 'water'
  | 'shelter'
  | 'equipment'
  | 'fuel'
  | 'communication';

export interface SupplyRequest {
  category: SupplyCategory;
  item: string;
  quantity: number;
  unit: string;
  priority: 'high' | 'medium' | 'low';
}

export interface Emergency {
  id: string;
  code?: string;
  title: string;
  description: string;
  severity: EmergencySeverity;
  status: EmergencyStatus;
  location: {
    lat: number;
    lng: number;
    address: string;
    zone: string;
  };
  reportedAt: Date;
  dispatchedAt?: Date;
  resolvedAt?: Date;
  assignedVehicleId?: string;
  requiredSupplies: SupplyRequest[];
  affectedPopulation: number;
  contactInfo: {
    name: string;
    phone: string;
    organization?: string;
  };
}

export interface InventoryItem {
  id: string;
  sku?: string;
  category: SupplyCategory;
  name: string;
  description: string;
  quantity: number;
  unit: string;
  minThreshold: number;
  maxCapacity: number;
  location: string;
  lastRestocked: Date;
  expiryDate?: Date;
  costPerUnit: number;
}

export interface Vehicle {
  id: string;
  code?: string;
  callsign: string;
  type: 'ambulance' | 'truck' | 'van' | 'helicopter' | 'drone' | 'boat';
  status: VehicleStatus;
  capacity: {
    weight: number; // kg
    volume: number; // m³
    passengers: number;
  };
  currentLoad: {
    weight: number;
    volume: number;
  };
  location: {
    lat: number;
    lng: number;
    address?: string;
  };
  assignedEmergencyId?: string;
  driver: {
    name: string;
    contact: string;
    certification: string[];
  };
  lastMaintenance: Date;
  nextMaintenance: Date;
  fuelLevel: number; // percentage
  averageSpeed: number; // km/h
}

export interface Delivery {
  id: string;
  code?: string;
  emergencyId: string;
  vehicleId: string;
  agentRunId?: string;
  status: DeliveryStatus;
  supplies: SupplyRequest[];
  pickupLocation: {
    lat: number;
    lng: number;
    name: string;
  };
  dropoffLocation: {
    lat: number;
    lng: number;
    name: string;
  };
  suggestedRoute?: string;
  scheduledAt: Date;
  pickedUpAt?: Date;
  deliveredAt?: Date;
  eta: Date;
  distance: number; // km
  estimatedDuration: number; // minutes
  actualDuration?: number;
  approvedBy?: string;
  notes?: string;
}

export interface DashboardMetrics {
  activeEmergencies: number;
  criticalEmergencies: number;
  totalSupplyStock: number;
  lowStockItems: number;
  availableVehicles: number;
  activeDeliveries: number;
  completedDeliveriesToday: number;
  averageResponseTime: number; // minutes
}

export interface SeverityDistribution {
  critical: number;
  serious: number;
  warning: number;
  info: number;
}

export interface ZoneActivity {
  zone: string;
  emergencies: number;
  deliveries: number;
  availableVehicles: number;
}

export interface TimeSeriesData {
  timestamp: Date;
  value: number;
  label?: string;
}

export type SwarmAgentStatus = 'standby' | 'simulating' | 'coordinating';

export interface SwarmAgentNode {
  id: string;
  name: string;
  role: string;
  status: SwarmAgentStatus;
  latencyMs: number;
  tasksProcessed: number;
  confidence: number;
  currentObjective: string;
}

export interface CoordinationLog {
  id: string;
  timestamp: string;
  agent: string;
  action: string;
  targetId: string;
  rationale: string;
  priority: 'high' | 'medium' | 'low';
}

// ============================================================================
// PHASE 2 + 3: GEMINI AI SWARM & SUPABASE COORDINATION TYPES
// ============================================================================

export interface DisasterAnalystOutput {
  incidentClassification: string;
  severityAssessment: EmergencySeverity;
  priorityLevel: 'P1-Immediate' | 'P2-Urgent' | 'P3-Standard' | 'P4-Advisory';
  requiredSupplies: SupplyRequest[];
  immediateRecommendations: string[];
}

export interface SupplyAllocationProposal {
  inventoryItemId: string;
  sku: string;
  itemName: string;
  quantityToAllocate: number;
  availableQuantity: number;
  unit: string;
  warehouseLocation: string;
}

export interface SupplyShortage {
  item: string;
  requestedQuantity: number;
  availableQuantity: number;
  deficit: number;
  unit: string;
}

export interface SupplyManagerOutput {
  requiredSuppliesSummary: Array<{
    item: string;
    requestedQuantity: number;
    unit: string;
  }>;
  availableQuantities: Array<{
    inventoryItemId: string;
    sku: string;
    itemName: string;
    availableQuantity: number;
    unit: string;
    warehouseLocation: string;
  }>;
  recommendedAllocation: SupplyAllocationProposal[];
  shortages: SupplyShortage[];
  warehouseSelection: string;
}

export interface LogisticsPlannerOutput {
  recommendedVehicle: {
    vehicleId: string;
    callsign: string;
    type: string;
    capacityWeightKg: number;
    estimatedPayloadKg: number;
  } | null;
  vehicleCapacityCheck: {
    status: 'pass' | 'warning' | 'fail';
    weightUtilizationPercent: number;
    notes: string;
  };
  deliveryPlan: string;
  suggestedRoute: string;
  estimatedDurationMinutes: number;
  estimatedDistanceKm: number;
  simulationDisclaimer: string;
}

export interface SafetyMonitorOutput {
  safetyConcerns: string[];
  resourceConflicts: string[];
  capacityViolations: string[];
  missingInformation: string[];
  riskWarnings: string[];
  overallRiskLevel: 'high' | 'medium' | 'low';
  approvalGateRequired: boolean;
}

export interface ConsolidatedReliefPlan {
  summary: string;
  priorityLevel: string;
  recommendedAction: string;
  contradictionsDetected: string[];
  requiresHumanApproval: true;
  recommendedVehicleId: string | null;
  recommendedVehicleCallsign: string | null;
  pickupWarehouse: string;
  suggestedRoute: string;
  estimatedDurationMinutes: number;
  estimatedDistanceKm: number;
  proposedAllocations: SupplyAllocationProposal[];
  disclaimer: string;
}

export interface AgentRunRecord {
  id: string;
  emergencyId: string | null;
  modelName: string;
  status: 'completed' | 'failed' | 'approved';
  disasterAnalystOutput: DisasterAnalystOutput | null;
  supplyManagerOutput: SupplyManagerOutput | null;
  logisticsPlannerOutput: LogisticsPlannerOutput | null;
  safetyMonitorOutput: SafetyMonitorOutput | null;
  consolidatedPlan: ConsolidatedReliefPlan | null;
  errorMessage?: string | null;
  durationMs?: number | null;
  createdAt: string;
}

export interface DashboardPayload {
  source: 'supabase' | 'simulated-fallback';
  configured: boolean;
  authenticated?: boolean;
  authConfigured?: boolean;
  operatorName?: string | null;
  error?: string;
  emergencies: Emergency[];
  inventory: InventoryItem[];
  vehicles: Vehicle[];
  deliveries: Delivery[];
  agentRuns: AgentRunRecord[];
  metrics: DashboardMetrics;
  severityDistribution: SeverityDistribution;
  fleetStats: {
    totalVehicles: number;
    availableVehicles: number;
    deployedVehicles: number;
    maintenanceVehicles: number;
    utilizationPercent: number;
  };
  zoneActivity: ZoneActivity[];
}
