import { NextRequest, NextResponse, connection } from 'next/server';
import { isSupabaseConfigured } from '@/lib/supabase/server';
import { createEmergencyInDb, fetchEmergenciesFromDb } from '@/lib/supabase/repository';
import { requireOperatorAuth } from '@/lib/auth/session';
import { enforceRateLimit, RATE_LIMITS } from '@/lib/security/rate-limit';
import { demoEmergencies } from '@/lib/demo-data';
import { EmergencySeverity, SupplyCategory, SupplyRequest } from '@/types';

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

export async function GET() {
  await connection();

  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      configured: false,
      source: 'simulated-fallback',
      emergencies: demoEmergencies,
    });
  }

  try {
    const emergencies = await fetchEmergenciesFromDb();
    return NextResponse.json({
      configured: true,
      source: 'supabase',
      emergencies,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to fetch emergencies.' },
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
          'Supabase is not configured. Add SUPABASE_URL and SUPABASE_SECRET_KEY to resqnet-ai/.env.local and run supabase/schema.sql.',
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
  const title = typeof b.title === 'string' ? b.title.trim() : '';
  const description = typeof b.description === 'string' ? b.description.trim() : '';
  const severity = b.severity as EmergencySeverity;
  const locationAddress =
    typeof b.locationAddress === 'string' ? b.locationAddress.trim() : '';
  const locationZone =
    typeof b.locationZone === 'string' ? b.locationZone.trim() : 'Zone Alpha - Downtown';
  const locationLat = typeof b.locationLat === 'number' ? b.locationLat : 37.7749;
  const locationLng = typeof b.locationLng === 'number' ? b.locationLng : -122.4194;
  const affectedPopulation = Number(b.affectedPopulation ?? 1);
  const contactName =
    typeof b.contactName === 'string' && b.contactName.trim().length > 0
      ? b.contactName.trim()
      : 'Command Operator';
  const contactPhone =
    typeof b.contactPhone === 'string' && b.contactPhone.trim().length > 0
      ? b.contactPhone.trim()
      : '+1-415-555-0100';
  const contactOrganization =
    typeof b.contactOrganization === 'string' ? b.contactOrganization.trim() : undefined;

  if (title.length < 3 || title.length > 200) {
    return NextResponse.json(
      { error: 'Title must be between 3 and 200 characters.' },
      { status: 400 }
    );
  }
  if (description.length < 5 || description.length > 2000) {
    return NextResponse.json(
      { error: 'Description must be between 5 and 2000 characters.' },
      { status: 400 }
    );
  }
  if (!VALID_SEVERITIES.includes(severity)) {
    return NextResponse.json(
      { error: 'Severity must be one of: critical, serious, warning, info.' },
      { status: 400 }
    );
  }
  if (locationAddress.length < 3) {
    return NextResponse.json(
      { error: 'Location address is required.' },
      { status: 400 }
    );
  }
  if (!Number.isFinite(locationLat) || locationLat < -90 || locationLat > 90) {
    return NextResponse.json({ error: 'Invalid latitude.' }, { status: 400 });
  }
  if (!Number.isFinite(locationLng) || locationLng < -180 || locationLng > 180) {
    return NextResponse.json({ error: 'Invalid longitude.' }, { status: 400 });
  }
  if (!Number.isInteger(affectedPopulation) || affectedPopulation < 0 || affectedPopulation > 1_000_000) {
    return NextResponse.json(
      { error: 'Affected population must be a valid non-negative integer.' },
      { status: 400 }
    );
  }

  const rawSupplies = Array.isArray(b.requiredSupplies) ? b.requiredSupplies : [];
  const requiredSupplies: SupplyRequest[] = rawSupplies
    .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === 'object'))
    .map((s) => ({
      category: VALID_CATEGORIES.includes(s.category as SupplyCategory)
        ? (s.category as SupplyCategory)
        : 'equipment',
      item: typeof s.item === 'string' && s.item.trim() ? s.item.trim() : 'Relief Supply',
      quantity: Math.max(1, Math.round(Number(s.quantity) || 1)),
      unit: typeof s.unit === 'string' && s.unit.trim() ? s.unit.trim() : 'units',
      priority: (['high', 'medium', 'low'].includes(String(s.priority))
        ? s.priority
        : 'high') as 'high' | 'medium' | 'low',
    }));

  try {
    const emergency = await createEmergencyInDb({
      title,
      description,
      severity,
      locationAddress,
      locationZone,
      locationLat,
      locationLng,
      affectedPopulation,
      requiredSupplies,
      contactName,
      contactPhone,
      contactOrganization,
    });

    return NextResponse.json({ emergency }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to create emergency.' },
      { status: 500 }
    );
  }
}
