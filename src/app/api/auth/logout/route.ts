import { NextResponse } from 'next/server';
import { clearOperatorSessionCookie } from '@/lib/auth/session';

export async function POST() {
  const res = NextResponse.json({ authenticated: false });
  clearOperatorSessionCookie(res);
  return res;
}
