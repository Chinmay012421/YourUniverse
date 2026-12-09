import {
  GameLibraryListStatus,
  GamerProfile,
  PlatformType,
  UserGameEntry,
} from '../types/index.ts';

const VALID_PLATFORMS = new Set<PlatformType>(['PC', 'Console', 'Mobile']);
const VALID_LIST_STATUSES = new Set<GameLibraryListStatus>([
  'favorite',
  'playing',
  'completed',
  'want_to_play',
  'dropped',
]);
const VALID_PROVIDERS = new Set<'rawg' | 'igdb' | 'public' | 'demo'>([
  'rawg',
  'igdb',
  'public',
  'demo',
]);

export interface CloudUserRowLike {
  uid: string;
  email: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  bio: string;
  platforms: string[];
  favoriteGames: string[];
  interests: string[];
  region: string;
  language: string;
  playSchedule: string;
  privacyPublic: boolean;
  showActivity: boolean;
  role: string;
}

export interface CloudUserGameRowLike {
  id: number | string;
  externalGameId: string;
  providerSource: string;
  gameTitle: string;
  gameCover: string | null;
  gamePlatforms: string[];
  isFavorite: boolean;
  listStatus: string;
  rating: number | null;
  reviewText: string | null;
  updatedAt: Date | string;
}

export function normalizePlatformList(platforms: unknown): PlatformType[] {
  if (!Array.isArray(platforms)) return ['PC'];
  const filtered = platforms.filter(
    (p): p is PlatformType => typeof p === 'string' && VALID_PLATFORMS.has(p as PlatformType)
  );
  return filtered.length > 0 ? Array.from(new Set(filtered)) : ['PC'];
}

export function mapCloudUserToProfile(row: CloudUserRowLike): GamerProfile {
  return {
    id: row.uid,
    username: row.username,
    displayName: row.displayName,
    email: row.email,
    authProvider: 'google',
    avatarUrl: row.avatarUrl ?? undefined,
    bio: row.bio ?? '',
    platforms: normalizePlatformList(row.platforms),
    favoriteGames: Array.isArray(row.favoriteGames) ? row.favoriteGames : [],
    interests: Array.isArray(row.interests) ? row.interests : [],
    region: row.region || 'Global',
    language: row.language || 'English',
    playSchedule: row.playSchedule || 'Flexible',
    followers: 0,
    following: 0,
    privacyPublic: Boolean(row.privacyPublic),
    showActivity: Boolean(row.showActivity ?? true),
    role: row.role === 'admin' ? 'admin' : 'member',
    stats: {
      tournamentsPlayed: 0,
      matchesVerified: 0,
      communitiesJoined: 0,
      achievementsUnlocked: 0,
    },
  };
}

export function mapCloudGameToLibraryEntry(row: CloudUserGameRowLike): UserGameEntry {
  const provider = VALID_PROVIDERS.has(row.providerSource as 'rawg' | 'igdb' | 'public' | 'demo')
    ? (row.providerSource as 'rawg' | 'igdb' | 'public' | 'demo')
    : 'public';
  const listStatus = VALID_LIST_STATUSES.has(row.listStatus as GameLibraryListStatus)
    ? (row.listStatus as GameLibraryListStatus)
    : 'want_to_play';

  return {
    id: String(row.id),
    externalGameId: String(row.externalGameId),
    providerSource: provider,
    gameTitle: String(row.gameTitle),
    gameCover: row.gameCover ?? null,
    gamePlatforms: Array.isArray(row.gamePlatforms) ? row.gamePlatforms : [],
    isFavorite: Boolean(row.isFavorite),
    listStatus,
    rating: typeof row.rating === 'number' ? row.rating : null,
    reviewText: row.reviewText ?? null,
    updatedAt:
      row.updatedAt instanceof Date
        ? row.updatedAt.toISOString()
        : String(row.updatedAt ?? new Date().toISOString()),
  };
}

export function sanitizeCloudProfileInput(body: unknown):
  | {
      ok: true;
      data: {
        username: string;
        displayName: string;
        bio: string;
        platforms: PlatformType[];
        region: string;
        language: string;
        playSchedule: string;
        privacyPublic: boolean;
        showActivity: boolean;
      };
    }
  | { ok: false; error: string } {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'Invalid profile payload.' };
  }
  const raw = body as Record<string, unknown>;
  const username = typeof raw.username === 'string' ? raw.username.trim() : '';
  if (!/^[a-zA-Z0-9_-]{3,32}$/.test(username)) {
    return {
      ok: false,
      error: 'Username must be 3–32 characters using letters, numbers, underscores, or hyphens.',
    };
  }
  const displayName = typeof raw.displayName === 'string' ? raw.displayName.trim() : '';
  if (displayName.length < 1 || displayName.length > 48) {
    return { ok: false, error: 'Display name must be between 1 and 48 characters.' };
  }

  return {
    ok: true,
    data: {
      username,
      displayName,
      bio: typeof raw.bio === 'string' ? raw.bio.trim().slice(0, 400) : '',
      platforms: normalizePlatformList(raw.platforms),
      region: typeof raw.region === 'string' && raw.region.trim() ? raw.region.trim().slice(0, 40) : 'Global',
      language:
        typeof raw.language === 'string' && raw.language.trim()
          ? raw.language.trim().slice(0, 40)
          : 'English',
      playSchedule:
        typeof raw.playSchedule === 'string' && raw.playSchedule.trim()
          ? raw.playSchedule.trim().slice(0, 60)
          : 'Flexible',
      privacyPublic: raw.privacyPublic !== false,
      showActivity: raw.showActivity !== false,
    },
  };
}

export function sanitizeCloudLibraryEntryInput(body: unknown):
  | {
      ok: true;
      data: {
        externalGameId: string;
        providerSource: 'rawg' | 'igdb' | 'public' | 'demo';
        gameTitle: string;
        gameCover: string | null;
        gamePlatforms: string[];
        isFavorite: boolean;
        listStatus: GameLibraryListStatus;
        rating: number | null;
        reviewText: string | null;
      };
    }
  | { ok: false; error: string } {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'Invalid game library payload.' };
  }
  const raw = body as Record<string, unknown>;
  const externalGameId = typeof raw.externalGameId === 'string' ? raw.externalGameId.trim() : '';
  if (!externalGameId || externalGameId.length > 100) {
    return { ok: false, error: 'A valid game identifier is required.' };
  }
  const providerSource =
    typeof raw.providerSource === 'string' &&
    VALID_PROVIDERS.has(raw.providerSource as 'rawg' | 'igdb' | 'public' | 'demo')
      ? (raw.providerSource as 'rawg' | 'igdb' | 'public' | 'demo')
      : null;
  if (!providerSource) {
    return { ok: false, error: 'Unsupported catalogue provider source.' };
  }
  const gameTitle = typeof raw.gameTitle === 'string' ? raw.gameTitle.trim() : '';
  if (!gameTitle) {
    return { ok: false, error: 'Game title is required.' };
  }
  const listStatus =
    typeof raw.listStatus === 'string' &&
    VALID_LIST_STATUSES.has(raw.listStatus as GameLibraryListStatus)
      ? (raw.listStatus as GameLibraryListStatus)
      : 'want_to_play';

  let rating: number | null = null;
  if (raw.rating !== null && raw.rating !== undefined) {
    const parsed = Number(raw.rating);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 5) {
      return { ok: false, error: 'Rating must be an integer between 1 and 5.' };
    }
    rating = parsed;
  }

  let gameCover: string | null = null;
  if (typeof raw.gameCover === 'string' && raw.gameCover.trim()) {
    const trimmed = raw.gameCover.trim();
    if (/^https?:\/\//i.test(trimmed)) {
      gameCover = trimmed.slice(0, 500);
    }
  }

  const gamePlatforms = Array.isArray(raw.gamePlatforms)
    ? raw.gamePlatforms
        .filter((p): p is string => typeof p === 'string' && p.trim().length > 0)
        .map((p) => p.trim().slice(0, 40))
        .slice(0, 8)
    : [];

  const reviewText =
    typeof raw.reviewText === 'string' && raw.reviewText.trim()
      ? raw.reviewText.trim().slice(0, 1200)
      : null;

  return {
    ok: true,
    data: {
      externalGameId,
      providerSource,
      gameTitle: gameTitle.slice(0, 140),
      gameCover,
      gamePlatforms,
      isFavorite: Boolean(raw.isFavorite),
      listStatus,
      rating,
      reviewText,
    },
  };
}
