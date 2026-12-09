export type SupabaseConfigStatus = 'ready' | 'missing' | 'invalid';

export interface SupabaseConfigValidation {
  valid: boolean;
  status: SupabaseConfigStatus;
  url: string;
  anonKey: string;
  message: string | null;
}

const PLACEHOLDER_PATTERNS = [
  /^your[-_]/i,
  /^my[-_]/i,
  /^replace[-_]/i,
  /^<.*>$/,
  /your-project-ref/i,
  /example\.supabase\.co/i,
];

function isPlaceholder(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  return PLACEHOLDER_PATTERNS.some((re) => re.test(trimmed));
}

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const json =
      typeof atob === 'function'
        ? atob(padded)
        : Buffer.from(padded, 'base64').toString('utf8');
    const parsed = JSON.parse(json);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export function validateSupabaseConfig(
  rawUrl?: string | null,
  rawAnonKey?: string | null
): SupabaseConfigValidation {
  const url = (rawUrl ?? '').trim();
  const anonKey = (rawAnonKey ?? '').trim();

  if (!url || !anonKey || isPlaceholder(url) || isPlaceholder(anonKey)) {
    return {
      valid: false,
      status: 'missing',
      url: '',
      anonKey: '',
      message:
        'Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your environment variables (or AI Studio Secrets) and restart the server to enable Google, Discord, and Email authentication.',
    };
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(url);
  } catch {
    return {
      valid: false,
      status: 'invalid',
      url: '',
      anonKey: '',
      message:
        'VITE_SUPABASE_URL is not a valid URL. Use your Supabase Project URL (for example, https://your-project-ref.supabase.co).',
    };
  }

  const isLocalHttp =
    parsedUrl.protocol === 'http:' &&
    (parsedUrl.hostname === 'localhost' || parsedUrl.hostname === '127.0.0.1');

  if (parsedUrl.protocol !== 'https:' && !isLocalHttp) {
    return {
      valid: false,
      status: 'invalid',
      url: '',
      anonKey: '',
      message:
        'VITE_SUPABASE_URL must use HTTPS (except localhost for local Supabase CLI development).',
    };
  }

  // Reject Supabase secret / service-role keys in browser configuration
  if (anonKey.startsWith('sb_secret_')) {
    return {
      valid: false,
      status: 'invalid',
      url: '',
      anonKey: '',
      message:
        'Invalid key: VITE_SUPABASE_ANON_KEY must be your public anon/publishable key, never a sb_secret_ key.',
    };
  }

  const jwtPayload = decodeJwtPayload(anonKey);
  if (jwtPayload && jwtPayload.role === 'service_role') {
    return {
      valid: false,
      status: 'invalid',
      url: '',
      anonKey: '',
      message:
        'Invalid key: VITE_SUPABASE_ANON_KEY must be your public anon key, never a service_role key.',
    };
  }

  const isPublishableKey = anonKey.startsWith('sb_publishable_') && anonKey.length >= 24;
  const isJwtKey = Boolean(jwtPayload);

  if (!isPublishableKey && !isJwtKey) {
    return {
      valid: false,
      status: 'invalid',
      url: '',
      anonKey: '',
      message:
        'VITE_SUPABASE_ANON_KEY does not match a valid Supabase anon JWT or publishable key format.',
    };
  }

  return {
    valid: true,
    status: 'ready',
    url: url.replace(/\/+$/, ''),
    anonKey,
    message: null,
  };
}
