import {
  AutocompleteItem,
  CatalogueCollection,
  CatalogueMode,
  CataloguePlatformFilter,
  CatalogueSearchResult,
  CatalogueSort,
  ProviderGameDetail,
  ProviderGameSummary,
} from '../types';

export interface CatalogueQueryInput {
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

export async function searchCatalogueGames(
  input: CatalogueQueryInput,
  signal?: AbortSignal
): Promise<CatalogueSearchResult> {
  const qs = new URLSearchParams({
    search: input.search,
    exact: String(input.exact),
    platform: input.platform,
    genre: input.genre,
    year: input.year,
    minRating: String(input.minRating),
    mode: input.mode,
    collection: input.collection,
    sort: input.sort,
    page: String(input.page),
    pageSize: String(input.pageSize),
  });

  const res = await fetch(`/api/games?${qs.toString()}`, { signal });
  if (res.status === 429) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || 'Rate limit reached. Please wait a moment and retry.');
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Catalogue request failed (${res.status}).`);
  }
  return res.json();
}

export async function fetchCatalogueAutocomplete(
  query: string,
  signal?: AbortSignal
): Promise<{ configured: boolean; items: AutocompleteItem[] }> {
  if (query.trim().length < 2) {
    return { configured: true, items: [] };
  }
  const res = await fetch(
    `/api/games/autocomplete?q=${encodeURIComponent(query.trim())}`,
    { signal }
  );
  if (!res.ok) {
    return { configured: true, items: [] };
  }
  return res.json();
}

export async function fetchCatalogueGameDetail(
  idOrSlug: string,
  signal?: AbortSignal
): Promise<{ game: ProviderGameDetail; related: ProviderGameSummary[] }> {
  const [detailRes, relatedRes] = await Promise.all([
    fetch(`/api/games/${encodeURIComponent(idOrSlug)}`, { signal }),
    fetch(`/api/games/${encodeURIComponent(idOrSlug)}/related`, { signal }),
  ]);

  if (!detailRes.ok) {
    const body = await detailRes.json().catch(() => ({}));
    throw new Error(body.error || 'Unable to load game details from connected provider.');
  }
  const detailData = await detailRes.json();
  const relatedData = relatedRes.ok ? await relatedRes.json() : { games: [] };
  return {
    game: detailData.game,
    related: Array.isArray(relatedData.games) ? relatedData.games : [],
  };
}
