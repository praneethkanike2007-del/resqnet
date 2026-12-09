import { NextRequest, NextResponse, connection } from 'next/server';
import { getOptionalOperatorSession } from '@/lib/auth/session';

export async function GET(req: NextRequest) {
  await connection();
  const state = await getOptionalOperatorSession(req);
  return NextResponse.json({
    configured: state.configured,
    authenticated: state.authenticated,
    operatorName: state.session?.name ?? null,
    role: state.session?.role ?? null,
    expiresAt: state.session ? new Date(state.session.exp * 1000).toISOString() : null,
  });
}
