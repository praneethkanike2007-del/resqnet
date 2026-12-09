import {
  AgentRunRecord,
  ConsolidatedReliefPlan,
  Delivery,
  DeliveryStatus,
  DisasterAnalystOutput,
  Emergency,
  EmergencySeverity,
  EmergencyStatus,
  InventoryItem,
  LogisticsPlannerOutput,
  SafetyMonitorOutput,
  SupplyCategory,
  SupplyManagerOutput,
  SupplyRequest,
  Vehicle,
  VehicleStatus,
} from '@/types';
import { getSupabaseAdmin } from '@/lib/supabase/server';

interface EmergencyRow {
  id: string;
  code: string;
  title: string;
  description: string;
  severity: EmergencySeverity;
  status: EmergencyStatus;
  location_address: string;
  location_zone: string;
  location_lat: number;
  location_lng: number;
  affected_population: number;
  required_supplies: SupplyRequest[] | null;
  contact_name: string;
  contact_phone: string;
  contact_organization: string | null;
  assigned_vehicle_id: string | null;
  reported_at: string;
  dispatched_at: string | null;
  resolved_at: string | null;
}

interface InventoryRow {
  id: string;
  sku: string;
  category: SupplyCategory;
  name: string;
  description: string;
  quantity: number;
  unit: string;
  min_threshold: number;
  max_capacity: number;
  location: string;
  cost_per_unit: number;
  last_restocked: string;
  expiry_date: string | null;
}

interface VehicleRow {
  id: string;
  code: string;
  callsign: string;
  type: Vehicle['type'];
  status: VehicleStatus;
  capacity_weight_kg: number;
  capacity_volume_m3: number;
  capacity_passengers: number;
  current_load_weight_kg: number;
  current_load_volume_m3: number;
  location_lat: number;
  location_lng: number;
  location_address: string | null;
  assigned_emergency_id: string | null;
  driver_name: string;
  driver_contact: string;
  driver_certifications: string[] | null;
  fuel_level: number;
  average_speed_kmh: number;
  last_maintenance: string;
  next_maintenance: string;
}

interface ReliefAssignmentRow {
  id: string;
  code: string;
  emergency_id: string;
  vehicle_id: string | null;
  agent_run_id: string | null;
  status: DeliveryStatus;
  allocated_supplies: Array<{
    itemName?: string;
    item?: string;
    category?: SupplyCategory;
    quantity: number;
    unit: string;
    priority?: 'high' | 'medium' | 'low';
  }> | null;
  pickup_name: string;
  pickup_lat: number;
  pickup_lng: number;
  dropoff_name: string;
  dropoff_lat: number;
  dropoff_lng: number;
  suggested_route: string | null;
  distance_km: number;
  estimated_duration_min: number;
  actual_duration_min: number | null;
  scheduled_at: string;
  picked_up_at: string | null;
  delivered_at: string | null;
  eta: string;
  approved_by: string;
  notes: string | null;
}

interface AgentRunRow {
  id: string;
  emergency_id: string | null;
  model_name: string;
  status: 'completed' | 'failed' | 'approved';
  disaster_analyst_output: DisasterAnalystOutput | null;
  supply_manager_output: SupplyManagerOutput | null;
  logistics_planner_output: LogisticsPlannerOutput | null;
  safety_monitor_output: SafetyMonitorOutput | null;
  consolidated_plan: ConsolidatedReliefPlan | null;
  error_message: string | null;
  duration_ms: number | null;
  created_at: string;
}

function mapEmergency(row: EmergencyRow): Emergency {
  return {
    id: row.id,
    code: row.code,
    title: row.title,
    description: row.description,
    severity: row.severity,
    status: row.status,
    location: {
      lat: Number(row.location_lat),
      lng: Number(row.location_lng),
      address: row.location_address,
      zone: row.location_zone,
    },
    reportedAt: new Date(row.reported_at),
    dispatchedAt: row.dispatched_at ? new Date(row.dispatched_at) : undefined,
    resolvedAt: row.resolved_at ? new Date(row.resolved_at) : undefined,
    assignedVehicleId: row.assigned_vehicle_id ?? undefined,
    requiredSupplies: Array.isArray(row.required_supplies) ? row.required_supplies : [],
    affectedPopulation: Number(row.affected_population),
    contactInfo: {
      name: row.contact_name,
      phone: row.contact_phone,
      organization: row.contact_organization ?? undefined,
    },
  };
}

function mapInventory(row: InventoryRow): InventoryItem {
  return {
    id: row.id,
    sku: row.sku,
    category: row.category,
    name: row.name,
    description: row.description,
    quantity: Number(row.quantity),
    unit: row.unit,
    minThreshold: Number(row.min_threshold),
    maxCapacity: Number(row.max_capacity),
    location: row.location,
    costPerUnit: Number(row.cost_per_unit),
    lastRestocked: new Date(row.last_restocked),
    expiryDate: row.expiry_date ? new Date(row.expiry_date) : undefined,
  };
}

function mapVehicle(row: VehicleRow): Vehicle {
  return {
    id: row.id,
    code: row.code,
    callsign: row.callsign,
    type: row.type,
    status: row.status,
    capacity: {
      weight: Number(row.capacity_weight_kg),
      volume: Number(row.capacity_volume_m3),
      passengers: Number(row.capacity_passengers),
    },
    currentLoad: {
      weight: Number(row.current_load_weight_kg),
      volume: Number(row.current_load_volume_m3),
    },
    location: {
      lat: Number(row.location_lat),
      lng: Number(row.location_lng),
      address: row.location_address ?? undefined,
    },
    assignedEmergencyId: row.assigned_emergency_id ?? undefined,
    driver: {
      name: row.driver_name,
      contact: row.driver_contact,
      certification: Array.isArray(row.driver_certifications) ? row.driver_certifications : [],
    },
    lastMaintenance: new Date(row.last_maintenance),
    nextMaintenance: new Date(row.next_maintenance),
    fuelLevel: Number(row.fuel_level),
    averageSpeed: Number(row.average_speed_kmh),
  };
}

function mapDelivery(row: ReliefAssignmentRow): Delivery {
  const supplies: SupplyRequest[] = Array.isArray(row.allocated_supplies)
    ? row.allocated_supplies.map((s) => ({
        category: s.category ?? 'equipment',
        item: s.itemName ?? s.item ?? 'Relief Supply',
        quantity: Number(s.quantity),
        unit: s.unit ?? 'units',
        priority: s.priority ?? 'high',
      }))
    : [];

  return {
    id: row.id,
    code: row.code,
    emergencyId: row.emergency_id,
    vehicleId: row.vehicle_id ?? 'UNASSIGNED',
    agentRunId: row.agent_run_id ?? undefined,
    status: row.status,
    supplies,
    pickupLocation: {
      lat: Number(row.pickup_lat),
      lng: Number(row.pickup_lng),
      name: row.pickup_name,
    },
    dropoffLocation: {
      lat: Number(row.dropoff_lat),
      lng: Number(row.dropoff_lng),
      name: row.dropoff_name,
    },
    suggestedRoute: row.suggested_route ?? undefined,
    scheduledAt: new Date(row.scheduled_at),
    pickedUpAt: row.picked_up_at ? new Date(row.picked_up_at) : undefined,
    deliveredAt: row.delivered_at ? new Date(row.delivered_at) : undefined,
    eta: new Date(row.eta),
    distance: Number(row.distance_km),
    estimatedDuration: Number(row.estimated_duration_min),
    actualDuration: row.actual_duration_min ? Number(row.actual_duration_min) : undefined,
    approvedBy: row.approved_by,
    notes: row.notes ?? undefined,
  };
}

function mapAgentRun(row: AgentRunRow): AgentRunRecord {
  return {
    id: row.id,
    emergencyId: row.emergency_id,
    modelName: row.model_name,
    status: row.status,
    disasterAnalystOutput: row.disaster_analyst_output,
    supplyManagerOutput: row.supply_manager_output,
    logisticsPlannerOutput: row.logistics_planner_output,
    safetyMonitorOutput: row.safety_monitor_output,
    consolidatedPlan: row.consolidated_plan,
    errorMessage: row.error_message,
    durationMs: row.duration_ms,
    createdAt: row.created_at,
  };
}

function throwDbError(
  context: string,
  error: { code?: string; message?: string; hint?: string },
  status?: number
): never {
  const parts = [
    error.code ? `[${error.code}]` : null,
    status && status >= 400 ? `(HTTP ${status})` : null,
    error.message || (status === 401 ? 'Unauthorized / Invalid API key' : 'Database query failed'),
    error.hint ? `(${error.hint})` : null,
  ].filter(Boolean);
  throw new Error(`${context}: ${parts.join(' ')}`);
}

export async function fetchEmergenciesFromDb(): Promise<Emergency[]> {
  const supabase = getSupabaseAdmin();
  const { data, error, status } = await supabase
    .from('emergency_requests')
    .select('*')
    .order('reported_at', { ascending: false });

  if (error) throwDbError('Failed to fetch emergencies', error, status);
  return ((data ?? []) as EmergencyRow[]).map(mapEmergency);
}

export async function fetchEmergencyByIdFromDb(id: string): Promise<Emergency | null> {
  const supabase = getSupabaseAdmin();
  const { data, error, status } = await supabase
    .from('emergency_requests')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) throwDbError('Failed to fetch emergency', error, status);
  return data ? mapEmergency(data as EmergencyRow) : null;
}

export async function fetchInventoryFromDb(): Promise<InventoryItem[]> {
  const supabase = getSupabaseAdmin();
  const { data, error, status } = await supabase
    .from('inventory_items')
    .select('*')
    .order('category', { ascending: true })
    .order('name', { ascending: true });

  if (error) throwDbError('Failed to fetch inventory', error, status);
  return ((data ?? []) as InventoryRow[]).map(mapInventory);
}

export async function fetchVehiclesFromDb(): Promise<Vehicle[]> {
  const supabase = getSupabaseAdmin();
  const { data, error, status } = await supabase
    .from('vehicles')
    .select('*')
    .order('code', { ascending: true });

  if (error) throwDbError('Failed to fetch vehicles', error, status);
  return ((data ?? []) as VehicleRow[]).map(mapVehicle);
}

export async function fetchDeliveriesFromDb(): Promise<Delivery[]> {
  const supabase = getSupabaseAdmin();
  const { data, error, status } = await supabase
    .from('relief_assignments')
    .select('*')
    .order('scheduled_at', { ascending: false });

  if (error) throwDbError('Failed to fetch relief assignments', error, status);
  return ((data ?? []) as ReliefAssignmentRow[]).map(mapDelivery);
}

export async function fetchAgentRunsFromDb(limit = 20): Promise<AgentRunRecord[]> {
  const supabase = getSupabaseAdmin();
  const { data, error, status } = await supabase
    .from('agent_runs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) throwDbError('Failed to fetch agent runs', error, status);
  return ((data ?? []) as AgentRunRow[]).map(mapAgentRun);
}

export async function createEmergencyInDb(input: {
  title: string;
  description: string;
  severity: EmergencySeverity;
  locationAddress: string;
  locationZone: string;
  locationLat: number;
  locationLng: number;
  affectedPopulation: number;
  requiredSupplies: SupplyRequest[];
  contactName: string;
  contactPhone: string;
  contactOrganization?: string;
}): Promise<Emergency> {
  const supabase = getSupabaseAdmin();
  const code = `EMR-${new Date().getUTCFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

  const { data, error } = await supabase
    .from('emergency_requests')
    .insert({
      code,
      title: input.title,
      description: input.description,
      severity: input.severity,
      status: 'pending',
      location_address: input.locationAddress,
      location_zone: input.locationZone,
      location_lat: input.locationLat,
      location_lng: input.locationLng,
      affected_population: input.affectedPopulation,
      required_supplies: input.requiredSupplies,
      contact_name: input.contactName,
      contact_phone: input.contactPhone,
      contact_organization: input.contactOrganization ?? null,
    })
    .select('*')
    .single();

  if (error) throw new Error(`Failed to create emergency request: ${error.message}`);
  return mapEmergency(data as EmergencyRow);
}

export async function updateInventoryQuantityInDb(input: {
  id: string;
  quantity: number;
}): Promise<InventoryItem> {
  const supabase = getSupabaseAdmin();
  const { data: existing, error: fetchErr } = await supabase
    .from('inventory_items')
    .select('id, max_capacity, quantity')
    .eq('id', input.id)
    .maybeSingle();

  if (fetchErr) throw new Error(`Failed to inspect inventory item: ${fetchErr.message}`);
  if (!existing) throw new Error('Inventory item not found.');

  if (input.quantity > existing.max_capacity) {
    throw new Error(
      `Requested quantity (${input.quantity}) exceeds warehouse max capacity (${existing.max_capacity}).`
    );
  }

  const updatePayload: Record<string, unknown> = {
    quantity: input.quantity,
  };
  if (input.quantity > existing.quantity) {
    updatePayload.last_restocked = new Date().toISOString();
  }

  const { data, error } = await supabase
    .from('inventory_items')
    .update(updatePayload)
    .eq('id', input.id)
    .select('*')
    .single();

  if (error) throw new Error(`Failed to update inventory item: ${error.message}`);
  return mapInventory(data as InventoryRow);
}

export async function saveAgentRunInDb(input: {
  emergencyId: string | null;
  modelName: string;
  status: 'completed' | 'failed' | 'approved';
  disasterAnalystOutput?: DisasterAnalystOutput | null;
  supplyManagerOutput?: SupplyManagerOutput | null;
  logisticsPlannerOutput?: LogisticsPlannerOutput | null;
  safetyMonitorOutput?: SafetyMonitorOutput | null;
  consolidatedPlan?: ConsolidatedReliefPlan | null;
  errorMessage?: string | null;
  durationMs?: number | null;
}): Promise<AgentRunRecord> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('agent_runs')
    .insert({
      emergency_id: input.emergencyId,
      model_name: input.modelName,
      status: input.status,
      disaster_analyst_output: input.disasterAnalystOutput ?? null,
      supply_manager_output: input.supplyManagerOutput ?? null,
      logistics_planner_output: input.logisticsPlannerOutput ?? null,
      safety_monitor_output: input.safetyMonitorOutput ?? null,
      consolidated_plan: input.consolidatedPlan ?? null,
      error_message: input.errorMessage ?? null,
      duration_ms: input.durationMs ?? null,
    })
    .select('*')
    .single();

  if (error) throw new Error(`Failed to save AI agent run: ${error.message}`);
  return mapAgentRun(data as AgentRunRow);
}

export async function saveApprovedReliefAssignmentInDb(input: {
  emergencyId: string;
  vehicleId: string | null;
  agentRunId?: string | null;
  allocations: Array<{
    inventoryItemId: string;
    quantity: number;
  }>;
  pickupName: string;
  pickupLat?: number;
  pickupLng?: number;
  suggestedRoute?: string;
  distanceKm: number;
  estimatedDurationMin: number;
  approvedBy?: string;
  notes?: string;
}): Promise<Delivery> {
  const supabase = getSupabaseAdmin();

  if (!Array.isArray(input.allocations) || input.allocations.length === 0) {
    throw new Error('VALIDATION: At least one supply allocation is required.');
  }

  for (const alloc of input.allocations) {
    if (!Number.isInteger(alloc.quantity) || alloc.quantity <= 0) {
      throw new Error('VALIDATION: Allocated quantities must be positive integers.');
    }
  }

  const { data, error, status } = await supabase.rpc('approve_relief_assignment', {
    p_emergency_id: input.emergencyId,
    p_vehicle_id: input.vehicleId ?? null,
    p_agent_run_id: input.agentRunId ?? null,
    p_allocations: input.allocations,
    p_pickup_name: input.pickupName || 'Central Warehouse Depot',
    p_pickup_lat: input.pickupLat ?? 37.7599,
    p_pickup_lng: input.pickupLng ?? -122.3894,
    p_suggested_route: input.suggestedRoute ?? null,
    p_distance_km: Math.max(0, input.distanceKm),
    p_estimated_duration_min: Math.max(1, Math.round(input.estimatedDurationMin)),
    p_approved_by: input.approvedBy?.trim() || 'Command Operator',
    p_notes:
      input.notes ?? 'Approved via ResQNet AI Coordination Workflow (Simulated Logistics)',
  });

  if (error) {
    if (
      error.code === 'PGRST202' ||
      error.message.includes('Could not find the function public.approve_relief_assignment')
    ) {
      throw new Error(
        'Atomic RPC function approve_relief_assignment is missing. Run resqnet-ai/supabase/migrations/002_atomic_relief_assignment.sql in the Supabase SQL Editor.'
      );
    }
    throwDbError('Atomic relief assignment failed', error, status);
  }

  if (!data) {
    throw new Error('Atomic relief assignment returned no record.');
  }

  return mapDelivery(data as ReliefAssignmentRow);
}
