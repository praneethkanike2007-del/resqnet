import { NextRequest, NextResponse } from 'next/server';

if (typeof window !== 'undefined') {
  throw new Error(
    'SECURITY VIOLATION: src/lib/security/rate-limit.ts must only run on the server.'
  );
}

interface BucketEntry {
  timestamps: number[];
}

const buckets = new Map<string, BucketEntry>();

export interface RateLimitRule {
  bucket: string;
  maxRequests: number;
  windowMs: number;
}

export const RATE_LIMITS = {
  aiCoordinate: { bucket: 'ai-coordinate', maxRequests: 5, windowMs: 60_000 },
  writeOps: { bucket: 'write-ops', maxRequests: 20, windowMs: 60_000 },
  authLogin: { bucket: 'auth-login', maxRequests: 10, windowMs: 300_000 },
} satisfies Record<string, RateLimitRule>;

function getClientKey(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  const realIp = req.headers.get('x-real-ip');
  if (realIp) return realIp.trim();
  return 'local-client';
}

export function enforceRateLimit(
  req: NextRequest,
  rule: RateLimitRule
): { ok: true; remaining: number } | { ok: false; response: NextResponse } {
  const now = Date.now();
  const key = `${rule.bucket}:${getClientKey(req)}`;
  const windowStart = now - rule.windowMs;

  const entry = buckets.get(key) ?? { timestamps: [] };
  entry.timestamps = entry.timestamps.filter((ts) => ts > windowStart);

  if (entry.timestamps.length >= rule.maxRequests) {
    const oldest = entry.timestamps[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + rule.windowMs - now) / 1000));
    buckets.set(key, entry);

    const response = NextResponse.json(
      {
        error: `Rate limit exceeded for ${rule.bucket}. Retry in ${retryAfterSec}s.`,
      },
      { status: 429 }
    );
    response.headers.set('Retry-After', String(retryAfterSec));
    response.headers.set('X-RateLimit-Limit', String(rule.maxRequests));
    response.headers.set('X-RateLimit-Remaining', '0');
    return { ok: false, response };
  }

  entry.timestamps.push(now);
  buckets.set(key, entry);

  // Periodic lightweight cleanup to bound map size
  if (buckets.size > 500) {
    for (const [k, v] of buckets.entries()) {
      if (v.timestamps.every((ts) => ts <= windowStart)) {
        buckets.delete(k);
      }
    }
  }

  return {
    ok: true,
    remaining: Math.max(0, rule.maxRequests - entry.timestamps.length),
  };
}
