import { NextResponse, connection } from 'next/server';
import { isSupabaseConfigured } from '@/lib/supabase/server';
import { fetchVehiclesFromDb } from '@/lib/supabase/repository';
import { demoVehicles } from '@/lib/demo-data';

export async function GET() {
  await connection();

  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      configured: false,
      source: 'simulated-fallback',
      vehicles: demoVehicles,
    });
  }

  try {
    const vehicles = await fetchVehiclesFromDb();
    return NextResponse.json({
      configured: true,
      source: 'supabase',
      vehicles,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to fetch vehicles.' },
      { status: 500 }
    );
  }
}
