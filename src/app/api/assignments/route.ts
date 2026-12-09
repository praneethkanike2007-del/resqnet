import { NextRequest, NextResponse, connection } from 'next/server';
import { isSupabaseConfigured } from '@/lib/supabase/server';
import { requireOperatorAuth } from '@/lib/auth/session';
import { enforceRateLimit, RATE_LIMITS } from '@/lib/security/rate-limit';
import {
  fetchDeliveriesFromDb,
  saveApprovedReliefAssignmentInDb,
} from '@/lib/supabase/repository';
import { demoDeliveries } from '@/lib/demo-data';

export async function GET(req: NextRequest) {
  await connection();
  const auth = await requireOperatorAuth(req);
  if (!auth.ok) return auth.response;

  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      configured: false,
      source: 'simulated-fallback',
      deliveries: demoDeliveries,
    });
  }

  try {
    const deliveries = await fetchDeliveriesFromDb();
    return NextResponse.json({
      configured: true,
      source: 'supabase',
      deliveries,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to fetch relief assignments.' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireOperatorAuth(req);
  if (!auth.ok) return auth.response;

  const rateCheck = enforceRateLimit(req, RATE_LIMITS.writeOps);
  if (!rateCheck.ok) return rateCheck.response;

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      {
        error:
          'Supabase is not configured. Configure SUPABASE_URL and SUPABASE_SECRET_KEY in resqnet-ai/.env.local before saving relief assignments.',
      },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Request body must be an object.' }, { status: 400 });
  }

  const b = body as Record<string, unknown>;
  const emergencyId = typeof b.emergencyId === 'string' ? b.emergencyId.trim() : '';
  const vehicleId =
    typeof b.vehicleId === 'string' && b.vehicleId.trim().length > 0
      ? b.vehicleId.trim()
      : null;
  const agentRunId =
    typeof b.agentRunId === 'string' && b.agentRunId.trim().length > 0
      ? b.agentRunId.trim()
      : null;
  const pickupName =
    typeof b.pickupName === 'string' && b.pickupName.trim().length > 0
      ? b.pickupName.trim()
      : 'Central Warehouse Depot';
  const suggestedRoute =
    typeof b.suggestedRoute === 'string' ? b.suggestedRoute.trim() : undefined;
  const distanceKm = Number(b.distanceKm ?? 5);
  const estimatedDurationMin = Number(b.estimatedDurationMin ?? 20);
  const approvedBy =
    typeof b.approvedBy === 'string' && b.approvedBy.trim().length > 0
      ? b.approvedBy.trim()
      : auth.session.name;
  const notes = typeof b.notes === 'string' ? b.notes.trim() : undefined;

  if (!emergencyId) {
    return NextResponse.json({ error: 'emergencyId is required.' }, { status: 400 });
  }
  if (!Number.isFinite(distanceKm) || distanceKm < 0) {
    return NextResponse.json({ error: 'Invalid distanceKm.' }, { status: 400 });
  }
  if (!Number.isFinite(estimatedDurationMin) || estimatedDurationMin <= 0) {
    return NextResponse.json({ error: 'Invalid estimatedDurationMin.' }, { status: 400 });
  }

  const rawAllocations = Array.isArray(b.allocations) ? b.allocations : [];
  if (rawAllocations.length === 0) {
    return NextResponse.json(
      { error: 'At least one supply allocation is required to approve a relief assignment.' },
      { status: 400 }
    );
  }

  const allocations: Array<{ inventoryItemId: string; quantity: number }> = [];
  for (const item of rawAllocations) {
    if (!item || typeof item !== 'object') {
      return NextResponse.json({ error: 'Invalid allocation entry.' }, { status: 400 });
    }
    const obj = item as Record<string, unknown>;
    const inventoryItemId =
      typeof obj.inventoryItemId === 'string' ? obj.inventoryItemId.trim() : '';
    const quantity = Number(obj.quantity);
    if (!inventoryItemId || !Number.isInteger(quantity) || quantity <= 0) {
      return NextResponse.json(
        { error: 'Each allocation must include a valid inventoryItemId and positive integer quantity.' },
        { status: 400 }
      );
    }
    allocations.push({ inventoryItemId, quantity });
  }

  try {
    const assignment = await saveApprovedReliefAssignmentInDb({
      emergencyId,
      vehicleId,
      agentRunId,
      allocations,
      pickupName,
      suggestedRoute,
      distanceKm,
      estimatedDurationMin,
      approvedBy,
      notes,
    });
    return NextResponse.json({ assignment }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to save relief assignment.';
    const status =
      message.includes('DUPLICATE_APPROVAL') || message.includes('CONFLICT')
        ? 409
        : message.includes('NOT_FOUND')
        ? 404
        : message.includes('INSUFFICIENT_STOCK') || message.includes('VALIDATION')
        ? 400
        : message.includes('approve_relief_assignment is missing')
        ? 503
        : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
