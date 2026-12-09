import {
  GameCategoryFilter,
  GameItem,
  GamerProfile,
  PlatformType,
  SquadCandidate,
} from '../types';

export interface GameFilterOptions {
  search: string;
  platform: 'All' | PlatformType;
  genre: string;
  year: string;
  category: GameCategoryFilter;
}

export function filterGames(games: GameItem[], options: GameFilterOptions): GameItem[] {
  const query = options.search.trim().toLowerCase();

  return games.filter((game) => {
    if (query) {
      const matchesTitle = game.title.toLowerCase().includes(query);
      const matchesGenre = game.genre.toLowerCase().includes(query);
      const matchesDev = game.developer.toLowerCase().includes(query);
      if (!matchesTitle && !matchesGenre && !matchesDev) {
        return false;
      }
    }

    if (options.platform !== 'All' && !game.platforms.includes(options.platform)) {
      return false;
    }

    if (options.genre !== 'All' && game.genre !== options.genre) {
      return false;
    }

    if (options.year !== 'All' && String(game.releaseYear) !== options.year) {
      return false;
    }

    if (options.category !== 'all' && game.categoryTag !== options.category) {
      return false;
    }

    return true;
  });
}

export interface SquadCompatibilityResult {
  score: number;
  sharedGames: string[];
  sharedPlatforms: PlatformType[];
  reasons: string[];
}

export function computeSquadCompatibility(
  user: Pick<GamerProfile, 'favoriteGames' | 'platforms' | 'language' | 'region' | 'playSchedule'>,
  candidate: SquadCandidate
): SquadCompatibilityResult {
  const userGamesLower = new Set(user.favoriteGames.map((g) => g.toLowerCase()));
  const sharedGames = candidate.games.filter((g) => userGamesLower.has(g.toLowerCase()));

  const userPlatformSet = new Set(user.platforms);
  const sharedPlatforms = candidate.platforms.filter((p) => userPlatformSet.has(p));

  let score = 0;
  const reasons: string[] = [];

  if (sharedGames.length > 0) {
    score += Math.min(45, sharedGames.length * 25);
    reasons.push(`${sharedGames.length} shared game${sharedGames.length > 1 ? 's' : ''}`);
  }

  if (sharedPlatforms.length > 0) {
    score += Math.min(25, sharedPlatforms.length * 15);
    reasons.push(`Plays on ${sharedPlatforms.join(' / ')}`);
  }

  if (user.region.toLowerCase() === candidate.region.toLowerCase()) {
    score += 15;
    reasons.push(`Same region (${candidate.region})`);
  }

  if (user.language.toLowerCase() === candidate.language.toLowerCase()) {
    score += 10;
    reasons.push(`Speaks ${candidate.language}`);
  }

  if (user.playSchedule.toLowerCase() === candidate.playingTimes.toLowerCase()) {
    score += 5;
    reasons.push(`Matching schedule (${candidate.playingTimes})`);
  }

  return {
    score: Math.min(100, score),
    sharedGames,
    sharedPlatforms,
    reasons,
  };
}
