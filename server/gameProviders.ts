import { TtlCache } from './rateLimit.ts';

export type CataloguePlatformFilter =
  | 'all'
  | 'pc'
  | 'android'
  | 'ios'
  | 'playstation'
  | 'xbox'
  | 'nintendo'
  | 'handheld'
  | 'retro';

export type CatalogueSort = 'popularity' | 'release_date' | 'rating';
export type CatalogueCollection =
  | 'all'
  | 'trending'
  | 'featured'
  | 'recent'
  | 'upcoming'
  | 'indie'
  | 'retro';

export type CatalogueMode = 'all' | 'multiplayer' | 'singleplayer';

export interface CatalogueSearchParams {
  search: string;
  exact: boolean;
  platform: CataloguePlatformFilter;
  genre: string;
  year: string;
  minRating: number;
  mode: CatalogueMode;
  collection: CatalogueCollection;
  sort: CatalogueSort;
  page: number;
  pageSize: number;
}

export interface ProviderGameSummary {
  id: string;
  slug: string;
  title: string;
  released: string | null;
  releaseYear: number | null;
  coverImage: string | null;
  genres: string[];
  platforms: string[];
  tags: string[];
  providerRating: number | null;
  providerRatingScale: string;
  ratingsCount: number;
  metacritic: number | null;
  providerSource: 'rawg' | 'igdb' | 'public';
}

export interface ProviderGameDetail extends ProviderGameSummary {
  backgroundImage: string | null;
  description: string;
  developers: string[];
  publishers: string[];
  screenshots: string[];
  website: string | null;
  esrbRating: string | null;
}

export interface CatalogueSearchResult {
  configured: boolean;
  provider: 'rawg' | 'igdb' | 'public' | 'none';
  page: number;
  pageSize: number;
  totalCount: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  games: ProviderGameSummary[];
  cached: boolean;
  message?: string;
}

export interface AutocompleteItem {
  id: string;
  slug: string;
  title: string;
  releaseYear: number | null;
  coverImage: string | null;
  platforms: string[];
}

export interface GameCatalogueProvider {
  readonly name: 'rawg' | 'igdb' | 'public';
  isConfigured(): boolean;
  searchGames(params: CatalogueSearchParams): Promise<CatalogueSearchResult>;
  autocomplete(query: string): Promise<AutocompleteItem[]>;
  getGameDetails(idOrSlug: string): Promise<ProviderGameDetail | null>;
  getRelatedGames(idOrSlug: string): Promise<ProviderGameSummary[]>;
}

const RAWG_PLATFORM_IDS: Record<CataloguePlatformFilter, string | null> = {
  all: null,
  pc: '4',
  android: '21',
  ios: '3',
  playstation: '187,18,16,15,27',
  xbox: '186,1,14,80',
  nintendo: '7,8,9,10,11,13,83',
  handheld: '7,8,9,13,24,43,26,17,19',
  retro: null,
};

const ALLOWED_PLATFORMS = new Set<CataloguePlatformFilter>([
  'all',
  'pc',
  'android',
  'ios',
  'playstation',
  'xbox',
  'nintendo',
  'handheld',
  'retro',
]);

const ALLOWED_SORTS = new Set<CatalogueSort>(['popularity', 'release_date', 'rating']);
const ALLOWED_MODES = new Set<CatalogueMode>(['all', 'multiplayer', 'singleplayer']);
const ALLOWED_COLLECTIONS = new Set<CatalogueCollection>([
  'all',
  'trending',
  'featured',
  'recent',
  'upcoming',
  'indie',
  'retro',
]);

export function sanitizeCatalogueParams(raw: Record<string, unknown>): CatalogueSearchParams {
  const search = typeof raw.search === 'string' ? raw.search.trim().slice(0, 100) : '';
  const exact = raw.exact === 'true' || raw.exact === true;

  const platformRaw = typeof raw.platform === 'string' ? raw.platform.toLowerCase() : 'all';
  const platform = ALLOWED_PLATFORMS.has(platformRaw as CataloguePlatformFilter)
    ? (platformRaw as CataloguePlatformFilter)
    : 'all';

  const genreRaw = typeof raw.genre === 'string' ? raw.genre.trim().toLowerCase() : 'all';
  const genre = /^[a-z0-9-]+$/.test(genreRaw) ? genreRaw : 'all';

  const yearRaw = typeof raw.year === 'string' ? raw.year.trim() : 'all';
  const year = /^\d{4}$/.test(yearRaw) ? yearRaw : 'all';

  const minRatingNum = Number(raw.minRating ?? 0);
  const minRating = Number.isFinite(minRatingNum) ? Math.min(5, Math.max(0, minRatingNum)) : 0;

  const modeRaw = typeof raw.mode === 'string' ? raw.mode.toLowerCase() : 'all';
  const mode = ALLOWED_MODES.has(modeRaw as CatalogueMode) ? (modeRaw as CatalogueMode) : 'all';

  const collectionRaw = typeof raw.collection === 'string' ? raw.collection.toLowerCase() : 'all';
  const collection = ALLOWED_COLLECTIONS.has(collectionRaw as CatalogueCollection)
    ? (collectionRaw as CatalogueCollection)
    : 'all';

  const sortRaw = typeof raw.sort === 'string' ? raw.sort.toLowerCase() : 'popularity';
  const sort = ALLOWED_SORTS.has(sortRaw as CatalogueSort) ? (sortRaw as CatalogueSort) : 'popularity';

  const pageNum = Number(raw.page ?? 1);
  const page = Number.isInteger(pageNum) && pageNum >= 1 ? Math.min(500, pageNum) : 1;

  const pageSizeNum = Number(raw.pageSize ?? 18);
  const pageSize = Number.isInteger(pageSizeNum) && pageSizeNum >= 1 ? Math.min(40, pageSizeNum) : 18;

  return {
    search,
    exact,
    platform,
    genre,
    year,
    minRating,
    mode,
    collection,
    sort,
    page,
    pageSize,
  };
}

export function buildRawgQueryString(params: CatalogueSearchParams, apiKey: string, now = new Date()): URLSearchParams {
  const qs = new URLSearchParams();
  qs.set('key', apiKey);
  qs.set('page', String(params.page));
  qs.set('page_size', String(params.pageSize));

  if (params.search) {
    qs.set('search', params.search);
    if (params.exact) {
      qs.set('search_exact', 'true');
    } else {
      qs.set('search_precise', 'true');
    }
  }

  const platformIds = RAWG_PLATFORM_IDS[params.platform];
  if (platformIds) {
    qs.set('platforms', platformIds);
  }

  const genres = new Set<string>();
  if (params.genre && params.genre !== 'all') {
    genres.add(params.genre);
  }
  if (params.collection === 'indie') {
    genres.add('indie');
  }
  if (genres.size > 0) {
    qs.set('genres', Array.from(genres).join(','));
  }

  const tags = new Set<string>();
  if (params.mode === 'multiplayer') tags.add('multiplayer');
  if (params.mode === 'singleplayer') tags.add('singleplayer');
  if (tags.size > 0) {
    qs.set('tags', Array.from(tags).join(','));
  }

  const formatDate = (d: Date) => d.toISOString().slice(0, 10);
  if (params.year !== 'all') {
    qs.set('dates', `${params.year}-01-01,${params.year}-12-31`);
  } else if (params.platform === 'retro' || params.collection === 'retro') {
    qs.set('dates', '1978-01-01,2005-12-31');
  } else if (params.collection === 'recent') {
    const start = new Date(now.getTime() - 120 * 86_400_000);
    qs.set('dates', `${formatDate(start)},${formatDate(now)}`);
  } else if (params.collection === 'upcoming') {
    const tomorrow = new Date(now.getTime() + 86_400_000);
    const future = new Date(now.getTime() + 365 * 86_400_000);
    qs.set('dates', `${formatDate(tomorrow)},${formatDate(future)}`);
  } else if (params.collection === 'trending') {
    const start = new Date(now.getTime() - 365 * 86_400_000);
    qs.set('dates', `${formatDate(start)},${formatDate(now)}`);
  }

  if (params.minRating > 0) {
    const metacriticFloor = Math.min(95, Math.max(40, Math.round(params.minRating * 20)));
    qs.set('metacritic', `${metacriticFloor},100`);
  }

  if (params.sort === 'release_date') {
    qs.set('ordering', params.collection === 'upcoming' ? 'released' : '-released');
  } else if (params.sort === 'rating') {
    qs.set('ordering', '-rating,-metacritic');
  } else {
    qs.set('ordering', '-added');
  }

  return qs;
}

function mapRawgGameSummary(raw: any): ProviderGameSummary {
  const released = typeof raw.released === 'string' && raw.released ? raw.released : null;
  const releaseYear = released ? Number(released.slice(0, 4)) || null : null;
  return {
    id: String(raw.id),
    slug: String(raw.slug ?? raw.id),
    title: String(raw.name ?? 'Untitled'),
    released,
    releaseYear,
    coverImage: typeof raw.background_image === 'string' ? raw.background_image : null,
    genres: Array.isArray(raw.genres) ? raw.genres.map((g: any) => String(g.name)) : [],
    platforms: Array.isArray(raw.platforms)
      ? raw.platforms.map((p: any) => String(p?.platform?.name ?? '')).filter(Boolean)
      : [],
    tags: Array.isArray(raw.tags) ? raw.tags.slice(0, 6).map((t: any) => String(t.name)) : [],
    providerRating: typeof raw.rating === 'number' && raw.rating > 0 ? raw.rating : null,
    providerRatingScale: 'RAWG / 5',
    ratingsCount: typeof raw.ratings_count === 'number' ? raw.ratings_count : 0,
    metacritic: typeof raw.metacritic === 'number' ? raw.metacritic : null,
    providerSource: 'rawg',
  };
}

export class ProviderUpstreamError extends Error {
  readonly status: number;
  constructor(message: string, status = 502) {
    super(message);
    this.status = status;
  }
}

export class RawgProvider implements GameCatalogueProvider {
  readonly name = 'rawg' as const;
  private readonly searchCache = new TtlCache<CatalogueSearchResult>(180_000, 250);
  private readonly detailCache = new TtlCache<ProviderGameDetail>(300_000, 200);
  private readonly autoCache = new TtlCache<AutocompleteItem[]>(180_000, 200);

  private getApiKey(): string {
    return (process.env.RAWG_API_KEY ?? '').trim();
  }

  isConfigured(): boolean {
    return this.getApiKey().length > 0;
  }

  async searchGames(params: CatalogueSearchParams): Promise<CatalogueSearchResult> {
    const apiKey = this.getApiKey();
    if (!apiKey) {
      return {
        configured: false,
        provider: 'none',
        page: params.page,
        pageSize: params.pageSize,
        totalCount: 0,
        hasNextPage: false,
        hasPreviousPage: false,
        games: [],
        cached: false,
        message: 'RAWG_API_KEY is not configured on the server.',
      };
    }

    const cacheKey = JSON.stringify(params);
    const cached = this.searchCache.get(cacheKey);
    if (cached) {
      return { ...cached, cached: true };
    }

    const qs = buildRawgQueryString(params, apiKey);
    const url = `https://api.rawg.io/api/games?${qs.toString()}`;
    const res = await fetch(url, { headers: { Accept: 'application/json' } });

    if (res.status === 429) {
      throw new ProviderUpstreamError('Game catalogue rate limit reached. Please retry shortly.', 429);
    }
    if (!res.ok) {
      throw new ProviderUpstreamError(`Catalogue upstream returned status ${res.status}.`, 502);
    }

    const data: any = await res.json();
    const games: ProviderGameSummary[] = Array.isArray(data.results)
      ? data.results.map(mapRawgGameSummary)
      : [];

    const result: CatalogueSearchResult = {
      configured: true,
      provider: 'rawg',
      page: params.page,
      pageSize: params.pageSize,
      totalCount: typeof data.count === 'number' ? data.count : games.length,
      hasNextPage: Boolean(data.next),
      hasPreviousPage: Boolean(data.previous),
      games,
      cached: false,
    };

    this.searchCache.set(cacheKey, result);
    return result;
  }

  async autocomplete(query: string): Promise<AutocompleteItem[]> {
    const apiKey = this.getApiKey();
    const clean = query.trim().slice(0, 80);
    if (!apiKey || clean.length < 2) return [];

    const cacheKey = clean.toLowerCase();
    const cached = this.autoCache.get(cacheKey);
    if (cached) return cached;

    const qs = new URLSearchParams({
      key: apiKey,
      search: clean,
      page_size: '6',
      search_precise: 'true',
    });

    const res = await fetch(`https://api.rawg.io/api/games?${qs.toString()}`);
    if (!res.ok) return [];
    const data: any = await res.json();

    const items: AutocompleteItem[] = Array.isArray(data.results)
      ? data.results.map((raw: any) => ({
          id: String(raw.id),
          slug: String(raw.slug ?? raw.id),
          title: String(raw.name ?? 'Untitled'),
          releaseYear: typeof raw.released === 'string' && raw.released ? Number(raw.released.slice(0, 4)) || null : null,
          coverImage: typeof raw.background_image === 'string' ? raw.background_image : null,
          platforms: Array.isArray(raw.platforms)
            ? raw.platforms.slice(0, 3).map((p: any) => String(p?.platform?.name ?? '')).filter(Boolean)
            : [],
        }))
      : [];

    this.autoCache.set(cacheKey, items);
    return items;
  }

  async getGameDetails(idOrSlug: string): Promise<ProviderGameDetail | null> {
    const apiKey = this.getApiKey();
    const safeId = idOrSlug.trim().replace(/[^a-zA-Z0-9_-]/g, '');
    if (!apiKey || !safeId) return null;

    const cached = this.detailCache.get(safeId);
    if (cached) return cached;

    const [detailRes, screensRes] = await Promise.all([
      fetch(`https://api.rawg.io/api/games/${encodeURIComponent(safeId)}?key=${encodeURIComponent(apiKey)}`),
      fetch(`https://api.rawg.io/api/games/${encodeURIComponent(safeId)}/screenshots?key=${encodeURIComponent(apiKey)}&page_size=6`),
    ]);

    if (detailRes.status === 404) return null;
    if (detailRes.status === 429) {
      throw new ProviderUpstreamError('Game catalogue rate limit reached. Please retry shortly.', 429);
    }
    if (!detailRes.ok) {
      throw new ProviderUpstreamError(`Catalogue detail request failed (${detailRes.status}).`, 502);
    }

    const raw: any = await detailRes.json();
    let screenshots: string[] = [];
    if (screensRes.ok) {
      const sData: any = await screensRes.json();
      if (Array.isArray(sData.results)) {
        screenshots = sData.results
          .map((item: any) => (typeof item.image === 'string' ? item.image : null))
          .filter(Boolean);
      }
    }

    const summary = mapRawgGameSummary(raw);
    const detail: ProviderGameDetail = {
      ...summary,
      backgroundImage:
        typeof raw.background_image_additional === 'string' && raw.background_image_additional
          ? raw.background_image_additional
          : summary.coverImage,
      description:
        typeof raw.description_raw === 'string' && raw.description_raw.trim()
          ? raw.description_raw.trim()
          : 'No verified provider description is available for this title.',
      developers: Array.isArray(raw.developers)
        ? raw.developers.map((d: any) => String(d.name)).filter(Boolean)
        : [],
      publishers: Array.isArray(raw.publishers)
        ? raw.publishers.map((p: any) => String(p.name)).filter(Boolean)
        : [],
      screenshots,
      website: typeof raw.website === 'string' && raw.website.startsWith('http') ? raw.website : null,
      esrbRating: raw.esrb_rating?.name ? String(raw.esrb_rating.name) : null,
    };

    this.detailCache.set(safeId, detail);
    return detail;
  }

  async getRelatedGames(idOrSlug: string): Promise<ProviderGameSummary[]> {
    const apiKey = this.getApiKey();
    const safeId = idOrSlug.trim().replace(/[^a-zA-Z0-9_-]/g, '');
    if (!apiKey || !safeId) return [];

    // Try game-series first; fall back to same genre search if empty
    const seriesRes = await fetch(
      `https://api.rawg.io/api/games/${encodeURIComponent(safeId)}/game-series?key=${encodeURIComponent(apiKey)}&page_size=4`
    );
    if (seriesRes.ok) {
      const seriesData: any = await seriesRes.json();
      if (Array.isArray(seriesData.results) && seriesData.results.length > 0) {
        return seriesData.results.slice(0, 4).map(mapRawgGameSummary);
      }
    }

    const detail = await this.getGameDetails(safeId);
    if (!detail || detail.genres.length === 0) return [];
    const genreSlug = detail.genres[0].toLowerCase().replace(/\s+/g, '-');
    const qs = new URLSearchParams({
      key: apiKey,
      genres: genreSlug,
      ordering: '-added',
      page_size: '5',
    });
    const fallbackRes = await fetch(`https://api.rawg.io/api/games?${qs.toString()}`);
    if (!fallbackRes.ok) return [];
    const fallbackData: any = await fallbackRes.json();
    return Array.isArray(fallbackData.results)
      ? fallbackData.results
          .map(mapRawgGameSummary)
          .filter((g: ProviderGameSummary) => g.id !== detail.id)
          .slice(0, 4)
      : [];
  }
}

export class IgdbProvider implements GameCatalogueProvider {
  readonly name = 'igdb' as const;
  private tokenCache: { token: string; expiresAt: number } | null = null;

  isConfigured(): boolean {
    return Boolean(
      (process.env.IGDB_CLIENT_ID ?? '').trim() &&
        (process.env.IGDB_CLIENT_SECRET ?? '').trim()
    );
  }

  private async getTwitchToken(): Promise<string> {
    if (this.tokenCache && this.tokenCache.expiresAt > Date.now() + 30_000) {
      return this.tokenCache.token;
    }
    const clientId = (process.env.IGDB_CLIENT_ID ?? '').trim();
    const clientSecret = (process.env.IGDB_CLIENT_SECRET ?? '').trim();
    const res = await fetch(
      `https://id.twitch.tv/oauth2/token?client_id=${encodeURIComponent(clientId)}&client_secret=${encodeURIComponent(clientSecret)}&grant_type=client_credentials`,
      { method: 'POST' }
    );
    if (!res.ok) {
      throw new ProviderUpstreamError('Twitch OAuth authentication for IGDB failed.', 502);
    }
    const data: any = await res.json();
    this.tokenCache = {
      token: String(data.access_token),
      expiresAt: Date.now() + Number(data.expires_in ?? 3600) * 1000,
    };
    return this.tokenCache.token;
  }

  async searchGames(params: CatalogueSearchParams): Promise<CatalogueSearchResult> {
    if (!this.isConfigured()) {
      return {
        configured: false,
        provider: 'none',
        page: params.page,
        pageSize: params.pageSize,
        totalCount: 0,
        hasNextPage: false,
        hasPreviousPage: false,
        games: [],
        cached: false,
        message: 'IGDB_CLIENT_ID / IGDB_CLIENT_SECRET are not configured on the server.',
      };
    }

    const token = await this.getTwitchToken();
    const clientId = (process.env.IGDB_CLIENT_ID ?? '').trim();
    const offset = (params.page - 1) * params.pageSize;
    const escaped = params.search.replace(/"/g, '');
    const searchClause = escaped ? `search "${escaped}";` : '';
    const body = `${searchClause} fields id,slug,name,first_release_date,cover.url,genres.name,platforms.name,rating,rating_count; limit ${params.pageSize}; offset ${offset};`;

    const res = await fetch('https://api.igdb.com/v4/games', {
      method: 'POST',
      headers: {
        'Client-ID': clientId,
        Authorization: `Bearer ${token}`,
        'Content-Type': 'text/plain',
      },
      body,
    });

    if (!res.ok) {
      throw new ProviderUpstreamError(`IGDB upstream returned status ${res.status}.`, 502);
    }

    const rows: any[] = await res.json();
    const games: ProviderGameSummary[] = rows.map((row) => {
      const releaseDate =
        typeof row.first_release_date === 'number'
          ? new Date(row.first_release_date * 1000).toISOString().slice(0, 10)
          : null;
      const cover =
        typeof row.cover?.url === 'string'
          ? `https:${row.cover.url.replace('t_thumb', 't_cover_big')}`
          : null;
      return {
        id: String(row.id),
        slug: String(row.slug ?? row.id),
        title: String(row.name ?? 'Untitled'),
        released: releaseDate,
        releaseYear: releaseDate ? Number(releaseDate.slice(0, 4)) : null,
        coverImage: cover,
        genres: Array.isArray(row.genres) ? row.genres.map((g: any) => String(g.name)) : [],
        platforms: Array.isArray(row.platforms) ? row.platforms.map((p: any) => String(p.name)) : [],
        tags: [],
        providerRating: typeof row.rating === 'number' ? Math.round((row.rating / 20) * 10) / 10 : null,
        providerRatingScale: 'IGDB / 5',
        ratingsCount: typeof row.rating_count === 'number' ? row.rating_count : 0,
        metacritic: null,
        providerSource: 'igdb',
      };
    });

    return {
      configured: true,
      provider: 'igdb',
      page: params.page,
      pageSize: params.pageSize,
      totalCount: offset + games.length + (games.length === params.pageSize ? params.pageSize : 0),
      hasNextPage: games.length === params.pageSize,
      hasPreviousPage: params.page > 1,
      games,
      cached: false,
    };
  }

  async autocomplete(query: string): Promise<AutocompleteItem[]> {
    const res = await this.searchGames({
      ...sanitizeCatalogueParams({ search: query, pageSize: 6 }),
    });
    return res.games.map((g) => ({
      id: g.id,
      slug: g.slug,
      title: g.title,
      releaseYear: g.releaseYear,
      coverImage: g.coverImage,
      platforms: g.platforms.slice(0, 3),
    }));
  }

  async getGameDetails(): Promise<ProviderGameDetail | null> {
    return null;
  }

  async getRelatedGames(): Promise<ProviderGameSummary[]> {
    return [];
  }
}

export function stripHtmlToText(input: string): string {
  if (!input) return '';
  return input
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|h[1-6]|tr)>/gi, '\n')
    .replace(/<li[^>]*>/gi, '• ')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

export function parsePublicGameId(
  idOrSlug: string
): { source: 'steam' | 'ftg'; id: string } | null {
  const clean = idOrSlug.trim().replace(/[^a-zA-Z0-9_-]/g, '');
  if (!clean) return null;
  if (clean.startsWith('steam-')) {
    const appId = clean.slice('steam-'.length);
    return /^\d+$/.test(appId) ? { source: 'steam', id: appId } : null;
  }
  if (clean.startsWith('ftg-')) {
    const ftgId = clean.slice('ftg-'.length);
    return /^\d+$/.test(ftgId) ? { source: 'ftg', id: ftgId } : null;
  }
  return null;
}

function parseSteamReleaseYear(dateStr: string | undefined): {
  released: string | null;
  releaseYear: number | null;
} {
  if (!dateStr || typeof dateStr !== 'string') {
    return { released: null, releaseYear: null };
  }
  const trimmed = dateStr.trim();
  const yearMatch = trimmed.match(/\b(19\d{2}|20\d{2})\b/);
  const parsedDate = Date.parse(trimmed);
  const released = Number.isFinite(parsedDate)
    ? new Date(parsedDate).toISOString().slice(0, 10)
    : trimmed;
  return {
    released,
    releaseYear: yearMatch ? Number(yearMatch[1]) : null,
  };
}

function mapSteamPlatforms(item: any): string[] {
  const platforms: string[] = [];
  if (item?.windows_available || item?.platforms?.windows) platforms.push('PC (Windows)');
  if (item?.mac_available || item?.platforms?.mac) platforms.push('macOS');
  if (item?.linux_available || item?.platforms?.linux) platforms.push('Linux');
  if (platforms.length === 0) platforms.push('PC');
  return platforms;
}

function mapFreeToGameSummary(raw: any): ProviderGameSummary {
  const released =
    typeof raw.release_date === 'string' && raw.release_date ? raw.release_date : null;
  const yearNum = released ? Number(released.slice(0, 4)) : NaN;
  const releaseYear = Number.isFinite(yearNum) && yearNum > 1970 ? yearNum : null;
  const genreStr = typeof raw.genre === 'string' && raw.genre ? raw.genre.trim() : 'Action';
  const platStr = typeof raw.platform === 'string' ? raw.platform : 'PC (Windows)';
  const platforms = platStr
    .split(',')
    .map((p: string) => p.trim())
    .filter(Boolean);

  return {
    id: `ftg-${raw.id}`,
    slug: `ftg-${raw.id}`,
    title: String(raw.title ?? 'Untitled'),
    released,
    releaseYear,
    coverImage: typeof raw.thumbnail === 'string' ? raw.thumbnail : null,
    genres: [genreStr],
    platforms: platforms.length > 0 ? platforms : ['PC (Windows)'],
    tags: [
      'Free-to-Play',
      ...(genreStr.toLowerCase().includes('mmo') || genreStr.toLowerCase().includes('shooter')
        ? ['Multiplayer']
        : []),
    ],
    providerRating: null,
    providerRatingScale: 'Steam / FreeToGame',
    ratingsCount: 0,
    metacritic: null,
    providerSource: 'public',
  };
}

function mapSteamCategoryItemSummary(
  item: any,
  extraTag?: string
): ProviderGameSummary {
  const appId = String(item.id);
  const cover =
    typeof item.header_image === 'string' && item.header_image
      ? item.header_image
      : typeof item.large_capsule_image === 'string' && item.large_capsule_image
      ? item.large_capsule_image
      : `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${appId}/header.jpg`;

  const tags: string[] = [];
  if (extraTag) tags.push(extraTag);
  if (item.controller_support === 'full') tags.push('Controller Support');
  if (item.final_price === 0) tags.push('Free-to-Play');

  return {
    id: `steam-${appId}`,
    slug: `steam-${appId}`,
    title: String(item.name ?? 'Untitled'),
    released: null,
    releaseYear: null,
    coverImage: cover,
    genres: extraTag === 'Coming Soon' ? ['Upcoming'] : ['Featured Steam'],
    platforms: mapSteamPlatforms(item),
    tags,
    providerRating: null,
    providerRatingScale: 'Steam / Metacritic',
    ratingsCount: 0,
    metacritic: null,
    providerSource: 'public',
  };
}

function mapSteamSearchItemSummary(item: any): ProviderGameSummary {
  const appId = String(item.id);
  const metascoreNum = Number(item.metascore);
  const metacritic =
    Number.isFinite(metascoreNum) && metascoreNum > 0 ? metascoreNum : null;
  const providerRating =
    metacritic !== null ? Math.round((metacritic / 20) * 10) / 10 : null;

  const cover = `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${appId}/header.jpg`;

  return {
    id: `steam-${appId}`,
    slug: `steam-${appId}`,
    title: String(item.name ?? 'Untitled'),
    released: null,
    releaseYear: null,
    coverImage:
      typeof item.tiny_image === 'string' && item.tiny_image.startsWith('http')
        ? cover
        : cover,
    genres: ['PC / Steam'],
    platforms: mapSteamPlatforms(item),
    tags: item.controller_support ? ['Controller Support'] : [],
    providerRating,
    providerRatingScale: 'Metacritic / 5',
    ratingsCount: metacritic ? 1 : 0,
    metacritic,
    providerSource: 'public',
  };
}

function matchesPublicGenre(game: ProviderGameSummary, genreParam: string): boolean {
  if (!genreParam || genreParam === 'all') return true;
  const haystack = [...game.genres, ...game.tags].join(' ').toLowerCase();
  if (genreParam === 'role-playing-games-rpg') {
    return haystack.includes('rpg') || haystack.includes('mmorpg');
  }
  return haystack.includes(genreParam.replace(/-/g, ' '));
}

function matchesPublicPlatform(
  game: ProviderGameSummary,
  platform: CataloguePlatformFilter
): boolean {
  if (platform === 'all') return true;
  const platText = game.platforms.join(' ').toLowerCase();
  const tagText = game.tags.join(' ').toLowerCase();
  if (platform === 'pc') {
    return (
      platText.includes('pc') ||
      platText.includes('windows') ||
      platText.includes('mac') ||
      platText.includes('linux') ||
      platText.includes('browser')
    );
  }
  if (platform === 'handheld') {
    return (
      tagText.includes('controller') ||
      platText.includes('steam') ||
      platText.includes('browser')
    );
  }
  if (platform === 'retro') {
    return game.releaseYear !== null && game.releaseYear <= 2012;
  }
  return platText.includes(platform);
}

export class PublicCatalogueProvider implements GameCatalogueProvider {
  readonly name = 'public' as const;
  private readonly searchCache = new TtlCache<CatalogueSearchResult>(180_000, 200);
  private readonly detailCache = new TtlCache<ProviderGameDetail>(300_000, 200);
  private readonly autoCache = new TtlCache<AutocompleteItem[]>(180_000, 200);
  private readonly ftgFeedCache = new TtlCache<ProviderGameSummary[]>(300_000, 2);
  private readonly steamFeaturedCache = new TtlCache<{
    topSellers: ProviderGameSummary[];
    newReleases: ProviderGameSummary[];
    comingSoon: ProviderGameSummary[];
    specials: ProviderGameSummary[];
  }>(300_000, 2);

  isConfigured(): boolean {
    return true;
  }

  private async getFreeToGameFeed(): Promise<ProviderGameSummary[]> {
    const cached = this.ftgFeedCache.get('all');
    if (cached) return cached;

    try {
      const res = await fetch('https://www.freetogame.com/api/games', {
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) return [];
      const data: any = await res.json();
      if (!Array.isArray(data)) return [];
      const mapped = data.map(mapFreeToGameSummary);
      this.ftgFeedCache.set('all', mapped);
      return mapped;
    } catch {
      return [];
    }
  }

  private async getSteamFeatured() {
    const cached = this.steamFeaturedCache.get('featured');
    if (cached) return cached;

    const empty = {
      topSellers: [] as ProviderGameSummary[],
      newReleases: [] as ProviderGameSummary[],
      comingSoon: [] as ProviderGameSummary[],
      specials: [] as ProviderGameSummary[],
    };

    try {
      const res = await fetch(
        'https://store.steampowered.com/api/featuredcategories?cc=US&l=english',
        { headers: { Accept: 'application/json' } }
      );
      if (!res.ok) return empty;
      const data: any = await res.json();

      const hardwarePattern = /^(steam deck|steam controller|steam link|steam machine|steam frame|valve index|steam gift)/i;
      const dedupeSteam = (items: any[], tag: string): ProviderGameSummary[] => {
        if (!Array.isArray(items)) return [];
        const seen = new Set<string>();
        const list: ProviderGameSummary[] = [];
        for (const item of items) {
          const id = String(item?.id ?? '');
          const name = String(item?.name ?? '');
          if (!id || item?.type !== 0 || seen.has(id) || hardwarePattern.test(name)) continue;
          seen.add(id);
          list.push(mapSteamCategoryItemSummary(item, tag));
        }
        return list;
      };

      const result = {
        topSellers: dedupeSteam(data?.top_sellers?.items, 'Top Seller'),
        newReleases: dedupeSteam(data?.new_releases?.items, 'New Release'),
        comingSoon: dedupeSteam(data?.coming_soon?.items, 'Coming Soon'),
        specials: dedupeSteam(data?.specials?.items, 'Featured'),
      };
      this.steamFeaturedCache.set('featured', result);
      return result;
    } catch {
      return empty;
    }
  }

  private async querySteamStoreSearch(term: string): Promise<ProviderGameSummary[]> {
    const clean = term.trim();
    if (!clean) return [];
    try {
      const qs = new URLSearchParams({
        term: clean,
        l: 'english',
        cc: 'US',
      });
      const res = await fetch(`https://store.steampowered.com/api/storesearch/?${qs.toString()}`, {
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) return [];
      const data: any = await res.json();
      if (!Array.isArray(data.items)) return [];
      return data.items.map(mapSteamSearchItemSummary);
    } catch {
      return [];
    }
  }

  async searchGames(params: CatalogueSearchParams): Promise<CatalogueSearchResult> {
    const cacheKey = JSON.stringify(params);
    const cached = this.searchCache.get(cacheKey);
    if (cached) {
      return { ...cached, cached: true };
    }

    const [ftgFeed, steamFeatured] = await Promise.all([
      this.getFreeToGameFeed(),
      this.getSteamFeatured(),
    ]);

    let pool: ProviderGameSummary[] = [];

    if (params.search) {
      const steamMatches = await this.querySteamStoreSearch(params.search);
      const qLower = params.search.toLowerCase();
      const ftgMatches = ftgFeed.filter((g) =>
        params.exact ? g.title.toLowerCase() === qLower : g.title.toLowerCase().includes(qLower)
      );
      const exactFilteredSteam = params.exact
        ? steamMatches.filter((g) => g.title.toLowerCase() === qLower)
        : steamMatches;

      const combined = [...exactFilteredSteam, ...ftgMatches];
      const seenTitles = new Set<string>();
      for (const item of combined) {
        const key = item.title.toLowerCase();
        if (!seenTitles.has(key)) {
          seenTitles.add(key);
          pool.push(item);
        }
      }
    } else if (params.collection === 'upcoming') {
      pool = [...steamFeatured.comingSoon];
    } else if (params.collection === 'recent') {
      const recentFtg = [...ftgFeed]
        .filter((g) => g.releaseYear !== null && g.releaseYear >= 2023)
        .sort((a, b) => (b.released ?? '').localeCompare(a.released ?? ''));
      pool = [...steamFeatured.newReleases, ...recentFtg];
    } else if (params.collection === 'featured') {
      pool = [...steamFeatured.topSellers, ...steamFeatured.specials, ...ftgFeed.slice(0, 40)];
    } else if (params.collection === 'trending') {
      pool = [...steamFeatured.topSellers, ...steamFeatured.newReleases, ...ftgFeed.slice(0, 30)];
    } else if (params.collection === 'indie') {
      const steamIndies = await this.querySteamStoreSearch('indie');
      pool = [...steamIndies, ...ftgFeed];
    } else if (params.collection === 'retro' || params.platform === 'retro') {
      const steamClassic = await this.querySteamStoreSearch('classic');
      const classicFtg = ftgFeed.filter((g) => g.releaseYear !== null && g.releaseYear <= 2012);
      pool = [...classicFtg, ...steamClassic];
    } else if (params.genre !== 'all') {
      const genreTerm =
        params.genre === 'role-playing-games-rpg'
          ? 'rpg'
          : params.genre.replace(/-/g, ' ');
      const steamGenre = await this.querySteamStoreSearch(genreTerm);
      const ftgGenre = ftgFeed.filter((g) => matchesPublicGenre(g, params.genre));
      pool = [...ftgGenre, ...steamGenre];
    } else {
      pool = [
        ...steamFeatured.topSellers,
        ...steamFeatured.newReleases,
        ...ftgFeed,
      ];
    }

    // Deduplicate pool by id
    const byId = new Map<string, ProviderGameSummary>();
    for (const item of pool) {
      if (!byId.has(item.id)) {
        byId.set(item.id, item);
      }
    }
    let filtered = Array.from(byId.values());

    // Apply platform filter
    filtered = filtered.filter((g) => matchesPublicPlatform(g, params.platform));

    // Apply genre filter
    if (params.genre !== 'all' && params.search) {
      filtered = filtered.filter((g) => matchesPublicGenre(g, params.genre));
    } else if (params.genre !== 'all' && !params.search) {
      const strictGenre = filtered.filter((g) => matchesPublicGenre(g, params.genre));
      if (strictGenre.length > 0) filtered = strictGenre;
    }

    // Apply year filter
    if (params.year !== 'all') {
      const targetYear = Number(params.year);
      filtered = filtered.filter((g) => g.releaseYear === targetYear);
    }

    // Apply mode filter
    if (params.mode === 'multiplayer') {
      filtered = filtered.filter((g) => {
        const text = [...g.genres, ...g.tags].join(' ').toLowerCase();
        return (
          text.includes('multiplayer') ||
          text.includes('mmo') ||
          text.includes('shooter') ||
          text.includes('battle royale') ||
          text.includes('moba')
        );
      });
    } else if (params.mode === 'singleplayer') {
      filtered = filtered.filter((g) => {
        const text = [...g.genres, ...g.tags].join(' ').toLowerCase();
        return !text.includes('mmorpg') && !text.includes('moba');
      });
    }

    // Apply verified rating filter when minRating > 0
    if (params.minRating > 0) {
      filtered = filtered.filter(
        (g) => g.providerRating !== null && g.providerRating >= params.minRating
      );
    }

    // Sort
    if (params.sort === 'release_date') {
      filtered.sort((a, b) => (b.released ?? '0000').localeCompare(a.released ?? '0000'));
    } else if (params.sort === 'rating') {
      filtered.sort((a, b) => (b.providerRating ?? -1) - (a.providerRating ?? -1));
    }

    const totalCount = filtered.length;
    const start = (params.page - 1) * params.pageSize;
    const pageGames = filtered.slice(start, start + params.pageSize);

    const result: CatalogueSearchResult = {
      configured: true,
      provider: 'public',
      page: params.page,
      pageSize: params.pageSize,
      totalCount,
      hasNextPage: start + params.pageSize < totalCount,
      hasPreviousPage: params.page > 1 && totalCount > 0,
      games: pageGames,
      cached: false,
    };

    this.searchCache.set(cacheKey, result);
    return result;
  }

  async autocomplete(query: string): Promise<AutocompleteItem[]> {
    const clean = query.trim().slice(0, 80);
    if (clean.length < 2) return [];

    const cacheKey = clean.toLowerCase();
    const cached = this.autoCache.get(cacheKey);
    if (cached) return cached;

    const [steamItems, ftgFeed] = await Promise.all([
      this.querySteamStoreSearch(clean),
      this.getFreeToGameFeed(),
    ]);

    const qLower = clean.toLowerCase();
    const ftgMatches = ftgFeed
      .filter((g) => g.title.toLowerCase().includes(qLower))
      .slice(0, 3);

    const combined = [...steamItems.slice(0, 5), ...ftgMatches];
    const seen = new Set<string>();
    const items: AutocompleteItem[] = [];

    for (const g of combined) {
      const k = g.title.toLowerCase();
      if (seen.has(k)) continue;
      seen.add(k);
      items.push({
        id: g.id,
        slug: g.slug,
        title: g.title,
        releaseYear: g.releaseYear,
        coverImage: g.coverImage,
        platforms: g.platforms.slice(0, 3),
      });
      if (items.length >= 6) break;
    }

    this.autoCache.set(cacheKey, items);
    return items;
  }

  async getGameDetails(idOrSlug: string): Promise<ProviderGameDetail | null> {
    const safeSlug = idOrSlug.trim().replace(/[^a-zA-Z0-9_-]/g, '');
    if (!safeSlug) return null;

    const cached = this.detailCache.get(safeSlug);
    if (cached) return cached;

    let parsed = parsePublicGameId(safeSlug);
    if (!parsed) {
      // Fallback: look up by search if an unprefixed slug was passed
      const searchHits = await this.querySteamStoreSearch(safeSlug.replace(/-/g, ' '));
      if (searchHits.length > 0) {
        parsed = parsePublicGameId(searchHits[0].id);
      }
    }
    if (!parsed) return null;

    if (parsed.source === 'ftg') {
      const res = await fetch(
        `https://www.freetogame.com/api/game?id=${encodeURIComponent(parsed.id)}`,
        { headers: { Accept: 'application/json' } }
      );
      if (res.status === 404) return null;
      if (!res.ok) {
        throw new ProviderUpstreamError(`Catalogue detail request failed (${res.status}).`, 502);
      }
      const raw: any = await res.json();
      if (!raw || !raw.id) return null;

      const summary = mapFreeToGameSummary(raw);
      const detail: ProviderGameDetail = {
        ...summary,
        backgroundImage:
          Array.isArray(raw.screenshots) && raw.screenshots[0]?.image
            ? String(raw.screenshots[0].image)
            : summary.coverImage,
        description:
          stripHtmlToText(String(raw.description ?? raw.short_description ?? '')) ||
          'No description available for this title.',
        developers: raw.developer ? [String(raw.developer)] : [],
        publishers: raw.publisher ? [String(raw.publisher)] : [],
        screenshots: Array.isArray(raw.screenshots)
          ? raw.screenshots
              .map((s: any) => (typeof s?.image === 'string' ? s.image : null))
              .filter(Boolean)
          : [],
        website:
          typeof raw.game_url === 'string' && raw.game_url.startsWith('http')
            ? raw.game_url
            : null,
        esrbRating: null,
      };
      this.detailCache.set(safeSlug, detail);
      return detail;
    }

    // Steam Store appdetails
    const res = await fetch(
      `https://store.steampowered.com/api/appdetails?appids=${encodeURIComponent(parsed.id)}&l=english`,
      { headers: { Accept: 'application/json' } }
    );
    if (res.status === 429) {
      throw new ProviderUpstreamError('Game catalogue rate limit reached. Please retry shortly.', 429);
    }
    if (!res.ok) {
      throw new ProviderUpstreamError(`Catalogue detail request failed (${res.status}).`, 502);
    }
    const payload: any = await res.json();
    const entry = payload?.[parsed.id];
    if (!entry?.success || !entry?.data) return null;

    const raw = entry.data;
    const { released, releaseYear } = parseSteamReleaseYear(raw.release_date?.date);
    const metacriticScore =
      typeof raw.metacritic?.score === 'number' && raw.metacritic.score > 0
        ? raw.metacritic.score
        : null;
    const providerRating =
      metacriticScore !== null ? Math.round((metacriticScore / 20) * 10) / 10 : null;

    const descriptionText =
      stripHtmlToText(String(raw.about_the_game ?? raw.detailed_description ?? '')) ||
      stripHtmlToText(String(raw.short_description ?? '')) ||
      'No description available for this title.';

    const detail: ProviderGameDetail = {
      id: `steam-${parsed.id}`,
      slug: `steam-${parsed.id}`,
      title: String(raw.name ?? 'Untitled'),
      released,
      releaseYear,
      coverImage: typeof raw.header_image === 'string' ? raw.header_image : null,
      genres: Array.isArray(raw.genres)
        ? raw.genres.map((g: any) => String(g.description ?? g.name ?? '')).filter(Boolean)
        : [],
      platforms: mapSteamPlatforms(raw),
      tags: Array.isArray(raw.categories)
        ? raw.categories
            .slice(0, 6)
            .map((c: any) => String(c.description ?? ''))
            .filter(Boolean)
        : [],
      providerRating,
      providerRatingScale: 'Metacritic / 5',
      ratingsCount: typeof raw.recommendations?.total === 'number' ? raw.recommendations.total : 0,
      metacritic: metacriticScore,
      providerSource: 'public',
      backgroundImage:
        typeof raw.background === 'string' && raw.background
          ? raw.background
          : typeof raw.header_image === 'string'
          ? raw.header_image
          : null,
      description: descriptionText,
      developers: Array.isArray(raw.developers)
        ? raw.developers.map((d: any) => String(d)).filter(Boolean)
        : [],
      publishers: Array.isArray(raw.publishers)
        ? raw.publishers.map((p: any) => String(p)).filter(Boolean)
        : [],
      screenshots: Array.isArray(raw.screenshots)
        ? raw.screenshots
            .slice(0, 6)
            .map((s: any) => (typeof s?.path_full === 'string' ? s.path_full : null))
            .filter(Boolean)
        : [],
      website:
        typeof raw.website === 'string' && raw.website.startsWith('http')
          ? raw.website
          : `https://store.steampowered.com/app/${parsed.id}`,
      esrbRating: raw.required_age ? `Age ${raw.required_age}+` : null,
    };

    this.detailCache.set(safeSlug, detail);
    return detail;
  }

  async getRelatedGames(idOrSlug: string): Promise<ProviderGameSummary[]> {
    const detail = await this.getGameDetails(idOrSlug);
    if (!detail) return [];

    const primaryGenre = detail.genres[0]?.toLowerCase() ?? '';
    const ftgFeed = await this.getFreeToGameFeed();
    const matches = primaryGenre
      ? ftgFeed.filter(
          (g) =>
            g.id !== detail.id &&
            g.genres.some((gg) => gg.toLowerCase().includes(primaryGenre.split(' ')[0]))
        )
      : ftgFeed.filter((g) => g.id !== detail.id);

    if (matches.length >= 4) {
      return matches.slice(0, 4);
    }

    const searchTerm = detail.genres[0] || detail.title.split(' ')[0];
    const steamMatches = await this.querySteamStoreSearch(searchTerm);
    const combined = [...matches, ...steamMatches.filter((g) => g.id !== detail.id)];
    return combined.slice(0, 4);
  }
}

export class GameProviderRegistry {
  private readonly rawg = new RawgProvider();
  private readonly igdb = new IgdbProvider();
  private readonly publicCatalogue = new PublicCatalogueProvider();

  getActiveProvider(): GameCatalogueProvider {
    if (this.rawg.isConfigured()) return this.rawg;
    if (this.igdb.isConfigured()) return this.igdb;
    return this.publicCatalogue;
  }

  getStatus() {
    const active = this.getActiveProvider();
    return {
      rawgConfigured: this.rawg.isConfigured(),
      igdbConfigured: this.igdb.isConfigured(),
      publicFallbackActive: active.name === 'public',
      activeProvider: active.name,
    };
  }
}
