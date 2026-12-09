import type { User } from '@supabase/supabase-js';
import { signInWithPopup, signOut as firebaseSignOut } from 'firebase/auth';
import {
  getSupabaseClient,
  getSupabaseConfigState,
} from '../integrations/supabaseClient';
import { firebaseAuth, googleAuthProvider } from '../lib/firebase';
import { GamerProfile, PlatformType } from '../types';

export interface AuthActionResult<T = void> {
  ok: boolean;
  data?: T;
  error?: string;
}

function getRedirectUrl(): string {
  if (typeof window === 'undefined') return '';
  return `${window.location.origin}/`;
}

function getMissingConfigError(): string {
  return (
    getSupabaseConfigState().message ??
    'Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to enable authentication.'
  );
}

function deriveSafeUsername(user: User): string {
  const meta = user.user_metadata ?? {};
  const raw =
    meta.preferred_username ||
    meta.user_name ||
    meta.username ||
    (user.email ? user.email.split('@')[0] : 'player');
  const cleaned = String(raw)
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '_')
    .slice(0, 18);
  const base = cleaned.length >= 3 ? cleaned : 'player';
  const suffix = user.id.replace(/-/g, '').slice(0, 5);
  return `${base}_${suffix}`;
}

function deriveDisplayName(user: User): string {
  const meta = user.user_metadata ?? {};
  return String(
    meta.full_name ||
      meta.name ||
      meta.custom_claims?.global_name ||
      meta.preferred_username ||
      (user.email ? user.email.split('@')[0] : 'YourUniverse Player')
  );
}

function deriveAvatarUrl(user: User): string | undefined {
  const meta = user.user_metadata ?? {};
  const url = meta.avatar_url || meta.picture;
  return typeof url === 'string' && url.startsWith('http') ? url : undefined;
}

export async function signInWithFirebaseGoogle(): Promise<AuthActionResult> {
  try {
    await signInWithPopup(firebaseAuth, googleAuthProvider);
    return { ok: true };
  } catch (err) {
    const code = (err as { code?: string })?.code;
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      return { ok: false, error: 'Google sign-in popup was closed before completing.' };
    }
    if (code === 'auth/popup-blocked') {
      return {
        ok: false,
        error: 'Sign-in popup was blocked by your browser. Allow popups for this site and try again.',
      };
    }
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to complete Google sign-in.',
    };
  }
}

export async function signInWithOAuthProvider(
  provider: 'google' | 'discord'
): Promise<AuthActionResult<{ url?: string }>> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      error: getMissingConfigError(),
    };
  }

  const options =
    provider === 'google'
      ? {
          redirectTo: getRedirectUrl(),
          queryParams: { prompt: 'select_account' },
        }
      : {
          redirectTo: getRedirectUrl(),
          scopes: 'identify email',
        };

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options,
  });

  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true, data: { url: data?.url } };
}

export async function signUpWithEmail(input: {
  username: string;
  email: string;
  password: string;
}): Promise<AuthActionResult<{ needsEmailConfirmation: boolean }>> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      error: getMissingConfigError(),
    };
  }

  const { data, error } = await supabase.auth.signUp({
    email: input.email.trim(),
    password: input.password,
    options: {
      emailRedirectTo: getRedirectUrl(),
      data: {
        username: input.username.trim(),
        preferred_username: input.username.trim(),
        full_name: input.username.trim(),
      },
    },
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  return {
    ok: true,
    data: {
      needsEmailConfirmation: Boolean(data.user && !data.session),
    },
  };
}

export async function signInWithEmail(input: {
  email: string;
  password: string;
}): Promise<AuthActionResult> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      error: getMissingConfigError(),
    };
  }

  const { error } = await supabase.auth.signInWithPassword({
    email: input.email.trim(),
    password: input.password,
  });

  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

export async function requestPasswordReset(email: string): Promise<AuthActionResult> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      error: getMissingConfigError(),
    };
  }

  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: `${getRedirectUrl()}?auth=reset-password`,
  });

  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

export async function updatePassword(newPassword: string): Promise<AuthActionResult> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { ok: false, error: getMissingConfigError() };
  }
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

export async function signOutAccount(): Promise<AuthActionResult> {
  try {
    await firebaseSignOut(firebaseAuth);
  } catch {
    // Ignore if no Firebase session was active
  }
  const supabase = getSupabaseClient();
  if (!supabase) return { ok: true };
  const { error } = await supabase.auth.signOut();
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function ensureUserProfile(user: User): Promise<GamerProfile> {
  const supabase = getSupabaseClient();
  const providerName = String(user.app_metadata?.provider ?? 'email');
  const fallbackProfile: GamerProfile = {
    id: user.id,
    username: deriveSafeUsername(user),
    displayName: deriveDisplayName(user),
    email: user.email,
    authProvider: providerName,
    avatarUrl: deriveAvatarUrl(user),
    bio: 'Cross-platform YourUniverse player.',
    platforms: ['PC'],
    favoriteGames: [],
    interests: [],
    region: 'Global',
    language: 'English',
    playSchedule: 'Flexible',
    followers: 0,
    following: 0,
    privacyPublic: true,
    showActivity: true,
    role: 'member',
    stats: {
      tournamentsPlayed: 0,
      matchesVerified: 0,
      communitiesJoined: 0,
      achievementsUnlocked: 0,
    },
  };

  if (!supabase) return fallbackProfile;

  const { data: existing, error: selectErr } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();

  if (!selectErr && existing) {
    return {
      ...fallbackProfile,
      username: existing.username ?? fallbackProfile.username,
      displayName: existing.display_name ?? fallbackProfile.displayName,
      email: existing.email ?? fallbackProfile.email,
      authProvider: existing.auth_provider ?? providerName,
      avatarUrl: existing.avatar_url ?? fallbackProfile.avatarUrl,
      bio: existing.bio ?? '',
      platforms: Array.isArray(existing.platforms) && existing.platforms.length > 0
        ? (existing.platforms as PlatformType[])
        : ['PC'],
      favoriteGames: Array.isArray(existing.favorite_games) ? existing.favorite_games : [],
      interests: Array.isArray(existing.interests) ? existing.interests : [],
      region: existing.region ?? 'Global',
      language: existing.language ?? 'English',
      playSchedule: existing.play_schedule ?? 'Flexible',
      privacyPublic: existing.privacy_public ?? true,
      showActivity: existing.show_activity ?? true,
      role: existing.role === 'admin' ? 'admin' : 'member',
    };
  }

  // Safely create profile keyed strictly to auth user.id (prevents duplicate profiles or unsafe email merging)
  const { error: insertErr } = await supabase.from('profiles').upsert(
    {
      id: user.id,
      username: fallbackProfile.username,
      display_name: fallbackProfile.displayName,
      email: user.email ?? null,
      avatar_url: fallbackProfile.avatarUrl ?? null,
      auth_provider: providerName,
      platforms: fallbackProfile.platforms,
      region: fallbackProfile.region,
      language: fallbackProfile.language,
      play_schedule: fallbackProfile.playSchedule,
      privacy_public: true,
    },
    { onConflict: 'id', ignoreDuplicates: true }
  );

  if (insertErr) {
    return fallbackProfile;
  }

  return fallbackProfile;
}

export async function persistProfileUpdates(profile: GamerProfile): Promise<AuthActionResult> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { ok: false, error: 'Supabase is not configured.' };
  }

  const { error } = await supabase
    .from('profiles')
    .update({
      username: profile.username,
      display_name: profile.displayName,
      bio: profile.bio,
      platforms: profile.platforms,
      region: profile.region,
      language: profile.language,
      play_schedule: profile.playSchedule,
      privacy_public: profile.privacyPublic,
      updated_at: new Date().toISOString(),
    })
    .eq('id', profile.id);

  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true };
}
