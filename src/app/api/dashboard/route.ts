import { NextRequest, NextResponse, connection } from 'next/server';
import { classifySupabaseError, isSupabaseConfigured } from '@/lib/supabase/server';
import { getOptionalOperatorSession } from '@/lib/auth/session';
import {
  fetchAgentRunsFromDb,
  fetchDeliveriesFromDb,
  fetchEmergenciesFromDb,
  fetchInventoryFromDb,
  fetchVehiclesFromDb,
} from '@/lib/supabase/repository';
import { computeDashboardAnalytics } from '@/lib/analytics';
import {
  demoDeliveries,
  demoEmergencies,
  demoInventory,
  demoVehicles,
} from '@/lib/demo-data';
import { DashboardPayload } from '@/types';

export async function GET(req: NextRequest) {
  await connection();
  const authState = await getOptionalOperatorSession(req);

  if (!isSupabaseConfigured()) {
    const visibleDeliveries = authState.authenticated ? demoDeliveries : [];
    const analytics = computeDashboardAnalytics(
      demoEmergencies,
      demoInventory,
      demoVehicles,
      demoDeliveries
    );
    const payload: DashboardPayload = {
      source: 'simulated-fallback',
      configured: false,
      authenticated: authState.authenticated,
      authConfigured: authState.configured,
      operatorName: authState.session?.name ?? null,
      emergencies: demoEmergencies,
      inventory: demoInventory,
      vehicles: demoVehicles,
      deliveries: visibleDeliveries,
      agentRuns: [],
      ...analytics,
    };
    return NextResponse.json(payload);
  }

  try {
    const [emergencies, inventory, vehicles, deliveries, agentRuns] = await Promise.all([
      fetchEmergenciesFromDb(),
      fetchInventoryFromDb(),
      fetchVehiclesFromDb(),
      fetchDeliveriesFromDb(),
      authState.authenticated ? fetchAgentRunsFromDb(15) : Promise.resolve([]),
    ]);

    const analytics = computeDashboardAnalytics(emergencies, inventory, vehicles, deliveries);

    const payload: DashboardPayload = {
      source: 'supabase',
      configured: true,
      authenticated: authState.authenticated,
      authConfigured: authState.configured,
      operatorName: authState.session?.name ?? null,
      emergencies,
      inventory,
      vehicles,
      deliveries: authState.authenticated ? deliveries : [],
      agentRuns: authState.authenticated ? agentRuns : [],
      ...analytics,
    };
    return NextResponse.json(payload);
  } catch (err) {
    const diagnosed = classifySupabaseError(err);
    const httpStatus =
      diagnosed.status === 'invalid_url' || diagnosed.status === 'invalid_secret_key'
        ? 400
        : diagnosed.status === 'authentication_failed'
        ? 401
        : 500;
    return NextResponse.json(
      {
        configured: true,
        source: 'supabase',
        diagnosticStatus: diagnosed.status,
        error: diagnosed.message,
      },
      { status: httpStatus }
    );
  }
}
