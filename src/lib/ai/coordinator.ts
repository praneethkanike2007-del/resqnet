import {
  AgentRunRecord,
  ConsolidatedReliefPlan,
  Emergency,
  InventoryItem,
  Vehicle,
} from '@/types';
import {
  runDisasterAnalystAgent,
  runLogisticsPlannerAgent,
  runSafetyMonitorAgent,
  runSupplyManagerAgent,
} from '@/lib/ai/agents';
import { getGeminiModelName } from '@/lib/ai/gemini-client';
import {
  fetchInventoryFromDb,
  fetchVehiclesFromDb,
  saveAgentRunInDb,
} from '@/lib/supabase/repository';
import { isSupabaseConfigured } from '@/lib/supabase/server';

if (typeof window !== 'undefined') {
  throw new Error(
    'SECURITY VIOLATION: src/lib/ai/coordinator.ts must only run on the server.'
  );
}

export interface CoordinationExecutionResult {
  agentRun: AgentRunRecord;
  guardWarnings: string[];
}

export async function runEmergencyCoordinator(params: {
  emergency: Emergency;
  inventory?: InventoryItem[];
  vehicles?: Vehicle[];
}): Promise<CoordinationExecutionResult> {
  const startTime = Date.now();
  const modelName = getGeminiModelName();
  const supabaseReady = isSupabaseConfigured();

  let inventory = params.inventory;
  let vehicles = params.vehicles;

  if (!inventory || !vehicles) {
    if (!supabaseReady) {
      throw new Error(
        'Supabase is not configured. Configure SUPABASE_URL and SUPABASE_SECRET_KEY before running coordination against live warehouse & fleet state.'
      );
    }
    const [dbInv, dbVeh] = await Promise.all([
      fetchInventoryFromDb(),
      fetchVehiclesFromDb(),
    ]);
    inventory = dbInv;
    vehicles = dbVeh;
  }

  try {
    // Stage 1: Disaster Analyst
    const disasterAnalystOutput = await runDisasterAnalystAgent(params.emergency);

    // Stage 2: Run independent Supply Manager & Logistics Planner in parallel
    const [supplyRes, logisticsRes] = await Promise.all([
      runSupplyManagerAgent({
        emergency: params.emergency,
        analystOutput: disasterAnalystOutput,
        inventory,
      }),
      runLogisticsPlannerAgent({
        emergency: params.emergency,
        analystOutput: disasterAnalystOutput,
        vehicles,
      }),
    ]);

    const supplyManagerOutput = supplyRes.output;
    const logisticsPlannerOutput = logisticsRes.output;
    const guardWarnings = [...supplyRes.guardWarnings, ...logisticsRes.guardWarnings];

    // Stage 3: Deterministic contradiction & safety check before Safety Monitor
    const contradictionsDetected: string[] = [...guardWarnings];

    if (logisticsPlannerOutput.recommendedVehicle) {
      const matchedVehicle = vehicles.find(
        (v) => v.id === logisticsPlannerOutput.recommendedVehicle?.vehicleId
      );
      if (!matchedVehicle) {
        contradictionsDetected.push(
          'Recommended vehicle was not found in verified fleet database.'
        );
      } else if (matchedVehicle.status !== 'available') {
        contradictionsDetected.push(
          `Vehicle ${matchedVehicle.callsign} status is "${matchedVehicle.status}" (requires "available").`
        );
      }
    } else {
      contradictionsDetected.push('No available vehicle was matched for dispatch.');
    }

    if (supplyManagerOutput.recommendedAllocation.length === 0) {
      contradictionsDetected.push(
        'No in-stock inventory items could be allocated for this incident.'
      );
    }

    if (logisticsPlannerOutput.vehicleCapacityCheck.status === 'fail') {
      contradictionsDetected.push(
        `Logistics capacity check failed: ${logisticsPlannerOutput.vehicleCapacityCheck.notes}`
      );
    }

    // Stage 4: Safety Monitor audit
    const safetyMonitorOutput = await runSafetyMonitorAgent({
      emergency: params.emergency,
      analystOutput: disasterAnalystOutput,
      supplyOutput: supplyManagerOutput,
      logisticsOutput: logisticsPlannerOutput,
    });

    if (safetyMonitorOutput.capacityViolations.length > 0) {
      contradictionsDetected.push(...safetyMonitorOutput.capacityViolations);
    }
    if (safetyMonitorOutput.resourceConflicts.length > 0) {
      contradictionsDetected.push(...safetyMonitorOutput.resourceConflicts);
    }

    const uniqueContradictions = Array.from(new Set(contradictionsDetected));

    const consolidatedPlan: ConsolidatedReliefPlan = {
      summary: `${disasterAnalystOutput.incidentClassification} (${disasterAnalystOutput.priorityLevel}) — ${supplyManagerOutput.recommendedAllocation.length} verified supply line(s) staged for ${params.emergency.location.zone}.`,
      priorityLevel: disasterAnalystOutput.priorityLevel,
      recommendedAction:
        uniqueContradictions.length > 0
          ? 'Human review required to resolve flagged resource/capacity warnings before approving dispatch.'
          : 'Plan passed automated stock and vehicle checks. Ready for operator review and approval.',
      contradictionsDetected: uniqueContradictions,
      requiresHumanApproval: true,
      recommendedVehicleId: logisticsPlannerOutput.recommendedVehicle?.vehicleId ?? null,
      recommendedVehicleCallsign:
        logisticsPlannerOutput.recommendedVehicle?.callsign ?? null,
      pickupWarehouse: supplyManagerOutput.warehouseSelection,
      suggestedRoute: logisticsPlannerOutput.suggestedRoute,
      estimatedDurationMinutes: logisticsPlannerOutput.estimatedDurationMinutes,
      estimatedDistanceKm: logisticsPlannerOutput.estimatedDistanceKm,
      proposedAllocations: supplyManagerOutput.recommendedAllocation,
      disclaimer:
        'SIMULATED COORDINATION PLAN — AI recommendations, routes, and ETAs are demonstration estimates. Human approval is mandatory before saving any relief assignment; AI never dispatches real-world units.',
    };

    const durationMs = Date.now() - startTime;

    let savedRun: AgentRunRecord;
    if (supabaseReady) {
      savedRun = await saveAgentRunInDb({
        emergencyId: params.emergency.id,
        modelName,
        status: 'completed',
        disasterAnalystOutput,
        supplyManagerOutput,
        logisticsPlannerOutput,
        safetyMonitorOutput,
        consolidatedPlan,
        durationMs,
      });
    } else {
      savedRun = {
        id: `LOCAL-RUN-${Date.now()}`,
        emergencyId: params.emergency.id,
        modelName,
        status: 'completed',
        disasterAnalystOutput,
        supplyManagerOutput,
        logisticsPlannerOutput,
        safetyMonitorOutput,
        consolidatedPlan,
        durationMs,
        createdAt: new Date().toISOString(),
      };
    }

    return {
      agentRun: savedRun,
      guardWarnings: uniqueContradictions,
    };
  } catch (err) {
    const durationMs = Date.now() - startTime;
    const errorMessage = err instanceof Error ? err.message : 'AI coordination failed.';

    if (supabaseReady) {
      try {
        await saveAgentRunInDb({
          emergencyId: params.emergency.id,
          modelName,
          status: 'failed',
          errorMessage,
          durationMs,
        });
      } catch {
        // Ignore secondary logging error so original AI error surfaces cleanly
      }
    }

    throw new Error(errorMessage);
  }
}
