import {
  DisasterAnalystOutput,
  Emergency,
  InventoryItem,
  LogisticsPlannerOutput,
  SafetyMonitorOutput,
  SupplyManagerOutput,
  Vehicle,
} from '@/types';
import { generateStructuredJson } from '@/lib/ai/gemini-client';
import {
  validateDisasterAnalystOutput,
  validateLogisticsPlannerOutput,
  validateSafetyMonitorOutput,
  validateSupplyManagerOutput,
} from '@/lib/ai/validators';

if (typeof window !== 'undefined') {
  throw new Error('SECURITY VIOLATION: src/lib/ai/agents.ts must only run on the server.');
}

const DISASTER_ANALYST_SCHEMA = {
  type: 'object',
  properties: {
    incidentClassification: { type: 'string' },
    severityAssessment: { type: 'string', enum: ['critical', 'serious', 'warning', 'info'] },
    priorityLevel: {
      type: 'string',
      enum: ['P1-Immediate', 'P2-Urgent', 'P3-Standard', 'P4-Advisory'],
    },
    requiredSupplies: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          category: {
            type: 'string',
            enum: ['medical', 'food', 'water', 'shelter', 'equipment', 'fuel', 'communication'],
          },
          item: { type: 'string' },
          quantity: { type: 'integer', minimum: 1 },
          unit: { type: 'string' },
          priority: { type: 'string', enum: ['high', 'medium', 'low'] },
        },
        required: ['category', 'item', 'quantity', 'unit', 'priority'],
      },
    },
    immediateRecommendations: {
      type: 'array',
      items: { type: 'string' },
      minItems: 2,
    },
  },
  required: [
    'incidentClassification',
    'severityAssessment',
    'priorityLevel',
    'requiredSupplies',
    'immediateRecommendations',
  ],
};

const SUPPLY_MANAGER_SCHEMA = {
  type: 'object',
  properties: {
    requiredSuppliesSummary: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          item: { type: 'string' },
          requestedQuantity: { type: 'integer', minimum: 0 },
          unit: { type: 'string' },
        },
        required: ['item', 'requestedQuantity', 'unit'],
      },
    },
    recommendedAllocation: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          inventoryItemId: { type: 'string' },
          sku: { type: 'string' },
          itemName: { type: 'string' },
          quantityToAllocate: { type: 'integer', minimum: 1 },
          unit: { type: 'string' },
          warehouseLocation: { type: 'string' },
        },
        required: ['inventoryItemId', 'sku', 'itemName', 'quantityToAllocate', 'unit', 'warehouseLocation'],
      },
    },
    shortages: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          item: { type: 'string' },
          requestedQuantity: { type: 'integer', minimum: 0 },
          availableQuantity: { type: 'integer', minimum: 0 },
          deficit: { type: 'integer', minimum: 0 },
          unit: { type: 'string' },
        },
        required: ['item', 'requestedQuantity', 'availableQuantity', 'deficit', 'unit'],
      },
    },
    warehouseSelection: { type: 'string' },
  },
  required: ['requiredSuppliesSummary', 'recommendedAllocation', 'shortages', 'warehouseSelection'],
};

const LOGISTICS_PLANNER_SCHEMA = {
  type: 'object',
  properties: {
    recommendedVehicle: {
      type: ['object', 'null'],
      properties: {
        vehicleId: { type: 'string' },
        callsign: { type: 'string' },
        type: { type: 'string' },
        capacityWeightKg: { type: 'integer' },
        estimatedPayloadKg: { type: 'integer' },
      },
      required: ['vehicleId', 'callsign', 'type', 'capacityWeightKg', 'estimatedPayloadKg'],
    },
    vehicleCapacityCheck: {
      type: 'object',
      properties: {
        status: { type: 'string', enum: ['pass', 'warning', 'fail'] },
        weightUtilizationPercent: { type: 'integer', minimum: 0, maximum: 100 },
        notes: { type: 'string' },
      },
      required: ['status', 'weightUtilizationPercent', 'notes'],
    },
    deliveryPlan: { type: 'string' },
    suggestedRoute: { type: 'string' },
    estimatedDurationMinutes: { type: 'integer', minimum: 1 },
    estimatedDistanceKm: { type: 'number', minimum: 0.5 },
  },
  required: [
    'recommendedVehicle',
    'vehicleCapacityCheck',
    'deliveryPlan',
    'suggestedRoute',
    'estimatedDurationMinutes',
    'estimatedDistanceKm',
  ],
};

const SAFETY_MONITOR_SCHEMA = {
  type: 'object',
  properties: {
    safetyConcerns: { type: 'array', items: { type: 'string' } },
    resourceConflicts: { type: 'array', items: { type: 'string' } },
    capacityViolations: { type: 'array', items: { type: 'string' } },
    missingInformation: { type: 'array', items: { type: 'string' } },
    riskWarnings: { type: 'array', items: { type: 'string' } },
    overallRiskLevel: { type: 'string', enum: ['high', 'medium', 'low'] },
    approvalGateRequired: { type: 'boolean' },
  },
  required: [
    'safetyConcerns',
    'resourceConflicts',
    'capacityViolations',
    'missingInformation',
    'riskWarnings',
    'overallRiskLevel',
    'approvalGateRequired',
  ],
};

export async function runDisasterAnalystAgent(
  emergency: Emergency
): Promise<DisasterAnalystOutput> {
  const prompt = `Analyze this simulated hackathon emergency request and classify incident type, severity, priority, required supplies, and immediate recommendations.

Emergency Details:
- Code/ID: ${emergency.code ?? emergency.id}
- Title: ${emergency.title}
- Description: ${emergency.description}
- Reported Severity: ${emergency.severity}
- Location: ${emergency.location.address} (${emergency.location.zone}) [lat=${emergency.location.lat}, lng=${emergency.location.lng}]
- Affected Population: ${emergency.affectedPopulation}
- Initial Requested Supplies: ${JSON.stringify(emergency.requiredSupplies)}
`;

  const raw = await generateStructuredJson<unknown>({
    agentName: 'Agent 1 — Disaster Analyst',
    systemInstruction:
      'You are Disaster Analyst in ResQNet AI (a hackathon simulation). Output concise, realistic triage classification and supply requirements in strict JSON.',
    prompt,
    responseJsonSchema: DISASTER_ANALYST_SCHEMA,
  });

  return validateDisasterAnalystOutput(raw);
}

export async function runSupplyManagerAgent(params: {
  emergency: Emergency;
  analystOutput: DisasterAnalystOutput;
  inventory: InventoryItem[];
}): Promise<{ output: SupplyManagerOutput; guardWarnings: string[] }> {
  const inventorySnapshot = params.inventory.map((i) => ({
    inventoryItemId: i.id,
    sku: i.sku ?? i.id,
    name: i.name,
    category: i.category,
    availableQuantity: i.quantity,
    unit: i.unit,
    minThreshold: i.minThreshold,
    warehouseLocation: i.location,
  }));

  const prompt = `Match the emergency supply requirements against available warehouse inventory.
STRICT RULE: NEVER allocate more stock than availableQuantity for any inventory item. Only recommend items that exist in the inventory snapshot below using exact inventoryItemId and sku. If stock is insufficient or missing, record it under shortages.

Emergency: ${params.emergency.title} (${params.emergency.location.zone})
Emergency Existing Requests: ${JSON.stringify(params.emergency.requiredSupplies)}
Disaster Analyst Required Supplies: ${JSON.stringify(params.analystOutput.requiredSupplies)}

Available Warehouse Inventory:
${JSON.stringify(inventorySnapshot)}
`;

  const raw = await generateStructuredJson<unknown>({
    agentName: 'Agent 2 — Supply Manager',
    systemInstruction:
      'You are Supply Manager in ResQNet AI. Allocate supplies strictly within available stock limits. Never fabricate stock or exceed availableQuantity.',
    prompt,
    responseJsonSchema: SUPPLY_MANAGER_SCHEMA,
  });

  return validateSupplyManagerOutput(raw, params.inventory);
}

export async function runLogisticsPlannerAgent(params: {
  emergency: Emergency;
  analystOutput: DisasterAnalystOutput;
  vehicles: Vehicle[];
}): Promise<{ output: LogisticsPlannerOutput; guardWarnings: string[] }> {
  const availableFleet = params.vehicles.map((v) => ({
    vehicleId: v.id,
    code: v.code ?? v.id,
    callsign: v.callsign,
    type: v.type,
    status: v.status,
    capacityWeightKg: v.capacity.weight,
    capacityVolumeM3: v.capacity.volume,
    currentLocation: v.location.address ?? `${v.location.lat}, ${v.location.lng}`,
    fuelLevel: v.fuelLevel,
    averageSpeedKmh: v.averageSpeed,
  }));

  const prompt = `Select the best AVAILABLE vehicle (status === "available") to transport relief supplies to the incident location.
Clearly mark suggestedRoute as a SIMULATED ESTIMATE (not live GPS navigation) and provide realistic estimatedDurationMinutes and estimatedDistanceKm.
If no vehicle is available, set recommendedVehicle to null and vehicleCapacityCheck.status to "fail".

Emergency Location: ${params.emergency.location.address} (${params.emergency.location.zone}) [lat=${params.emergency.location.lat}, lng=${params.emergency.location.lng}]
Required Supplies Estimate: ${JSON.stringify(params.analystOutput.requiredSupplies)}

Fleet Telemetry:
${JSON.stringify(availableFleet)}
`;

  const raw = await generateStructuredJson<unknown>({
    agentName: 'Agent 3 — Logistics Planner',
    systemInstruction:
      'You are Logistics Planner in ResQNet AI. Recommend only vehicles with status "available" and respect capacityWeightKg. Clearly label route and ETA as simulated estimates.',
    prompt,
    responseJsonSchema: LOGISTICS_PLANNER_SCHEMA,
  });

  return validateLogisticsPlannerOutput(raw, params.vehicles);
}

export async function runSafetyMonitorAgent(params: {
  emergency: Emergency;
  analystOutput: DisasterAnalystOutput;
  supplyOutput: SupplyManagerOutput;
  logisticsOutput: LogisticsPlannerOutput;
}): Promise<SafetyMonitorOutput> {
  const prompt = `Audit the proposed emergency relief allocation and logistics plan for safety concerns, resource conflicts, capacity violations, missing information, and operational risk warnings.

Emergency: ${JSON.stringify({
    title: params.emergency.title,
    description: params.emergency.description,
    severity: params.emergency.severity,
    affectedPopulation: params.emergency.affectedPopulation,
    location: params.emergency.location,
  })}

Disaster Analyst Plan: ${JSON.stringify(params.analystOutput)}
Supply Manager Allocation: ${JSON.stringify(params.supplyOutput)}
Logistics Planner Plan: ${JSON.stringify(params.logisticsOutput)}
`;

  const raw = await generateStructuredJson<unknown>({
    agentName: 'Agent 4 — Safety Monitor',
    systemInstruction:
      'You are Safety Monitor in ResQNet AI. Critically inspect proposed plans for hazards, stock depletion risks, vehicle capacity violations, missing field info, and require human approval.',
    prompt,
    responseJsonSchema: SAFETY_MONITOR_SCHEMA,
  });

  return validateSafetyMonitorOutput(raw);
}
