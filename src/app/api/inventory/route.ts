import { NextRequest, NextResponse, connection } from 'next/server';
import { isSupabaseConfigured } from '@/lib/supabase/server';
import { requireOperatorAuth } from '@/lib/auth/session';
import { enforceRateLimit, RATE_LIMITS } from '@/lib/security/rate-limit';
import {
  fetchInventoryFromDb,
  updateInventoryQuantityInDb,
} from '@/lib/supabase/repository';
import { demoInventory } from '@/lib/demo-data';

export async function GET() {
  await connection();

  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      configured: false,
      source: 'simulated-fallback',
      inventory: demoInventory,
    });
  }

  try {
    const inventory = await fetchInventoryFromDb();
    return NextResponse.json({
      configured: true,
      source: 'supabase',
      inventory,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to fetch inventory.' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requireOperatorAuth(req);
  if (!auth.ok) return auth.response;

  const rateCheck = enforceRateLimit(req, RATE_LIMITS.writeOps);
  if (!rateCheck.ok) return rateCheck.response;

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      {
        error:
          'Supabase is not configured. Add SUPABASE_URL and SUPABASE_SECRET_KEY to resqnet-ai/.env.local.',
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
  const id = typeof b.id === 'string' ? b.id.trim() : '';
  const quantity = Number(b.quantity);

  if (!id) {
    return NextResponse.json({ error: 'Inventory item id is required.' }, { status: 400 });
  }
  if (!Number.isInteger(quantity) || quantity < 0) {
    return NextResponse.json(
      { error: 'Quantity must be a non-negative integer.' },
      { status: 400 }
    );
  }

  try {
    const item = await updateInventoryQuantityInDb({ id, quantity });
    return NextResponse.json({ item });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to update inventory.';
    const status = message.includes('not found') ? 404 : message.includes('exceeds') ? 400 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
