import crypto from 'crypto';
import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

if (typeof window !== 'undefined') {
  throw new Error('SECURITY VIOLATION: src/lib/auth/session.ts must only run on the server.');
}

export const OPERATOR_COOKIE_NAME = 'resqnet_operator_session';
const SESSION_TTL_SECONDS = 8 * 60 * 60; // 8 hours

export interface OperatorSession {
  sub: 'operator';
  role: 'operator';
  name: string;
  iat: number;
  exp: number;
}

export function isOperatorAuthConfigured(): boolean {
  const code = process.env.OPERATOR_ACCESS_CODE?.trim();
  const secret = process.env.AUTH_SESSION_SECRET?.trim();
  return Boolean(code && code.length >= 8 && secret && secret.length >= 16);
}

function getAuthConfig(): { accessCode: string; sessionSecret: string } {
  const accessCode = process.env.OPERATOR_ACCESS_CODE?.trim();
  const sessionSecret = process.env.AUTH_SESSION_SECRET?.trim();

  if (!accessCode || !sessionSecret) {
    throw new Error(
      'Operator authentication is not configured. Set OPERATOR_ACCESS_CODE (min 8 chars) and AUTH_SESSION_SECRET (min 16 chars) in resqnet-ai/.env.local.'
    );
  }
  if (accessCode.length < 8 || sessionSecret.length < 16) {
    throw new Error(
      'OPERATOR_ACCESS_CODE must be at least 8 characters and AUTH_SESSION_SECRET at least 16 characters.'
    );
  }

  return { accessCode, sessionSecret };
}

function sha256Buffer(value: string): Buffer {
  return crypto.createHash('sha256').update(value, 'utf8').digest();
}

export function verifyOperatorAccessCode(candidate: string): boolean {
  const { accessCode } = getAuthConfig();
  if (typeof candidate !== 'string' || candidate.trim().length === 0) {
    return false;
  }
  const a = sha256Buffer(candidate.trim());
  const b = sha256Buffer(accessCode);
  return crypto.timingSafeEqual(a, b);
}

function signPayload(encodedPayload: string, secret: string): string {
  return crypto
    .createHmac('sha256', secret)
    .update(encodedPayload, 'utf8')
    .digest('base64url');
}

export function createOperatorSessionToken(operatorName: string): {
  token: string;
  session: OperatorSession;
} {
  const { sessionSecret } = getAuthConfig();
  const nowSec = Math.floor(Date.now() / 1000);
  const cleanName = operatorName.trim().slice(0, 64) || 'Command Operator';

  const session: OperatorSession = {
    sub: 'operator',
    role: 'operator',
    name: cleanName,
    iat: nowSec,
    exp: nowSec + SESSION_TTL_SECONDS,
  };

  const encoded = Buffer.from(JSON.stringify(session), 'utf8').toString('base64url');
  const sig = signPayload(encoded, sessionSecret);
  return {
    token: `${encoded}.${sig}`,
    session,
  };
}

export function verifyOperatorSessionToken(token: string): OperatorSession | null {
  if (!isOperatorAuthConfigured()) return null;
  const { sessionSecret } = getAuthConfig();

  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  const expectedSig = signPayload(encoded, sessionSecret);
  const sigBufA = Buffer.from(providedSig, 'utf8');
  const sigBufB = Buffer.from(expectedSig, 'utf8');
  if (sigBufA.length !== sigBufB.length || !crypto.timingSafeEqual(sigBufA, sigBufB)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as OperatorSession;
    const nowSec = Math.floor(Date.now() / 1000);
    if (
      parsed.sub !== 'operator' ||
      parsed.role !== 'operator' ||
      typeof parsed.exp !== 'number' ||
      parsed.exp <= nowSec
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

async function extractSessionToken(req?: NextRequest): Promise<{
  token: string | null;
  usedCookie: boolean;
}> {
  if (req) {
    const authHeader = req.headers.get('authorization');
    if (authHeader && authHeader.toLowerCase().startsWith('bearer ')) {
      return { token: authHeader.slice(7).trim(), usedCookie: false };
    }
    const cookieVal = req.cookies.get(OPERATOR_COOKIE_NAME)?.value;
    if (cookieVal) {
      return { token: cookieVal, usedCookie: true };
    }
  }

  try {
    const cookieStore = await cookies();
    const val = cookieStore.get(OPERATOR_COOKIE_NAME)?.value ?? null;
    return { token: val, usedCookie: Boolean(val) };
  } catch {
    return { token: null, usedCookie: false };
  }
}

function isSameOriginIfPresent(req?: NextRequest): boolean {
  if (!req) return true;
  const origin = req.headers.get('origin');
  if (!origin) return true;
  const host = req.headers.get('host');
  if (!host) return false;
  try {
    const parsedOrigin = new URL(origin);
    return parsedOrigin.host === host;
  } catch {
    return false;
  }
}

export async function getOptionalOperatorSession(req?: NextRequest): Promise<{
  configured: boolean;
  authenticated: boolean;
  session: OperatorSession | null;
}> {
  const configured = isOperatorAuthConfigured();
  if (!configured) {
    return { configured: false, authenticated: false, session: null };
  }

  const { token } = await extractSessionToken(req);
  if (!token) {
    return { configured: true, authenticated: false, session: null };
  }

  const session = verifyOperatorSessionToken(token);
  return {
    configured: true,
    authenticated: Boolean(session),
    session,
  };
}

export async function requireOperatorAuth(
  req: NextRequest
): Promise<
  | { ok: true; session: OperatorSession }
  | { ok: false; response: NextResponse }
> {
  if (!isOperatorAuthConfigured()) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error:
            'Operator authentication is not configured on the server. Set OPERATOR_ACCESS_CODE and AUTH_SESSION_SECRET in resqnet-ai/.env.local.',
        },
        { status: 503 }
      ),
    };
  }

  const { token, usedCookie } = await extractSessionToken(req);
  if (!token) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: 'Unauthorized: Operator sign-in required.',
        },
        { status: 401 }
      ),
    };
  }

  if (usedCookie && !isSameOriginIfPresent(req)) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: 'Forbidden: Cross-origin state-changing request rejected.',
        },
        { status: 403 }
      ),
    };
  }

  const session = verifyOperatorSessionToken(token);
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: 'Unauthorized: Invalid or expired operator session.',
        },
        { status: 401 }
      ),
    };
  }

  if (session.role !== 'operator') {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: 'Forbidden: Operator role required.',
        },
        { status: 403 }
      ),
    };
  }

  return { ok: true, session };
}

export function attachOperatorSessionCookie(res: NextResponse, token: string): void {
  res.cookies.set(OPERATOR_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  });
}

export function clearOperatorSessionCookie(res: NextResponse): void {
  res.cookies.set(OPERATOR_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
}
