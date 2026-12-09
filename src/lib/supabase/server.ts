import { createClient, SupabaseClient } from '@supabase/supabase-js';

if (typeof window !== 'undefined') {
  throw new Error(
    'SECURITY VIOLATION: src/lib/supabase/server.ts must only be imported on the server.'
  );
}

let cachedClient: SupabaseClient | null = null;
let cachedConfigKey = '';

export type SupabaseDiagnosticStatus =
  | 'missing_credentials'
  | 'invalid_url'
  | 'invalid_secret_key'
  | 'authentication_failed'
  | 'missing_tables'
  | 'network_error'
  | 'connected';

export function isSupabaseConfigured(): boolean {
  const url = process.env.SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SECRET_KEY?.trim();
  return Boolean(url && key);
}

function validateSupabaseUrl(url: string): void {
  if (url.startsWith('sb_publishable_') || url.startsWith('sb_secret_')) {
    throw new Error(
      'Invalid SUPABASE_URL in resqnet-ai/.env.local: a Supabase API key (sb_...) was entered instead of the Project URL. Copy the Project URL (https://<project-ref>.supabase.co) from Supabase Dashboard -> Project Settings -> Data API -> Project URL.'
    );
  }

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(
      'Invalid SUPABASE_URL in resqnet-ai/.env.local: must be a valid HTTP or HTTPS URL (e.g., https://<project-ref>.supabase.co).'
    );
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error(
      'Invalid SUPABASE_URL protocol in resqnet-ai/.env.local: must start with https:// or http://.'
    );
  }
}

function validateSupabaseSecretKey(secretKey: string): void {
  if (secretKey.startsWith('sb_publishable_')) {
    throw new Error(
      'Invalid SUPABASE_SECRET_KEY in resqnet-ai/.env.local: a publishable key (sb_publishable_...) was provided instead of a server secret key.'
    );
  }
}

export function classifySupabaseError(err: unknown): {
  status: SupabaseDiagnosticStatus;
  message: string;
} {
  const rawMessage = err instanceof Error ? err.message : String(err);
  const lower = rawMessage.toLowerCase();

  if (lower.includes('not configured')) {
    return { status: 'missing_credentials', message: rawMessage };
  }
  if (lower.includes('invalid supabase_url') || lower.includes('invalid supabaseurl')) {
    return { status: 'invalid_url', message: rawMessage };
  }
  if (lower.includes('invalid supabase_secret_key')) {
    return { status: 'invalid_secret_key', message: rawMessage };
  }
  if (
    lower.includes('invalid api key') ||
    lower.includes('jwt') ||
    lower.includes('unauthorized') ||
    lower.includes('401') ||
    lower.includes('403') ||
    lower.includes('permission denied')
  ) {
    return {
      status: 'authentication_failed',
      message:
        'Supabase authentication failed. Verify SUPABASE_SECRET_KEY in resqnet-ai/.env.local matches the active project.',
    };
  }
  if (
    lower.includes('does not exist') ||
    lower.includes('schema cache') ||
    lower.includes('pgrst205') ||
    lower.includes('42p01')
  ) {
    return {
      status: 'missing_tables',
      message:
        'Connected to Supabase, but required tables are missing. Run resqnet-ai/supabase/schema.sql in the Supabase SQL Editor.',
    };
  }
  if (lower.includes('fetch failed') || lower.includes('enotfound') || lower.includes('econnrefused')) {
    return {
      status: 'network_error',
      message: `Unable to reach Supabase host: ${rawMessage}`,
    };
  }

  return { status: 'network_error', message: rawMessage };
}

export function getSupabaseAdmin(): SupabaseClient {
  if (typeof window !== 'undefined') {
    throw new Error('Supabase admin client is strictly server-only.');
  }

  const url = process.env.SUPABASE_URL?.trim();
  const secretKey = process.env.SUPABASE_SECRET_KEY?.trim();

  if (!url || !secretKey) {
    throw new Error(
      'Supabase server credentials are not configured. Set SUPABASE_URL and SUPABASE_SECRET_KEY in resqnet-ai/.env.local.'
    );
  }

  validateSupabaseUrl(url);
  validateSupabaseSecretKey(secretKey);

  const configKey = `${url}::${secretKey.length}`;
  if (!cachedClient || cachedConfigKey !== configKey) {
    cachedClient = createClient(url, secretKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
    cachedConfigKey = configKey;
  }

  return cachedClient;
}
