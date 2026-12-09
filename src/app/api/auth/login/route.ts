import { NextRequest, NextResponse } from 'next/server';
import {
  attachOperatorSessionCookie,
  createOperatorSessionToken,
  isOperatorAuthConfigured,
  verifyOperatorAccessCode,
} from '@/lib/auth/session';
import { enforceRateLimit, RATE_LIMITS } from '@/lib/security/rate-limit';

export async function POST(req: NextRequest) {
  const rateCheck = enforceRateLimit(req, RATE_LIMITS.authLogin);
  if (!rateCheck.ok) return rateCheck.response;

  if (!isOperatorAuthConfigured()) {
    return NextResponse.json(
      {
        error:
          'Operator authentication is not configured on the server. Add OPERATOR_ACCESS_CODE and AUTH_SESSION_SECRET to resqnet-ai/.env.local.',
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
  const accessCode = typeof b.accessCode === 'string' ? b.accessCode : '';
  const operatorName =
    typeof b.operatorName === 'string' && b.operatorName.trim().length > 0
      ? b.operatorName.trim()
      : 'Command Operator';

  if (!accessCode.trim()) {
    return NextResponse.json({ error: 'Operator access code is required.' }, { status: 400 });
  }

  if (!verifyOperatorAccessCode(accessCode)) {
    return NextResponse.json({ error: 'Invalid operator access code.' }, { status: 401 });
  }

  const { token, session } = createOperatorSessionToken(operatorName);
  const res = NextResponse.json({
    authenticated: true,
    operatorName: session.name,
    role: session.role,
    expiresAt: new Date(session.exp * 1000).toISOString(),
  });
  attachOperatorSessionCookie(res, token);
  return res;
}
