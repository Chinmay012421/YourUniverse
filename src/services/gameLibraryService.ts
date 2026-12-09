import { getSupabaseClient } from '../integrations/supabaseClient';
import { GameLibraryListStatus, UserGameEntry, UserGameReviewRecord } from '../types';
import { fetchCloudGameReviews } from './cloudApiService';

export async function fetchUserGameLibrary(userId: string): Promise<UserGameEntry[]> {
  const supabase = getSupabaseClient();
  if (!supabase || !userId) return [];

  const { data, error } = await supabase
    .from('user_games')
    .select('*')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false });

  if (error || !Array.isArray(data)) return [];

  return data.map((row: any) => ({
    id: String(row.id),
    externalGameId: String(row.external_game_id ?? row.game_id ?? ''),
    providerSource: (row.provider_source ?? 'public') as 'rawg' | 'igdb' | 'public' | 'demo',
    gameTitle: String(row.game_title ?? 'Untitled'),
    gameCover: row.game_cover ?? null,
    gamePlatforms: Array.isArray(row.game_platforms) ? row.game_platforms : [],
    isFavorite: Boolean(row.is_favorite),
    listStatus: (row.list_status ?? 'want_to_play') as GameLibraryListStatus,
    rating: typeof row.rating === 'number' ? row.rating : null,
    reviewText: row.review_text ?? null,
    updatedAt: String(row.updated_at ?? new Date().toISOString()),
  }));
}

export async function upsertUserGameLibraryEntry(
  userId: string,
  entry: Omit<UserGameEntry, 'id' | 'updatedAt'>
): Promise<{ ok: boolean; error?: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { ok: false, error: 'Sign in with a configured Supabase project to save lists.' };
  }

  const { error } = await supabase.from('user_games').upsert(
    {
      user_id: userId,
      external_game_id: entry.externalGameId,
      provider_source: entry.providerSource,
      game_title: entry.gameTitle,
      game_cover: entry.gameCover,
      game_platforms: entry.gamePlatforms,
      is_favorite: entry.isFavorite,
      list_status: entry.listStatus,
      rating: entry.rating,
      review_text: entry.reviewText,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,provider_source,external_game_id' }
  );

  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

export async function fetchGameReviewsFromSupabase(
  externalGameId: string,
  providerSource: string
): Promise<UserGameReviewRecord[]> {
  const supabase = getSupabaseClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from('user_games')
    .select('id, rating, review_text, updated_at, profiles(username)')
    .eq('external_game_id', externalGameId)
    .eq('provider_source', providerSource)
    .not('review_text', 'is', null)
    .order('updated_at', { ascending: false })
    .limit(25);

  if (error || !Array.isArray(data)) return [];

  return data.map((row: any) => ({
    id: String(row.id),
    authorUsername: row.profiles?.username ? String(row.profiles.username) : 'YourUniverse Player',
    rating: typeof row.rating === 'number' ? row.rating : 5,
    reviewText: String(row.review_text ?? ''),
    createdAt: new Date(row.updated_at).toLocaleDateString(),
  }));
}

export async function fetchGameReviews(
  externalGameId: string,
  providerSource: string
): Promise<UserGameReviewRecord[]> {
  const [cloudReviews, supabaseReviews] = await Promise.all([
    fetchCloudGameReviews(externalGameId, providerSource),
    fetchGameReviewsFromSupabase(externalGameId, providerSource),
  ]);
  if (supabaseReviews.length === 0) return cloudReviews;
  const seen = new Set(cloudReviews.map((r) => `${r.authorUsername}:${r.reviewText}`));
  return [
    ...cloudReviews,
    ...supabaseReviews.filter((r) => !seen.has(`${r.authorUsername}:${r.reviewText}`)),
  ];
}
