import { NextRequest, NextResponse, connection } from 'next/server';
import { isSupabaseConfigured } from '@/lib/supabase/server';
import { requireOperatorAuth } from '@/lib/auth/session';
import { enforceRateLimit, RATE_LIMITS } from '@/lib/security/rate-limit';
import {
  fetchAgentRunsFromDb,
  fetchEmergencyByIdFromDb,
} from '@/lib/supabase/repository';
import { isGeminiConfigured } from '@/lib/ai/gemini-client';
import { runEmergencyCoordinator } from '@/lib/ai/coordinator';
import { demoEmergencies, demoInventory, demoVehicles } from '@/lib/demo-data';

export async function GET(req: NextRequest) {
  await connection();
  const auth = await requireOperatorAuth(req);
  if (!auth.ok) return auth.response;

  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      configured: false,
      geminiConfigured: isGeminiConfigured(),
      agentRuns: [],
    });
  }

  try {
    const agentRuns = await fetchAgentRunsFromDb(20);
    return NextResponse.json({
      configured: true,
      geminiConfigured: isGeminiConfigured(),
      agentRuns,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to fetch AI coordination history.' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireOperatorAuth(req);
  if (!auth.ok) return auth.response;

  const rateCheck = enforceRateLimit(req, RATE_LIMITS.aiCoordinate);
  if (!rateCheck.ok) return rateCheck.response;

  if (!isGeminiConfigured()) {
    return NextResponse.json(
      {
        error:
          'GEMINI_API_KEY is not configured on the server. Add GEMINI_API_KEY and GEMINI_MODEL to resqnet-ai/.env.local.',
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

  if (!emergencyId) {
    return NextResponse.json({ error: 'emergencyId is required.' }, { status: 400 });
  }

  try {
    if (isSupabaseConfigured()) {
      const emergency = await fetchEmergencyByIdFromDb(emergencyId);
      if (!emergency) {
        return NextResponse.json(
          { error: 'Emergency request was not found in Supabase.' },
          { status: 404 }
        );
      }

      const result = await runEmergencyCoordinator({ emergency });
      return NextResponse.json({
        configured: true,
        ...result,
      });
    }

    const demoEmergency = demoEmergencies.find((e) => e.id === emergencyId);
    if (!demoEmergency) {
      return NextResponse.json(
        {
          error: 'Emergency not found in demo set, and Supabase is not configured yet.',
        },
        { status: 404 }
      );
    }

    const result = await runEmergencyCoordinator({
      emergency: demoEmergency,
      inventory: demoInventory,
      vehicles: demoVehicles,
    });

    return NextResponse.json({
      configured: false,
      ...result,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gemini coordinator execution failed.';
    const status = message.toLowerCase().includes('rate limit') ? 429 : 502;
    return NextResponse.json({ error: message }, { status });
  }
}
