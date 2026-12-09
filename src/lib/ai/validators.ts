import {
  DisasterAnalystOutput,
  EmergencySeverity,
  InventoryItem,
  LogisticsPlannerOutput,
  SafetyMonitorOutput,
  SupplyCategory,
  SupplyManagerOutput,
  Vehicle,
} from '@/types';

const VALID_SEVERITIES: EmergencySeverity[] = ['critical', 'serious', 'warning', 'info'];
const VALID_CATEGORIES: SupplyCategory[] = [
  'medical',
  'food',
  'water',
  'shelter',
  'equipment',
  'fuel',
  'communication',
];
const VALID_PRIORITIES = ['P1-Immediate', 'P2-Urgent', 'P3-Standard', 'P4-Advisory'] as const;

function asNonEmptyString(val: unknown, fallback = ''): string {
  return typeof val === 'string' && val.trim().length > 0 ? val.trim() : fallback;
}

function asStringArray(val: unknown): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .map((item) => item.trim());
}

function asNonNegativeInt(val: unknown, fallback = 0): number {
  const n = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(n) || n < 0) return fallback;
  return Math.round(n);
}

export function validateDisasterAnalystOutput(raw: unknown): DisasterAnalystOutput {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Disaster Analyst output is not a valid object.');
  }
  const obj = raw as Record<string, unknown>;

  const incidentClassification = asNonEmptyString(obj.incidentClassification);
  if (!incidentClassification) {
    throw new Error('Disaster Analyst output missing incidentClassification.');
  }

  const severity = VALID_SEVERITIES.includes(obj.severityAssessment as EmergencySeverity)
    ? (obj.severityAssessment as EmergencySeverity)
    : 'serious';

  const priorityLevel = VALID_PRIORITIES.includes(
    obj.priorityLevel as (typeof VALID_PRIORITIES)[number]
  )
    ? (obj.priorityLevel as DisasterAnalystOutput['priorityLevel'])
    : severity === 'critical'
    ? 'P1-Immediate'
    : 'P2-Urgent';

  const requiredSupplies = Array.isArray(obj.requiredSupplies)
    ? obj.requiredSupplies
        .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === 'object'))
        .map((s) => ({
          category: VALID_CATEGORIES.includes(s.category as SupplyCategory)
            ? (s.category as SupplyCategory)
            : 'equipment',
          item: asNonEmptyString(s.item, 'Emergency Relief Item'),
          quantity: Math.max(1, asNonNegativeInt(s.quantity, 1)),
          unit: asNonEmptyString(s.unit, 'units'),
          priority: (['high', 'medium', 'low'].includes(String(s.priority))
            ? s.priority
            : 'high') as 'high' | 'medium' | 'low',
        }))
    : [];

  const immediateRecommendations = asStringArray(obj.immediateRecommendations);
  if (immediateRecommendations.length === 0) {
    throw new Error('Disaster Analyst output missing immediateRecommendations.');
  }

  return {
    incidentClassification,
    severityAssessment: severity,
    priorityLevel,
    requiredSupplies,
    immediateRecommendations,
  };
}

export function validateSupplyManagerOutput(
  raw: unknown,
  inventory: InventoryItem[]
): { output: SupplyManagerOutput; guardWarnings: string[] } {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Supply Manager output is not a valid object.');
  }
  const obj = raw as Record<string, unknown>;
  const guardWarnings: string[] = [];

  const invById = new Map(inventory.map((item) => [item.id, item]));
  const invBySku = new Map(
    inventory.filter((i) => i.sku).map((item) => [item.sku!.toLowerCase(), item])
  );
  const invByName = new Map(inventory.map((item) => [item.name.toLowerCase(), item]));

  const resolveInventoryItem = (idVal: unknown, skuVal: unknown, nameVal: unknown) => {
    if (typeof idVal === 'string' && invById.has(idVal)) return invById.get(idVal);
    if (typeof skuVal === 'string' && invBySku.has(skuVal.toLowerCase())) {
      return invBySku.get(skuVal.toLowerCase());
    }
    if (typeof nameVal === 'string') {
      const exact = invByName.get(nameVal.toLowerCase());
      if (exact) return exact;
      const fuzzy = inventory.find((i) =>
        i.name.toLowerCase().includes(nameVal.toLowerCase()) ||
        nameVal.toLowerCase().includes(i.name.toLowerCase())
      );
      if (fuzzy) return fuzzy;
    }
    return undefined;
  };

  const requiredSuppliesSummary = Array.isArray(obj.requiredSuppliesSummary)
    ? obj.requiredSuppliesSummary
        .filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object'))
        .map((r) => ({
          item: asNonEmptyString(r.item, 'Supply Item'),
          requestedQuantity: Math.max(0, asNonNegativeInt(r.requestedQuantity, 0)),
          unit: asNonEmptyString(r.unit, 'units'),
        }))
    : [];

  const rawRecommended = Array.isArray(obj.recommendedAllocation) ? obj.recommendedAllocation : [];
  const recommendedAllocation: SupplyManagerOutput['recommendedAllocation'] = [];
  const seenIds = new Set<string>();

  for (const entry of rawRecommended) {
    if (!entry || typeof entry !== 'object') continue;
    const e = entry as Record<string, unknown>;
    const matched = resolveInventoryItem(e.inventoryItemId, e.sku, e.itemName);
    if (!matched) {
      guardWarnings.push(
        `Ignored unverified inventory reference "${asNonEmptyString(e.itemName, 'unknown')}" from Supply Manager.`
      );
      continue;
    }
    if (seenIds.has(matched.id)) continue;

    let qty = asNonNegativeInt(e.quantityToAllocate, 0);
    if (qty > matched.quantity) {
      guardWarnings.push(
        `Clamped ${matched.name} allocation from ${qty} to available stock (${matched.quantity} ${matched.unit}).`
      );
      qty = matched.quantity;
    }
    if (qty <= 0) continue;

    seenIds.add(matched.id);
    recommendedAllocation.push({
      inventoryItemId: matched.id,
      sku: matched.sku ?? matched.id,
      itemName: matched.name,
      quantityToAllocate: qty,
      availableQuantity: matched.quantity,
      unit: matched.unit,
      warehouseLocation: matched.location,
    });
  }

  const availableQuantities = inventory.slice(0, 12).map((item) => ({
    inventoryItemId: item.id,
    sku: item.sku ?? item.id,
    itemName: item.name,
    availableQuantity: item.quantity,
    unit: item.unit,
    warehouseLocation: item.location,
  }));

  const shortages = Array.isArray(obj.shortages)
    ? obj.shortages
        .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === 'object'))
        .map((s) => {
          const req = asNonNegativeInt(s.requestedQuantity, 0);
          const avail = asNonNegativeInt(s.availableQuantity, 0);
          return {
            item: asNonEmptyString(s.item, 'Unknown Item'),
            requestedQuantity: req,
            availableQuantity: avail,
            deficit: Math.max(0, asNonNegativeInt(s.deficit, Math.max(0, req - avail))),
            unit: asNonEmptyString(s.unit, 'units'),
          };
        })
    : [];

  const warehouseSelection = asNonEmptyString(
    obj.warehouseSelection,
    recommendedAllocation[0]?.warehouseLocation ?? 'Central Warehouse Depot'
  );

  return {
    output: {
      requiredSuppliesSummary,
      availableQuantities,
      recommendedAllocation,
      shortages,
      warehouseSelection,
    },
    guardWarnings,
  };
}

export function validateLogisticsPlannerOutput(
  raw: unknown,
  vehicles: Vehicle[]
): { output: LogisticsPlannerOutput; guardWarnings: string[] } {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Logistics Planner output is not a valid object.');
  }
  const obj = raw as Record<string, unknown>;
  const guardWarnings: string[] = [];

  let matchedVehicle: Vehicle | undefined;
  const rawRec = obj.recommendedVehicle;
  if (rawRec && typeof rawRec === 'object') {
    const rv = rawRec as Record<string, unknown>;
    const vId = asNonEmptyString(rv.vehicleId);
    const callsign = asNonEmptyString(rv.callsign);
    matchedVehicle =
      vehicles.find((v) => v.id === vId || v.code === vId) ??
      vehicles.find((v) => v.callsign.toLowerCase() === callsign.toLowerCase());
  }

  if (matchedVehicle && matchedVehicle.status !== 'available') {
    guardWarnings.push(
      `Logistics Planner proposed ${matchedVehicle.callsign} (${matchedVehicle.status}), which is not currently available.`
    );
  }

  const rawCheck =
    obj.vehicleCapacityCheck && typeof obj.vehicleCapacityCheck === 'object'
      ? (obj.vehicleCapacityCheck as Record<string, unknown>)
      : {};

  const estimatedPayloadKg =
    rawRec && typeof rawRec === 'object'
      ? asNonNegativeInt((rawRec as Record<string, unknown>).estimatedPayloadKg, 500)
      : 0;

  const capacityKg = matchedVehicle?.capacity.weight ?? 0;
  const computedUtil =
    capacityKg > 0 ? Math.round((estimatedPayloadKg / capacityKg) * 100) : 0;

  let checkStatus: 'pass' | 'warning' | 'fail' = ['pass', 'warning', 'fail'].includes(
    String(rawCheck.status)
  )
    ? (rawCheck.status as 'pass' | 'warning' | 'fail')
    : 'pass';

  if (matchedVehicle && estimatedPayloadKg > matchedVehicle.capacity.weight) {
    checkStatus = 'fail';
    guardWarnings.push(
      `Capacity violation: estimated payload (${estimatedPayloadKg} kg) exceeds ${matchedVehicle.callsign} limit (${matchedVehicle.capacity.weight} kg).`
    );
  }

  const deliveryPlan = asNonEmptyString(
    obj.deliveryPlan,
    'Simulated dispatch staging from warehouse depot to incident drop zone pending operator approval.'
  );
  const rawRoute = asNonEmptyString(
    obj.suggestedRoute,
    'Central Warehouse Depot -> Primary Arterial Corridor -> Incident Perimeter'
  );
  const suggestedRoute = rawRoute.toUpperCase().includes('SIMULATED')
    ? rawRoute
    : `SIMULATED ESTIMATE: ${rawRoute}`;

  const estimatedDurationMinutes = Math.max(
    1,
    asNonNegativeInt(obj.estimatedDurationMinutes, 18)
  );
  const estimatedDistanceKm = Math.max(
    0.5,
    Number(
      typeof obj.estimatedDistanceKm === 'number'
        ? obj.estimatedDistanceKm
        : Number(obj.estimatedDistanceKm) || 6.5
    )
  );

  return {
    output: {
      recommendedVehicle: matchedVehicle
        ? {
            vehicleId: matchedVehicle.id,
            callsign: matchedVehicle.callsign,
            type: matchedVehicle.type,
            capacityWeightKg: matchedVehicle.capacity.weight,
            estimatedPayloadKg,
          }
        : null,
      vehicleCapacityCheck: {
        status: checkStatus,
        weightUtilizationPercent: Math.min(100, Math.max(0, computedUtil)),
        notes: asNonEmptyString(
          rawCheck.notes,
          matchedVehicle
            ? `Checked against ${matchedVehicle.callsign} (${matchedVehicle.capacity.weight} kg max)`
            : 'No available vehicle matched.'
        ),
      },
      deliveryPlan,
      suggestedRoute,
      estimatedDurationMinutes,
      estimatedDistanceKm: Number(estimatedDistanceKm.toFixed(1)),
      simulationDisclaimer:
        'SIMULATED ESTIMATE ONLY — Routes and ETAs are synthetic planning approximations, not live GPS or real-world navigation.',
    },
    guardWarnings,
  };
}

export function validateSafetyMonitorOutput(raw: unknown): SafetyMonitorOutput {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Safety Monitor output is not a valid object.');
  }
  const obj = raw as Record<string, unknown>;

  const overallRiskLevel = ['high', 'medium', 'low'].includes(String(obj.overallRiskLevel))
    ? (obj.overallRiskLevel as 'high' | 'medium' | 'low')
    : 'medium';

  return {
    safetyConcerns: asStringArray(obj.safetyConcerns),
    resourceConflicts: asStringArray(obj.resourceConflicts),
    capacityViolations: asStringArray(obj.capacityViolations),
    missingInformation: asStringArray(obj.missingInformation),
    riskWarnings: asStringArray(obj.riskWarnings),
    overallRiskLevel,
    approvalGateRequired: true,
  };
}
