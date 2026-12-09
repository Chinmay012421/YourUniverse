export type NavSection =
  | 'home'
  | 'explore'
  | 'tournaments'
  | 'communities'
  | 'leaderboards'
  | 'find-players'
  | 'ai-lab'
  | 'messages'
  | 'notifications'
  | 'profile'
  | 'settings'
  | 'admin'
  | 'auth';

export type AuthViewMode = 'login' | 'signup' | 'forgot-password' | 'reset-password';

export type PlatformType = 'PC' | 'Console' | 'Mobile';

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

export type GameLibraryListStatus =
  | 'favorite'
  | 'playing'
  | 'completed'
  | 'want_to_play'
  | 'dropped';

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

export interface UserGameEntry {
  id: string;
  externalGameId: string;
  providerSource: 'rawg' | 'igdb' | 'public' | 'demo';
  gameTitle: string;
  gameCover: string | null;
  gamePlatforms: string[];
  isFavorite: boolean;
  listStatus: GameLibraryListStatus;
  rating: number | null;
  reviewText: string | null;
  updatedAt: string;
}

export interface UserGameReviewRecord {
  id: string;
  authorUsername: string;
  rating: number;
  reviewText: string;
  createdAt: string;
}

export type GameCategoryFilter = 'all' | 'trending' | 'upcoming' | 'popular';

export interface GameReview {
  id: string;
  author: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface GameItem {
  id: string;
  slug: string;
  title: string;
  genre: string;
  platforms: PlatformType[];
  releaseYear: number;
  releaseStatus: 'Released' | 'Upcoming';
  categoryTag: 'trending' | 'popular' | 'upcoming';
  ratingLabel: string;
  playerCountLabel: string;
  description: string;
  developer: string;
  coverImage?: string;
  accentTone: 'purple' | 'cyan' | 'indigo' | 'slate';
  screenshots: string[];
  reviews: GameReview[];
  isDemo: boolean;
}

export interface TournamentMatch {
  id: string;
  round: string;
  playerA: string;
  playerB: string;
  scoreA: number | null;
  scoreB: number | null;
  scheduledAt: string;
  status: 'Scheduled' | 'Completed' | 'Verification Pending';
}

export interface TournamentItem {
  id: string;
  title: string;
  gameTitle: string;
  format: 'Solo' | 'Team';
  platform: PlatformType;
  maxParticipants: number;
  registeredCount: number;
  registrationDeadline: string;
  startDate: string;
  status: 'Registration Open' | 'In Progress' | 'Completed';
  entryType: 'Free Non-Cash';
  description: string;
  rulesSummary: string;
  joined: boolean;
  matches: TournamentMatch[];
  isDemo: boolean;
}

export interface CommunityPost {
  id: string;
  communityId: string;
  communityName: string;
  authorUsername: string;
  authorRole: string;
  title: string;
  content: string;
  createdAt: string;
  likes: number;
  likedByMe: boolean;
  comments: {
    id: string;
    author: string;
    text: string;
    createdAt: string;
  }[];
  isDemo: boolean;
}

export interface CommunityItem {
  id: string;
  name: string;
  category: string;
  description: string;
  memberCount: number;
  moderatorHandle: string;
  joined: boolean;
  isDemo: boolean;
}

export interface GamerProfile {
  id: string;
  username: string;
  displayName: string;
  email?: string;
  authProvider?: string;
  avatarUrl?: string;
  bio: string;
  platforms: PlatformType[];
  favoriteGames: string[];
  interests: string[];
  region: string;
  language: string;
  playSchedule: string;
  followers: number;
  following: number;
  privacyPublic: boolean;
  showActivity: boolean;
  role: 'member' | 'admin';
  stats: {
    tournamentsPlayed: number;
    matchesVerified: number;
    communitiesJoined: number;
    achievementsUnlocked: number;
  };
}

export interface SquadCandidate {
  id: string;
  username: string;
  displayName: string;
  platforms: PlatformType[];
  games: string[];
  language: string;
  region: string;
  playingTimes: string;
  note: string;
  requestStatus: 'none' | 'sent' | 'accepted' | 'declined';
  isDemo: boolean;
}

export interface LeaderboardRow {
  rank: number;
  username: string;
  primaryGame: string;
  platform: PlatformType;
  verifiedWins: number;
  points: number;
  period: 'weekly' | 'monthly' | 'global';
  isDemo: boolean;
}

export interface AchievementItem {
  id: string;
  title: string;
  description: string;
  category: string;
  unlocked: boolean;
  unlockedAt?: string;
}

export interface NotificationItem {
  id: string;
  type: 'follow' | 'tournament' | 'community' | 'squad' | 'system';
  title: string;
  detail: string;
  createdAt: string;
  read: boolean;
  isDemo: boolean;
}

export interface MessageItem {
  id: string;
  sender: string;
  text: string;
  timestamp: string;
  fromMe: boolean;
}

export interface ConversationItem {
  id: string;
  participantUsername: string;
  participantStatus: string;
  unreadCount: number;
  lastTimestamp: string;
  messages: MessageItem[];
  isDemo: boolean;
}

export type AiToolId =
  | 'game-finder'
  | 'gaming-assistant'
  | 'strategy-coach'
  | 'pc-build'
  | 'squad-matcher'
  | 'tournament-assistant'
  | 'community-discovery';

export interface ToastMessage {
  id: string;
  type: 'success' | 'info' | 'error';
  title: string;
  description?: string;
}

export interface AppSettings {
  profilePublic: boolean;
  showOnlinePresence: boolean;
  allowSquadRequests: boolean;
  notifyTournaments: boolean;
  notifyCommunities: boolean;
  notifyMessages: boolean;
  preferredPlatform: PlatformType;
  reducedMotion: boolean;
}
