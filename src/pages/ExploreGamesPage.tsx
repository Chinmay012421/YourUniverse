import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Heart,
  Info,
  Search,
  Star,
} from 'lucide-react';
import { ImageWithFallback } from '../components/ImageWithFallback';
import {
  EmptyState,
  ErrorState,
  SectionHeader,
  SkeletonCardGrid,
} from '../components/StatePrimitives';
import {
  fetchCatalogueAutocomplete,
  fetchCatalogueGameDetail,
  searchCatalogueGames,
} from '../services/catalogueApi';
import { fetchGameReviews } from '../services/gameLibraryService';
import {
  AutocompleteItem,
  CatalogueCollection,
  CatalogueMode,
  CataloguePlatformFilter,
  CatalogueSearchResult,
  CatalogueSort,
  GameItem,
  GameLibraryListStatus,
  ProviderGameDetail,
  ProviderGameSummary,
  UserGameEntry,
  UserGameReviewRecord,
} from '../types';
import { filterGames } from '../utils/filtering';

interface ExploreGamesPageProps {
  demoGames: GameItem[];
  favoriteDemoGameIds: string[];
  selectedDemoGameId: string | null;
  onSelectDemoGame: (id: string | null) => void;
  onToggleDemoFavorite: (id: string) => void;
  onAddDemoReview: (gameId: string, rating: number, comment: string) => void;
  isAuthenticated: boolean;
  userLibrary: UserGameEntry[];
  onSaveLibraryEntry: (entry: Omit<UserGameEntry, 'id' | 'updatedAt'>) => Promise<void>;
  onRequireAuth: () => void;
}

const PLATFORM_OPTIONS: { id: CataloguePlatformFilter; label: string }[] = [
  { id: 'all', label: 'All Platforms' },
  { id: 'pc', label: 'PC' },
  { id: 'android', label: 'Android' },
  { id: 'ios', label: 'iOS' },
  { id: 'playstation', label: 'PlayStation' },
  { id: 'xbox', label: 'Xbox' },
  { id: 'nintendo', label: 'Nintendo' },
  { id: 'handheld', label: 'Handheld' },
  { id: 'retro', label: 'Classic & Retro' },
];

const COLLECTION_OPTIONS: { id: CatalogueCollection; label: string }[] = [
  { id: 'all', label: 'All Releases' },
  { id: 'trending', label: 'Trending' },
  { id: 'featured', label: 'Featured' },
  { id: 'recent', label: 'Recently Released' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'indie', label: 'Indie' },
  { id: 'retro', label: 'Classic & Retro' },
];

const GENRE_OPTIONS: { id: string; label: string }[] = [
  { id: 'all', label: 'All Genres' },
  { id: 'action', label: 'Action' },
  { id: 'indie', label: 'Indie' },
  { id: 'adventure', label: 'Adventure' },
  { id: 'role-playing-games-rpg', label: 'RPG' },
  { id: 'strategy', label: 'Strategy' },
  { id: 'shooter', label: 'Shooter' },
  { id: 'simulation', label: 'Simulation' },
  { id: 'puzzle', label: 'Puzzle' },
  { id: 'racing', label: 'Racing' },
  { id: 'sports', label: 'Sports' },
  { id: 'fighting', label: 'Fighting' },
  { id: 'platformer', label: 'Platformer' },
  { id: 'arcade', label: 'Arcade' },
];

const LIST_STATUS_OPTIONS: { id: GameLibraryListStatus; label: string }[] = [
  { id: 'favorite', label: 'Favourite Games' },
  { id: 'playing', label: 'Currently Playing' },
  { id: 'completed', label: 'Completed Games' },
  { id: 'want_to_play', label: 'Want to Play' },
  { id: 'dropped', label: 'Dropped Games' },
];

export function ExploreGamesPage({
  demoGames,
  favoriteDemoGameIds,
  selectedDemoGameId,
  onSelectDemoGame,
  onToggleDemoFavorite,
  onAddDemoReview,
  isAuthenticated,
  userLibrary,
  onSaveLibraryEntry,
  onRequireAuth,
}: ExploreGamesPageProps) {
  // Live API search & filter state
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [exactMatch, setExactMatch] = useState(false);
  const [platform, setPlatform] = useState<CataloguePlatformFilter>('all');
  const [genre, setGenre] = useState('all');
  const [year, setYear] = useState('all');
  const [minRating, setMinRating] = useState(0);
  const [mode, setMode] = useState<CatalogueMode>('all');
  const [collection, setCollection] = useState<CatalogueCollection>('all');
  const [sort, setSort] = useState<CatalogueSort>('popularity');
  const [page, setPage] = useState(1);

  const [catalogueResult, setCatalogueResult] = useState<CatalogueSearchResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  // Autocomplete dropdown
  const [autocompleteItems, setAutocompleteItems] = useState<AutocompleteItem[]>([]);
  const [showAutocomplete, setShowAutocomplete] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);

  // Demo sample preview fallback toggle (strictly separate from live API results)
  const [showDemoFallback, setShowDemoFallback] = useState(false);

  // Live Provider Game Detail state
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [gameDetail, setGameDetail] = useState<ProviderGameDetail | null>(null);
  const [relatedGames, setRelatedGames] = useState<ProviderGameSummary[]>([]);
  const [userReviews, setUserReviews] = useState<UserGameReviewRecord[]>([]);

  // Review form state
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [savingLibrary, setSavingLibrary] = useState(false);

  // Debounce search input (300ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Fetch autocomplete suggestions
  useEffect(() => {
    if (searchInput.trim().length < 2 || showDemoFallback) {
      setAutocompleteItems([]);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetchCatalogueAutocomplete(searchInput, controller.signal);
        if (res.configured) {
          setAutocompleteItems(res.items);
        }
      } catch {
        // Ignore aborted autocomplete calls
      }
    }, 220);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchInput, showDemoFallback]);

  // Close autocomplete on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setShowAutocomplete(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Fetch dynamic catalogue page
  useEffect(() => {
    if (showDemoFallback) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setErrorMsg(null);

    searchCatalogueGames(
      {
        search: debouncedSearch,
        exact: exactMatch,
        platform,
        genre,
        year,
        minRating,
        mode,
        collection,
        sort,
        page,
        pageSize: 18,
      },
      controller.signal
    )
      .then((res) => {
        setCatalogueResult(res);
        setLoading(false);
      })
      .catch((err) => {
        if ((err as Error).name === 'AbortError') return;
        setErrorMsg((err as Error).message || 'Unable to load external game catalogue.');
        setLoading(false);
      });

    return () => controller.abort();
  }, [
    debouncedSearch,
    exactMatch,
    platform,
    genre,
    year,
    minRating,
    mode,
    collection,
    sort,
    page,
    reloadTick,
    showDemoFallback,
  ]);

  // Fetch live game details when selectedSlug changes
  useEffect(() => {
    if (!selectedSlug) {
      setGameDetail(null);
      setRelatedGames([]);
      setUserReviews([]);
      return;
    }
    const controller = new AbortController();
    setDetailLoading(true);
    setDetailError(null);

    fetchCatalogueGameDetail(selectedSlug, controller.signal)
      .then(async ({ game, related }) => {
        setGameDetail(game);
        setRelatedGames(related);
        const reviews = await fetchGameReviews(game.id, game.providerSource);
        setUserReviews(reviews);
        setDetailLoading(false);
      })
      .catch((err) => {
        if ((err as Error).name === 'AbortError') return;
        setDetailError((err as Error).message || 'Failed to load game details.');
        setDetailLoading(false);
      });

    return () => controller.abort();
  }, [selectedSlug]);

  const years = useMemo(() => {
    const list: string[] = ['all'];
    for (let y = 2027; y >= 1995; y--) {
      list.push(String(y));
    }
    return list;
  }, []);

  // Demo filtering fallback (only used when user explicitly views Stage 1 demo samples)
  const filteredDemoGames = useMemo(() => {
    const mappedPlatform =
      platform === 'pc'
        ? 'PC'
        : platform === 'android' || platform === 'ios'
        ? 'Mobile'
        : platform === 'playstation' || platform === 'xbox' || platform === 'nintendo'
        ? 'Console'
        : 'All';
    return filterGames(demoGames, {
      search: debouncedSearch,
      platform: mappedPlatform,
      genre: 'All',
      year: year === 'all' ? 'All' : year,
      category:
        collection === 'trending'
          ? 'trending'
          : collection === 'upcoming'
          ? 'upcoming'
          : 'all',
    });
  }, [demoGames, debouncedSearch, platform, year, collection]);

  const resetAllFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setExactMatch(false);
    setPlatform('all');
    setGenre('all');
    setYear('all');
    setMinRating(0);
    setMode('all');
    setCollection('all');
    setSort('popularity');
    setPage(1);
  };

  // 1. Live Provider Game Details View
  if (selectedSlug) {
    const existingEntry = gameDetail
      ? userLibrary.find(
          (item) =>
            item.externalGameId === gameDetail.id &&
            item.providerSource === gameDetail.providerSource
        )
      : undefined;

    const handleLibraryChange = async (
      status: GameLibraryListStatus,
      toggleFavorite?: boolean
    ) => {
      if (!gameDetail) return;
      if (!isAuthenticated) {
        onRequireAuth();
        return;
      }
      setSavingLibrary(true);
      await onSaveLibraryEntry({
        externalGameId: gameDetail.id,
        providerSource: gameDetail.providerSource,
        gameTitle: gameDetail.title,
        gameCover: gameDetail.coverImage,
        gamePlatforms: gameDetail.platforms,
        isFavorite:
          toggleFavorite !== undefined
            ? toggleFavorite
            : status === 'favorite' || Boolean(existingEntry?.isFavorite),
        listStatus: status,
        rating: existingEntry?.rating ?? null,
        reviewText: existingEntry?.reviewText ?? null,
      });
      setSavingLibrary(false);
    };

    const handleSubmitLiveReview = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!gameDetail) return;
      if (!isAuthenticated) {
        onRequireAuth();
        return;
      }
      if (reviewComment.trim().length < 6) {
        setReviewError('Write at least 6 characters for your review.');
        return;
      }
      setReviewError(null);
      setSavingLibrary(true);
      await onSaveLibraryEntry({
        externalGameId: gameDetail.id,
        providerSource: gameDetail.providerSource,
        gameTitle: gameDetail.title,
        gameCover: gameDetail.coverImage,
        gamePlatforms: gameDetail.platforms,
        isFavorite: Boolean(existingEntry?.isFavorite),
        listStatus: existingEntry?.listStatus ?? 'completed',
        rating: reviewRating,
        reviewText: reviewComment.trim(),
      });
      const refreshed = await fetchGameReviews(
        gameDetail.id,
        gameDetail.providerSource
      );
      setUserReviews(refreshed);
      setReviewComment('');
      setSavingLibrary(false);
    };

    return (
      <div className="space-y-6">
        <button
          type="button"
          onClick={() => setSelectedSlug(null)}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#A2AAB9] hover:text-white transition-colors"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Explore Games
        </button>

        {detailLoading ? (
          <SkeletonCardGrid count={2} />
        ) : detailError || !gameDetail ? (
          <ErrorState
            title="Could not load game details"
            description={detailError || 'Game entry unavailable.'}
            onRetry={() => setSelectedSlug((s) => (s ? `${s}` : null))}
          />
        ) : (
          <>
            <div className="rounded-xl border border-[#1E2230] bg-[#101219] overflow-hidden">
              <div className="relative h-56 sm:h-72 bg-[#141722]">
                <ImageWithFallback
                  src={gameDetail.backgroundImage ?? gameDetail.coverImage ?? undefined}
                  alt={`${gameDetail.title} backdrop`}
                  fallbackTitle={gameDetail.title}
                  className="w-full h-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#101219] via-[#101219]/60 to-transparent"
                />
                <div className="absolute bottom-5 left-6 right-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium text-[#22D3EE]">
                      Verified Catalogue Data · Source: {gameDetail.providerSource.toUpperCase()}
                    </p>
                    <h1 className="mt-1 font-display text-2xl sm:text-4xl font-bold text-[#F4F5F8]">
                      {gameDetail.title}
                    </h1>
                    <p className="mt-1 text-xs sm:text-sm text-[#D1D5DB]">
                      {gameDetail.released ? `Released ${gameDetail.released}` : 'Release date TBA'} ·{' '}
                      {gameDetail.genres.join(' / ') || 'Genre unavailable'}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={savingLibrary}
                    onClick={() =>
                      handleLibraryChange(
                        existingEntry?.listStatus ?? 'favorite',
                        !existingEntry?.isFavorite
                      )
                    }
                    className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                      existingEntry?.isFavorite
                        ? 'bg-[#7C3AED] text-white hover:bg-[#6D28D9]'
                        : 'border border-[#2A3045] bg-[#151824] text-[#F4F5F8] hover:border-[#7C3AED]'
                    }`}
                  >
                    <Heart
                      className={`h-4 w-4 ${existingEntry?.isFavorite ? 'fill-current' : ''}`}
                      aria-hidden="true"
                    />
                    {existingEntry?.isFavorite ? 'Favorited' : 'Add to Favourites'}
                  </button>
                </div>
              </div>

              <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-8 space-y-5">
                  <div>
                    <h2 className="font-display text-base font-semibold text-[#F4F5F8] mb-2">
                      About this game
                    </h2>
                    <p className="text-sm text-[#D1D5DB] leading-relaxed whitespace-pre-line">
                      {gameDetail.description}
                    </p>
                  </div>

                  {gameDetail.screenshots.length > 0 && (
                    <div>
                      <h2 className="font-display text-base font-semibold text-[#F4F5F8] mb-3">
                        Screenshots
                      </h2>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {gameDetail.screenshots.slice(0, 4).map((shot, idx) => (
                          <div
                            key={shot}
                            className="aspect-video rounded-lg overflow-hidden border border-[#1E2230] bg-[#141722]"
                          >
                            <ImageWithFallback
                              src={shot}
                              alt={`${gameDetail.title} screenshot ${idx + 1}`}
                              fallbackTitle={gameDetail.title}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="lg:col-span-4 space-y-5">
                  {/* Provider vs YourUniverse Ratings */}
                  <div className="rounded-xl border border-[#1E2230] bg-[#0B0D12] p-4 space-y-3">
                    <h2 className="font-display text-sm font-semibold text-[#F4F5F8]">
                      Ratings &amp; Metadata
                    </h2>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#9BA3B4]">Provider Rating ({gameDetail.providerRatingScale})</span>
                      <span className="font-mono font-semibold tabular-nums text-[#22D3EE]">
                        {gameDetail.providerRating !== null
                          ? `${gameDetail.providerRating.toFixed(1)} / 5 (${gameDetail.ratingsCount})`
                          : 'Unavailable'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#9BA3B4]">Metacritic Score</span>
                      <span className="font-mono font-semibold tabular-nums text-[#F4F5F8]">
                        {gameDetail.metacritic !== null ? gameDetail.metacritic : 'Unavailable'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#9BA3B4]">YourUniverse Community</span>
                      <span className="font-mono font-semibold tabular-nums text-[#C4B5FD]">
                        {userReviews.length > 0
                          ? `${(
                              userReviews.reduce((acc, r) => acc + r.rating, 0) /
                              userReviews.length
                            ).toFixed(1)} / 5 (${userReviews.length})`
                          : 'No user reviews yet'}
                      </span>
                    </div>

                    <div className="pt-3 border-t border-[#1C202E] space-y-1.5 text-xs text-[#9BA3B4]">
                      <p>
                        <strong className="text-[#E5E7EB]">Developers:</strong>{' '}
                        {gameDetail.developers.join(', ') || 'Unavailable'}
                      </p>
                      <p>
                        <strong className="text-[#E5E7EB]">Publishers:</strong>{' '}
                        {gameDetail.publishers.join(', ') || 'Unavailable'}
                      </p>
                      <p>
                        <strong className="text-[#E5E7EB]">Platforms:</strong>{' '}
                        {gameDetail.platforms.join(' · ') || 'Unavailable'}
                      </p>
                      {gameDetail.tags.length > 0 && (
                        <p>
                          <strong className="text-[#E5E7EB]">Tags:</strong>{' '}
                          {gameDetail.tags.join(' · ')}
                        </p>
                      )}
                      {gameDetail.website && (
                        <a
                          href={gameDetail.website}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[#22D3EE] hover:text-white pt-1"
                        >
                          Official Website
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Personal Game Library List Controls */}
                  <div className="rounded-xl border border-[#1E2230] bg-[#0B0D12] p-4 space-y-3">
                    <h2 className="font-display text-sm font-semibold text-[#F4F5F8]">
                      YourUniverse Library List
                    </h2>
                    <p className="text-xs text-[#9BA3B4]">
                      {isAuthenticated
                        ? 'Saved directly to your YourUniverse library.'
                        : 'Sign in to save games to your personal lists.'}
                    </p>
                    <div className="grid grid-cols-1 gap-1.5">
                      {LIST_STATUS_OPTIONS.map((opt) => {
                        const active = existingEntry?.listStatus === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            disabled={savingLibrary}
                            onClick={() => handleLibraryChange(opt.id)}
                            className={`text-left rounded-lg px-3 py-2 text-xs font-medium border transition-colors ${
                              active
                                ? 'border-[#7C3AED] bg-[#7C3AED]/20 text-white'
                                : 'border-[#1E2230] bg-[#101219] text-[#A2AAB9] hover:text-white'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Related Games */}
            {relatedGames.length > 0 && (
              <section>
                <h2 className="font-display text-lg font-semibold text-[#F4F5F8] mb-3">
                  Related Games
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {relatedGames.map((rel) => (
                    <button
                      key={rel.id}
                      type="button"
                      onClick={() => setSelectedSlug(rel.slug)}
                      className="text-left rounded-xl border border-[#1E2230] bg-[#101219] overflow-hidden hover:border-[#7C3AED] transition-colors"
                    >
                      <div className="aspect-video bg-[#141722]">
                        <ImageWithFallback
                          src={rel.coverImage ?? undefined}
                          alt={rel.title}
                          fallbackTitle={rel.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-3">
                        <h3 className="font-display text-sm font-semibold text-[#F4F5F8] truncate">
                          {rel.title}
                        </h3>
                        <p className="text-xs text-[#9BA3B4] truncate">
                          {rel.genres.slice(0, 2).join(' · ') || 'Catalogue Title'}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* YourUniverse User Reviews */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 rounded-xl border border-[#1E2230] bg-[#101219] p-5">
                <h2 className="font-display text-base font-semibold text-[#F4F5F8] mb-3">
                  YourUniverse User Reviews ({userReviews.length})
                </h2>
                {userReviews.length === 0 ? (
                  <p className="text-sm text-[#9BA3B4]">
                    No YourUniverse community reviews yet.
                  </p>
                ) : (
                  <div className="divide-y divide-[#1C202E]">
                    {userReviews.map((rev) => (
                      <div key={rev.id} className="py-3 first:pt-0 last:pb-0">
                        <div className="flex items-center justify-between text-xs text-[#9BA3B4]">
                          <span className="font-semibold text-[#F4F5F8]">@{rev.authorUsername}</span>
                          <span className="inline-flex items-center gap-1 font-mono tabular-nums text-[#22D3EE]">
                            <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                            {rev.rating}/5 · {rev.createdAt}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-[#D1D5DB]">{rev.reviewText}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <form
                onSubmit={handleSubmitLiveReview}
                className="lg:col-span-5 rounded-xl border border-[#1E2230] bg-[#101219] p-5 space-y-4"
              >
                <h2 className="font-display text-base font-semibold text-[#F4F5F8]">
                  Write a YourUniverse Review
                </h2>
                <div>
                  <label htmlFor="live-rev-rating" className="block text-xs text-[#9BA3B4] mb-1">
                    Rating
                  </label>
                  <select
                    id="live-rev-rating"
                    value={reviewRating}
                    onChange={(e) => setReviewRating(Number(e.target.value))}
                    className="w-full rounded-lg border border-[#262B3D] bg-[#0B0D12] px-3 py-2 text-sm text-[#F4F5F8]"
                  >
                    {[5, 4, 3, 2, 1].map((v) => (
                      <option key={v} value={v}>
                        {v} Stars
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="live-rev-comment" className="block text-xs text-[#9BA3B4] mb-1">
                    Review
                  </label>
                  <textarea
                    id="live-rev-comment"
                    rows={3}
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="Share your honest experience..."
                    className="w-full rounded-lg border border-[#262B3D] bg-[#0B0D12] px-3 py-2 text-sm text-[#F4F5F8]"
                  />
                  {reviewError && (
                    <p role="alert" className="mt-1 text-xs text-[#F87171]">
                      {reviewError}
                    </p>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={savingLibrary}
                  className="w-full rounded-lg bg-[#7C3AED] px-4 py-2 text-sm font-medium text-white hover:bg-[#6D28D9]"
                >
                  {isAuthenticated ? 'Publish Review' : 'Sign In to Publish Review'}
                </button>
              </form>
            </div>
          </>
        )}
      </div>
    );
  }

  // 2. Demo Sample Details View (when user explicitly views Stage 1 Demo Samples)
  const selectedDemoGame = demoGames.find((g) => g.id === selectedDemoGameId) ?? null;
  if (showDemoFallback && selectedDemoGame) {
    const isFav = favoriteDemoGameIds.includes(selectedDemoGame.id);
    return (
      <div className="space-y-6">
        <button
          type="button"
          onClick={() => onSelectDemoGame(null)}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#A2AAB9] hover:text-white transition-colors"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Demo Catalogue Samples
        </button>

        <div className="rounded-xl border border-[#1E2230] bg-[#101219] overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-6 aspect-video lg:aspect-auto bg-[#141722]">
              <ImageWithFallback
                src={selectedDemoGame.coverImage}
                alt={`${selectedDemoGame.title} artwork`}
                fallbackTitle={selectedDemoGame.title}
                accentTone={selectedDemoGame.accentTone}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="lg:col-span-6 p-6 flex flex-col justify-between">
              <div>
                <p className="text-xs font-medium text-[#22D3EE]">
                  Demo Preview Entry · Not live external catalogue data
                </p>
                <h1 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#F4F5F8]">
                  {selectedDemoGame.title}
                </h1>
                <p className="mt-2 text-sm text-[#9BA3B4]">
                  {selectedDemoGame.developer} · {selectedDemoGame.genre} ·{' '}
                  {selectedDemoGame.releaseYear} · {selectedDemoGame.platforms.join(' / ')}
                </p>
                <p className="mt-4 text-sm text-[#D1D5DB] leading-relaxed">
                  {selectedDemoGame.description}
                </p>
              </div>
              <div className="mt-6 pt-5 border-t border-[#1C202E] flex items-center justify-between gap-4">
                <span className="font-mono text-xs text-[#9BA3B4]">
                  {selectedDemoGame.ratingLabel}
                </span>
                <button
                  type="button"
                  onClick={() => onToggleDemoFavorite(selectedDemoGame.id)}
                  className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium ${
                    isFav
                      ? 'bg-[#7C3AED] text-white'
                      : 'border border-[#2A3045] bg-[#151824] text-[#F4F5F8]'
                  }`}
                >
                  <Heart className={`h-4 w-4 ${isFav ? 'fill-current' : ''}`} aria-hidden="true" />
                  {isFav ? 'Favorited (Demo)' : 'Add to Favourites'}
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-[#1E2230] bg-[#101219] p-5 space-y-4">
          <h2 className="font-display text-base font-semibold text-[#F4F5F8]">
            Demo Reviews ({selectedDemoGame.reviews.length})
          </h2>
          {selectedDemoGame.reviews.map((rev) => (
            <div key={rev.id} className="border-t border-[#1C202E] pt-3">
              <p className="text-xs text-[#9BA3B4]">
                <strong className="text-[#F4F5F8]">@{rev.author}</strong> · {rev.rating}/5 · {rev.createdAt}
              </p>
              <p className="mt-1 text-sm text-[#D1D5DB]">{rev.comment}</p>
            </div>
          ))}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (reviewComment.trim().length < 6) {
                setReviewError('Write at least 6 characters.');
                return;
              }
              onAddDemoReview(selectedDemoGame.id, reviewRating, reviewComment.trim());
              setReviewComment('');
              setReviewError(null);
            }}
            className="flex flex-col sm:flex-row gap-2 pt-2"
          >
            <input
              type="text"
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="Write a demo review..."
              className="flex-1 rounded-lg border border-[#262B3D] bg-[#0B0D12] px-3 py-2 text-sm text-[#F4F5F8]"
            />
            <button
              type="submit"
              className="rounded-lg bg-[#7C3AED] px-4 py-2 text-sm font-medium text-white"
            >
              Post Demo Review
            </button>
          </form>
          {reviewError && <p className="text-xs text-[#F87171]">{reviewError}</p>}
        </div>
      </div>
    );
  }

  const isApiUnconfigured = !showDemoFallback && catalogueResult && !catalogueResult.configured;

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Explore Games"
        subtitle="Search across PC, Android, iOS, PlayStation, Xbox, Nintendo, Handheld, and Classic & Retro titles via connected catalogue providers."
        isDemoNotice={showDemoFallback}
        action={
          <div className="flex items-center gap-2">
            {showDemoFallback && (
              <button
                type="button"
                onClick={() => {
                  setShowDemoFallback(false);
                  setReloadTick((t) => t + 1);
                }}
                className="rounded-lg bg-[#7C3AED] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#6D28D9] transition-colors whitespace-nowrap"
              >
                Use Live API Provider
              </button>
            )}
            <button
              type="button"
              onClick={() => setReloadTick((t) => t + 1)}
              className="rounded-lg border border-[#262B3D] bg-[#11141D] px-3.5 py-2 text-xs font-medium text-[#E5E7EB] hover:bg-[#191D2A] transition-colors whitespace-nowrap"
            >
              Refresh Catalogue
            </button>
          </div>
        }
      />

      {/* Search, Autocomplete, Collections & Multi-Dimensional Filters */}
      <div className="space-y-4 rounded-xl border border-[#1E2230] bg-[#101219] p-4">
        {/* Collections Strip */}
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#0B0D12] p-1 border border-[#1B1F2C]">
          {COLLECTION_OPTIONS.map((col) => (
            <button
              key={col.id}
              type="button"
              onClick={() => {
                setCollection(col.id);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                collection === col.id
                  ? 'bg-[#7C3AED] text-white'
                  : 'text-[#9BA3B4] hover:text-white'
              }`}
            >
              {col.label}
            </button>
          ))}
        </div>

        {/* Platform Filter Strip */}
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#0B0D12] p-1 border border-[#1B1F2C]">
          {PLATFORM_OPTIONS.map((plat) => (
            <button
              key={plat.id}
              type="button"
              onClick={() => {
                setPlatform(plat.id);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                platform === plat.id
                  ? 'bg-[#1F2436] text-[#22D3EE]'
                  : 'text-[#9BA3B4] hover:text-white'
              }`}
            >
              {plat.label}
            </button>
          ))}
        </div>

        {/* Search with Autocomplete + Exact Match + Dropdown Filters */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div ref={searchBoxRef} className="md:col-span-5 relative">
            <label htmlFor="catalogue-search" className="sr-only">
              Search games
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#7F889B]"
              aria-hidden="true"
            />
            <input
              id="catalogue-search"
              type="search"
              value={searchInput}
              onFocus={() => setShowAutocomplete(true)}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setShowAutocomplete(true);
              }}
              placeholder="Search exact or partial game title..."
              className="w-full rounded-lg border border-[#262B3D] bg-[#0B0D12] pl-9 pr-3 py-2 text-sm text-[#F4F5F8] placeholder-[#6F788C] focus:border-[#7C3AED] focus:outline-none"
            />

            {showAutocomplete && autocompleteItems.length > 0 && (
              <div
                role="listbox"
                aria-label="Game suggestions"
                className="absolute left-0 right-0 top-full mt-1 z-30 rounded-xl border border-[#2A3045] bg-[#10131C] shadow-xl divide-y divide-[#1C202E] overflow-hidden"
              >
                {autocompleteItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setShowAutocomplete(false);
                      setSelectedSlug(item.slug);
                    }}
                    className="w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-[#171B29] transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#F4F5F8] truncate">{item.title}</p>
                      <p className="text-xs text-[#8A93A6] truncate">
                        {item.platforms.join(' / ') || 'Multi-platform'}
                        {item.releaseYear ? ` · ${item.releaseYear}` : ''}
                      </p>
                    </div>
                    <span className="text-xs text-[#22D3EE] shrink-0">View</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="md:col-span-2">
            <label htmlFor="cat-genre" className="sr-only">
              Genre
            </label>
            <select
              id="cat-genre"
              value={genre}
              onChange={(e) => {
                setGenre(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-lg border border-[#262B3D] bg-[#0B0D12] px-3 py-2 text-sm text-[#F4F5F8]"
            >
              {GENRE_OPTIONS.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="cat-year" className="sr-only">
              Release Year
            </label>
            <select
              id="cat-year"
              value={year}
              onChange={(e) => {
                setYear(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-lg border border-[#262B3D] bg-[#0B0D12] px-3 py-2 text-sm text-[#F4F5F8]"
            >
              {years.map((y) => (
                <option key={y} value={y}>
                  {y === 'all' ? 'All Years' : y}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="cat-sort" className="sr-only">
              Sort order
            </label>
            <select
              id="cat-sort"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value as CatalogueSort);
                setPage(1);
              }}
              className="w-full rounded-lg border border-[#262B3D] bg-[#0B0D12] px-3 py-2 text-sm text-[#F4F5F8]"
            >
              <option value="popularity">Sort: Popularity</option>
              <option value="release_date">Sort: Release Date</option>
              <option value="rating">Sort: Verified Rating</option>
            </select>
          </div>
        </div>

        {/* Mode, Rating, and Exact Match Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-1 rounded-lg bg-[#0B0D12] p-1 border border-[#1B1F2C]">
              {([
                { id: 'all', label: 'All Modes' },
                { id: 'multiplayer', label: 'Multiplayer' },
                { id: 'singleplayer', label: 'Single-Player' },
              ] as const).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setMode(m.id);
                    setPage(1);
                  }}
                  className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                    mode === m.id ? 'bg-[#1F2436] text-white' : 'text-[#9BA3B4] hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="cat-rating" className="text-[#9BA3B4]">
                Min Rating:
              </label>
              <select
                id="cat-rating"
                value={minRating}
                onChange={(e) => {
                  setMinRating(Number(e.target.value));
                  setPage(1);
                }}
                className="rounded-lg border border-[#262B3D] bg-[#0B0D12] px-2.5 py-1 text-xs text-[#F4F5F8]"
              >
                <option value={0}>Any</option>
                <option value={3}>3.0+ (Metacritic 60+)</option>
                <option value={4}>4.0+ (Metacritic 80+)</option>
                <option value={4.5}>4.5+ (Metacritic 90+)</option>
              </select>
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-[#9BA3B4] cursor-pointer">
            <input
              type="checkbox"
              checked={exactMatch}
              onChange={(e) => {
                setExactMatch(e.target.checked);
                setPage(1);
              }}
              className="rounded border-[#262B3D] bg-[#0B0D12]"
            />
            Exact game name match
          </label>
        </div>
      </div>

      {/* Main Content Area */}
      {loading ? (
        <SkeletonCardGrid count={6} />
      ) : errorMsg ? (
        <ErrorState
          title="Catalogue request error"
          description={errorMsg}
          onRetry={() => setReloadTick((t) => t + 1)}
        />
      ) : isApiUnconfigured ? (
        <div className="rounded-xl border border-[#282E44] bg-[#10131D] p-6 space-y-4">
          <div className="flex items-start gap-3">
            <Info className="h-5 w-5 text-[#22D3EE] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1.5">
              <h2 className="font-display text-lg font-semibold text-[#F4F5F8]">
                External Gaming Catalogue Credentials Required
              </h2>
              <p className="text-sm text-[#9BA3B4] max-w-2xl">
                {catalogueResult?.message} YourUniverse never fabricates external game data or ratings when an API provider is unconfigured.
              </p>
              <p className="text-xs text-[#8A93A6]">
                Configure <code className="font-mono text-[#E5E7EB]">RAWG_API_KEY</code> (or{' '}
                <code className="font-mono text-[#E5E7EB]">IGDB_CLIENT_ID</code> &amp;{' '}
                <code className="font-mono text-[#E5E7EB]">IGDB_CLIENT_SECRET</code>) in server environment variables and restart the server.
              </p>
            </div>
          </div>
          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setReloadTick((t) => t + 1)}
              className="rounded-lg border border-[#262B3D] bg-[#151824] px-4 py-2 text-xs font-medium text-[#F4F5F8] hover:bg-[#1C2030]"
            >
              Retry Connection Check
            </button>
            <button
              type="button"
              onClick={() => setShowDemoFallback(true)}
              className="rounded-lg bg-[#7C3AED] px-4 py-2 text-xs font-medium text-white hover:bg-[#6D28D9]"
            >
              View Stage 1 Demo Samples ({demoGames.length} titles)
            </button>
          </div>
        </div>
      ) : showDemoFallback ? (
        filteredDemoGames.length === 0 ? (
          <EmptyState
            title="No demo titles match these filters"
            description="Reset filters to view the Stage 1 demo sample titles."
            actionLabel="Reset Filters"
            onAction={resetAllFilters}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredDemoGames.map((game) => {
              const isFav = favoriteDemoGameIds.includes(game.id);
              return (
                <article
                  key={game.id}
                  className="rounded-xl border border-[#1E2230] bg-[#101219] overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <div className="aspect-video w-full overflow-hidden bg-[#141722]">
                      <ImageWithFallback
                        src={game.coverImage}
                        alt={`${game.title} cover`}
                        fallbackTitle={game.title}
                        accentTone={game.accentTone}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-4">
                      <div className="flex items-start justify-between gap-2">
                        <h2 className="font-display text-base font-semibold text-[#F4F5F8]">
                          {game.title}
                        </h2>
                        <button
                          type="button"
                          onClick={() => onToggleDemoFavorite(game.id)}
                          aria-label={`Toggle favorite ${game.title}`}
                          className={`p-1.5 rounded-lg ${
                            isFav ? 'text-[#22D3EE]' : 'text-[#8A93A6]'
                          }`}
                        >
                          <Heart className={`h-4 w-4 ${isFav ? 'fill-current' : ''}`} aria-hidden="true" />
                        </button>
                      </div>
                      <p className="mt-1 text-xs text-[#9BA3B4]">
                        Demo Sample · {game.genre} · {game.platforms.join(' / ')}
                      </p>
                    </div>
                  </div>
                  <div className="px-4 pb-4">
                    <button
                      type="button"
                      onClick={() => onSelectDemoGame(game.id)}
                      className="w-full rounded-lg bg-[#191D2B] px-3 py-2 text-xs font-medium text-[#F4F5F8] hover:bg-[#7C3AED] transition-colors"
                    >
                      Open Demo Details
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : !catalogueResult || catalogueResult.games.length === 0 ? (
        <EmptyState
          title="No matching games found"
          description="Try broadening your search terms, platform, genre, or release-year filters."
          actionLabel="Reset Filters"
          onAction={resetAllFilters}
        />
      ) : (
        <>
          <div className="flex items-center justify-between text-xs text-[#8A93A6]">
            <span>
              Provider:{' '}
              <strong className="text-[#E5E7EB]">
                {catalogueResult.provider === 'public'
                  ? 'PUBLIC (Steam & FreeToGame)'
                  : catalogueResult.provider.toUpperCase()}
              </strong>
              {catalogueResult.cached ? ' · Cached' : ''}
            </span>
            <span className="font-mono tabular-nums">
              {catalogueResult.totalCount.toLocaleString()} results · Page {catalogueResult.page}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {catalogueResult.games.map((game) => {
              const libEntry = userLibrary.find(
                (item) =>
                  item.externalGameId === game.id && item.providerSource === game.providerSource
              );
              return (
                <article
                  key={`${game.providerSource}-${game.id}`}
                  className="rounded-xl border border-[#1E2230] bg-[#101219] overflow-hidden flex flex-col justify-between hover:border-[#32384F] transition-colors"
                >
                  <div>
                    <div className="aspect-video w-full overflow-hidden bg-[#141722]">
                      <ImageWithFallback
                        src={game.coverImage ?? undefined}
                        alt={`${game.title} cover art`}
                        fallbackTitle={game.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-4">
                      <h2 className="font-display text-base font-semibold text-[#F4F5F8] truncate">
                        {game.title}
                      </h2>
                      <p className="mt-1 text-xs text-[#9BA3B4] truncate">
                        {game.genres.slice(0, 2).join(' · ') || 'Genre unavailable'}
                        {game.releaseYear ? ` · ${game.releaseYear}` : ''}
                      </p>
                      <p className="mt-1 text-xs text-[#7F889B] truncate">
                        {game.platforms.slice(0, 4).join(' / ') || 'Platform info unavailable'}
                      </p>
                    </div>
                  </div>

                  <div className="px-4 pb-4 pt-2 border-t border-[#1A1E2B] flex items-center justify-between gap-3">
                    <span className="font-mono text-xs tabular-nums text-[#22D3EE]">
                      {game.providerRating !== null
                        ? `${game.providerRating.toFixed(1)} / 5`
                        : 'Unrated'}
                      {libEntry ? ` · ${libEntry.listStatus.replace('_', ' ')}` : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedSlug(game.slug)}
                      className="rounded-lg bg-[#191D2B] px-3 py-1.5 text-xs font-medium text-[#F4F5F8] hover:bg-[#7C3AED] transition-colors whitespace-nowrap"
                    >
                      Details
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Pagination Bar */}
          <div className="flex items-center justify-between pt-2 border-t border-[#1C202E]">
            <button
              type="button"
              disabled={!catalogueResult.hasPreviousPage || page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#262B3D] bg-[#101219] px-3.5 py-2 text-xs font-medium text-[#E5E7EB] hover:bg-[#171B28] disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              Previous
            </button>
            <span className="font-mono text-xs tabular-nums text-[#9BA3B4]">
              Page {catalogueResult.page} of{' '}
              {Math.max(1, Math.ceil(catalogueResult.totalCount / catalogueResult.pageSize))}
            </span>
            <button
              type="button"
              disabled={!catalogueResult.hasNextPage}
              onClick={() => setPage((p) => p + 1)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#262B3D] bg-[#101219] px-3.5 py-2 text-xs font-medium text-[#E5E7EB] hover:bg-[#171B28] disabled:opacity-40"
            >
              Next
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </>
      )}
    </div>
  );
}
