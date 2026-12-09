import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  type SupabaseConfigValidation,
  validateSupabaseConfig,
} from './supabaseValidation';

// Direct static import.meta.env references allow Vite to inline build/dev env vars,
// while guarding against undefined import.meta.env in Node unit test runners.
const buildTimeUrl =
  typeof import.meta !== 'undefined' && import.meta.env
    ? import.meta.env.VITE_SUPABASE_URL
    : undefined;
const buildTimeAnonKey =
  typeof import.meta !== 'undefined' && import.meta.env
    ? import.meta.env.VITE_SUPABASE_ANON_KEY
    : undefined;

let runtimeUrlOverride: string | null = null;
let runtimeKeyOverride: string | null = null;
let runtimeHydrationPromise: Promise<SupabaseConfigValidation> | null = null;

let cachedClient: SupabaseClient | null = null;
let cachedClientSignature = '';
const listeners = new Set<() => void>();

function notifyListeners() {
  for (const listener of listeners) {
    listener();
  }
}

export function getSupabaseConfigState(): SupabaseConfigValidation {
  const effectiveUrl = runtimeUrlOverride ?? buildTimeUrl ?? '';
  const effectiveKey = runtimeKeyOverride ?? buildTimeAnonKey ?? '';
  return validateSupabaseConfig(effectiveUrl, effectiveKey);
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfigState().valid;
}

export function subscribeSupabaseConfig(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export async function hydrateSupabaseRuntimeConfig(): Promise<SupabaseConfigValidation> {
  const current = getSupabaseConfigState();
  if (current.valid || typeof window === 'undefined') {
    return current;
  }

  if (!runtimeHydrationPromise) {
    runtimeHydrationPromise = fetch('/api/auth/config')
      .then(async (res) => {
        if (!res.ok) return getSupabaseConfigState();
        const data = (await res.json()) as {
          configured?: boolean;
          url?: string;
          anonKey?: string;
        };
        if (data.url || data.anonKey) {
          runtimeUrlOverride = data.url ?? '';
          runtimeKeyOverride = data.anonKey ?? '';
          notifyListeners();
        }
        return getSupabaseConfigState();
      })
      .catch(() => getSupabaseConfigState());
  }

  return runtimeHydrationPromise;
}

export function getSupabaseClient(): SupabaseClient | null {
  const config = getSupabaseConfigState();
  if (!config.valid) {
    return null;
  }

  const signature = `${config.url}::${config.anonKey}`;
  if (!cachedClient || cachedClientSignature !== signature) {
    try {
      cachedClient = createClient(config.url, config.anonKey, {
        auth: {
          flowType: 'pkce',
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
        },
      });
      cachedClientSignature = signature;
    } catch {
      cachedClient = null;
      cachedClientSignature = '';
      return null;
    }
  }
  return cachedClient;
}

export interface OAuthCallbackStatus {
  hasError: boolean;
  errorCode: string | null;
  errorMessage: string | null;
}

export function parseOAuthCallbackParams(search: string, hash: string): OAuthCallbackStatus {
  const queryParams = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const hashParams = new URLSearchParams(hash.startsWith('#') ? hash.slice(1) : hash);

  const errorCode = queryParams.get('error') ?? hashParams.get('error');
  const errorDesc =
    queryParams.get('error_description') ?? hashParams.get('error_description');

  if (!errorCode && !errorDesc) {
    return { hasError: false, errorCode: null, errorMessage: null };
  }

  const normalized = (errorDesc ?? errorCode ?? '').toLowerCase();
  const friendlyMessage =
    normalized.includes('access_denied') || normalized.includes('cancel')
      ? 'Sign-in was cancelled before authorization completed.'
      : errorDesc || 'Authentication could not be completed. Please try again.';

  return {
    hasError: true,
    errorCode,
    errorMessage: friendlyMessage,
  };
}
