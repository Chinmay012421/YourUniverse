import { firebaseAuth } from '../lib/firebase';
import {
  GamerProfile,
  UserGameEntry,
  UserGameReviewRecord,
} from '../types';

async function getBearerHeaders(): Promise<Record<string, string>> {
  const user = firebaseAuth.currentUser;
  if (!user) {
    throw new Error('Sign in with Google to continue.');
  }
  // Keep ID tokens strictly in memory on demand — never persist to localStorage
  const token = await user.getIdToken();
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
}

export async function fetchCloudMe(): Promise<{
  profile: GamerProfile;
  library: UserGameEntry[];
}> {
  const headers = await getBearerHeaders();
  const res = await fetch('/api/cloud/me', { headers });
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(payload.error || 'Unable to load your Cloud SQL profile.');
  }
  return {
    profile: payload.profile as GamerProfile,
    library: Array.isArray(payload.library) ? (payload.library as UserGameEntry[]) : [],
  };
}

export async function saveCloudProfile(
  profile: GamerProfile
): Promise<{ ok: true; profile: GamerProfile } | { ok: false; error: string }> {
  try {
    const headers = await getBearerHeaders();
    const res = await fetch('/api/cloud/profile', {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        username: profile.username,
        displayName: profile.displayName,
        bio: profile.bio,
        platforms: profile.platforms,
        region: profile.region,
        language: profile.language,
        playSchedule: profile.playSchedule,
        privacyPublic: profile.privacyPublic,
        showActivity: profile.showActivity,
      }),
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, error: payload.error || 'Unable to save profile.' };
    }
    return { ok: true, profile: payload.profile as GamerProfile };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to save profile.',
    };
  }
}

export async function saveCloudLibraryEntry(
  entry: Omit<UserGameEntry, 'id' | 'updatedAt'>
): Promise<{ ok: true; library: UserGameEntry[] } | { ok: false; error: string }> {
  try {
    const headers = await getBearerHeaders();
    const res = await fetch('/api/cloud/library', {
      method: 'POST',
      headers,
      body: JSON.stringify(entry),
    });
    const payload = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, error: payload.error || 'Unable to save game to library.' };
    }
    return {
      ok: true,
      library: Array.isArray(payload.library) ? (payload.library as UserGameEntry[]) : [],
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to save game to library.',
    };
  }
}

export async function fetchCloudGameReviews(
  externalGameId: string,
  providerSource: string
): Promise<UserGameReviewRecord[]> {
  try {
    const qs = new URLSearchParams({ externalGameId, providerSource });
    const res = await fetch(`/api/cloud/reviews?${qs.toString()}`);
    if (!res.ok) return [];
    const payload = await res.json().catch(() => ({}));
    return Array.isArray(payload.reviews)
      ? (payload.reviews as UserGameReviewRecord[])
      : [];
  } catch {
    return [];
  }
}
