import { ArrowRight, Bell, Compass, Cpu, Trophy, UserPlus, Users } from 'lucide-react';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { SectionHeader } from '../components/StatePrimitives';
import {
  AchievementItem,
  CommunityItem,
  CommunityPost,
  GameItem,
  GamerProfile,
  NavSection,
  NotificationItem,
  SquadCandidate,
  TournamentItem,
} from '../types';
import { computeSquadCompatibility } from '../utils/filtering';

interface DashboardPageProps {
  profile: GamerProfile;
  games: GameItem[];
  favoriteGameIds: string[];
  tournaments: TournamentItem[];
  communities: CommunityItem[];
  candidates: SquadCandidate[];
  posts: CommunityPost[];
  achievements: AchievementItem[];
  notifications: NotificationItem[];
  onNavigate: (section: NavSection) => void;
  onSelectGame: (gameId: string) => void;
}

export function DashboardPage({
  profile,
  games,
  favoriteGameIds,
  tournaments,
  communities,
  candidates,
  posts,
  achievements,
  notifications,
  onNavigate,
  onSelectGame,
}: DashboardPageProps) {
  const featuredGames = games.slice(0, 3);
  const trendingGames = games.filter((g) => g.categoryTag === 'trending');
  const upcomingTournaments = tournaments.slice(0, 2);
  const recommendedCommunities = communities.slice(0, 3);
  const suggestedTeammates = candidates.slice(0, 2).map((cand) => ({
    candidate: cand,
    match: computeSquadCompatibility(profile, cand),
  }));
  const recentPosts = posts.slice(0, 2);
  const unlockedAchievements = achievements.filter((a) => a.unlocked);
  const unreadNotifications = notifications.filter((n) => !n.read);

  return (
    <div className="space-y-8">
      <SectionHeader
        title={`Welcome back, ${profile.displayName}`}
        subtitle={`Personalized command view for @${profile.username} · ${profile.platforms.join(' / ')} · ${profile.region}`}
        isDemoNotice
        action={
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('find-players')}
              className="inline-flex items-center gap-2 rounded-lg bg-[#7C3AED] px-4 py-2 text-sm font-medium text-white hover:bg-[#6D28D9] transition-colors whitespace-nowrap"
            >
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              Find Squad
            </button>
            <button
              type="button"
              onClick={() => onNavigate('tournaments')}
              className="inline-flex items-center gap-2 rounded-lg border border-[#262B3D] bg-[#11141D] px-4 py-2 text-sm font-medium text-[#E5E7EB] hover:bg-[#191D2A] transition-colors whitespace-nowrap"
            >
              <Trophy className="h-4 w-4 text-[#22D3EE]" aria-hidden="true" />
              Create Tournament
            </button>
          </div>
        }
      />

      {/* Gaming Statistics Strip */}
      <section aria-label="Gaming statistics">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl border border-[#1E2230] bg-[#101219] p-4">
            <p className="text-xs text-[#9BA3B4]">Tournaments Played</p>
            <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#F4F5F8]">
              {profile.stats.tournamentsPlayed}
            </p>
            <p className="mt-1 text-xs text-[#7F889B]">Demo season record</p>
          </div>
          <div className="rounded-xl border border-[#1E2230] bg-[#101219] p-4">
            <p className="text-xs text-[#9BA3B4]">Verified Matches</p>
            <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#F4F5F8]">
              {profile.stats.matchesVerified}
            </p>
            <p className="mt-1 text-xs text-[#7F889B]">Across {profile.platforms.length} platforms</p>
          </div>
          <div className="rounded-xl border border-[#1E2230] bg-[#101219] p-4">
            <p className="text-xs text-[#9BA3B4]">Favorite Titles</p>
            <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#22D3EE]">
              {favoriteGameIds.length}
            </p>
            <p className="mt-1 text-xs text-[#7F889B]">Saved in library</p>
          </div>
          <div className="rounded-xl border border-[#1E2230] bg-[#101219] p-4">
            <p className="text-xs text-[#9BA3B4]">Achievements</p>
            <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#C4B5FD]">
              {unlockedAchievements.length}/{achievements.length}
            </p>
            <p className="mt-1 text-xs text-[#7F889B]">Unlocked badges</p>
          </div>
        </div>
      </section>

      {/* Quick Actions Row */}
      <section aria-label="Quick actions" className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Explore Games', icon: Compass, section: 'explore' as NavSection },
          { label: 'Communities', icon: Users, section: 'communities' as NavSection },
          { label: 'Open AI Lab', icon: Cpu, section: 'ai-lab' as NavSection },
          {
            label: `Notifications (${unreadNotifications.length})`,
            icon: Bell,
            section: 'notifications' as NavSection,
          },
        ].map((action) => {
          const Icon = action.icon;
          return (
            <button
              key={action.label}
              type="button"
              onClick={() => onNavigate(action.section)}
              className="flex items-center justify-between gap-2 rounded-xl border border-[#1E2230] bg-[#101219] px-4 py-3 text-sm font-medium text-[#E5E7EB] hover:border-[#7C3AED]/60 hover:bg-[#151824] transition-colors"
            >
              <span className="flex items-center gap-2.5 truncate">
                <Icon className="h-4 w-4 text-[#8B5CF6] shrink-0" aria-hidden="true" />
                <span className="truncate">{action.label}</span>
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-[#7F889B] shrink-0" aria-hidden="true" />
            </button>
          );
        })}
      </section>

      {/* Featured Games */}
      <section aria-label="Featured games">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-lg font-semibold text-[#F4F5F8]">
            Featured &amp; Trending Games
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('explore')}
            className="text-sm font-medium text-[#22D3EE] hover:text-white transition-colors"
          >
            View catalogue
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {featuredGames.map((game) => (
            <div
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
                  <h3 className="font-display text-base font-semibold text-[#F4F5F8]">
                    {game.title}
                  </h3>
                  <p className="mt-1 text-xs text-[#9BA3B4]">
                    {game.genre} · {game.platforms.join(' / ')} · {game.ratingLabel}
                  </p>
                </div>
              </div>
              <div className="px-4 pb-4">
                <button
                  type="button"
                  onClick={() => onSelectGame(game.id)}
                  className="w-full rounded-lg border border-[#262B3D] bg-[#151824] px-3 py-2 text-xs font-medium text-[#F4F5F8] hover:border-[#7C3AED] transition-colors"
                >
                  Open Details
                </button>
              </div>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-[#8A93A6]">
          Trending right now (Demo): {trendingGames.map((g) => g.title).join(' · ')}
        </p>
      </section>

      {/* Main Split: Tournaments + Communities + Teammates + Posts + Achievements + Notifications */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 space-y-6">
          {/* Upcoming Tournaments */}
          <section className="rounded-xl border border-[#1E2230] bg-[#101219] p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-base font-semibold text-[#F4F5F8]">
                Upcoming Tournaments
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('tournaments')}
                className="text-xs font-medium text-[#22D3EE] hover:text-white"
              >
                All brackets
              </button>
            </div>
            <div className="divide-y divide-[#1C202E]">
              {upcomingTournaments.map((trn) => (
                <div key={trn.id} className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-[#F4F5F8] truncate">{trn.title}</h3>
                    <p className="mt-0.5 text-xs text-[#9BA3B4]">
                      {trn.gameTitle} · {trn.format} · {trn.platform} · {trn.entryType}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono text-xs tabular-nums text-[#E5E7EB]">
                      {trn.registeredCount}/{trn.maxParticipants}
                    </p>
                    <p className="text-xs text-[#8A93A6]">{trn.status}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Recent Gaming Posts */}
          <section className="rounded-xl border border-[#1E2230] bg-[#101219] p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-base font-semibold text-[#F4F5F8]">
                Recent Community Posts
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('communities')}
                className="text-xs font-medium text-[#22D3EE] hover:text-white"
              >
                Open feed
              </button>
            </div>
            <div className="divide-y divide-[#1C202E]">
              {recentPosts.map((post) => (
                <div key={post.id} className="py-3.5 first:pt-0 last:pb-0">
                  <p className="text-xs text-[#8A93A6]">
                    {post.communityName} · @{post.authorUsername} · {post.createdAt}
                  </p>
                  <h3 className="mt-1 text-sm font-semibold text-[#F4F5F8]">{post.title}</h3>
                  <p className="mt-1 text-xs text-[#9BA3B4] line-clamp-2">{post.content}</p>
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="lg:col-span-5 space-y-6">
          {/* Suggested Teammates */}
          <section className="rounded-xl border border-[#1E2230] bg-[#101219] p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-base font-semibold text-[#F4F5F8]">
                Suggested Teammates
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('find-players')}
                className="text-xs font-medium text-[#22D3EE] hover:text-white"
              >
                Squad Finder
              </button>
            </div>
            <div className="divide-y divide-[#1C202E]">
              {suggestedTeammates.map(({ candidate, match }) => (
                <div key={candidate.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#F4F5F8] truncate">
                      @{candidate.username}
                    </p>
                    <p className="text-xs text-[#9BA3B4] truncate">
                      {candidate.platforms.join(' / ')} · {match.reasons[0] ?? candidate.region}
                    </p>
                  </div>
                  <span className="font-mono text-xs tabular-nums font-medium text-[#22D3EE] shrink-0">
                    {match.score}% match
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Recommended Communities */}
          <section className="rounded-xl border border-[#1E2230] bg-[#101219] p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-base font-semibold text-[#F4F5F8]">
                Recommended Communities
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('communities')}
                className="text-xs font-medium text-[#22D3EE] hover:text-white"
              >
                Browse all
              </button>
            </div>
            <div className="divide-y divide-[#1C202E]">
              {recommendedCommunities.map((com) => (
                <div key={com.id} className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#F4F5F8] truncate">{com.name}</p>
                    <p className="text-xs text-[#9BA3B4] truncate">{com.category}</p>
                  </div>
                  <span className="font-mono text-xs tabular-nums text-[#8A93A6] shrink-0">
                    {com.memberCount.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Recent Achievements & Unread Notifications */}
          <section className="rounded-xl border border-[#1E2230] bg-[#101219] p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-base font-semibold text-[#F4F5F8]">
                Recent Alerts &amp; Milestones
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('notifications')}
                className="text-xs font-medium text-[#22D3EE] hover:text-white"
              >
                All alerts
              </button>
            </div>
            <div className="space-y-2.5 text-xs">
              {unreadNotifications.slice(0, 2).map((n) => (
                <div key={n.id} className="pb-2.5 border-b border-[#1C202E]">
                  <p className="font-medium text-[#F4F5F8]">{n.title}</p>
                  <p className="text-[#9BA3B4] mt-0.5">{n.createdAt} · {n.detail}</p>
                </div>
              ))}
              {unlockedAchievements.slice(0, 1).map((ach) => (
                <div key={ach.id}>
                  <p className="font-medium text-[#C4B5FD]">Achievement: {ach.title}</p>
                  <p className="text-[#9BA3B4] mt-0.5">{ach.description}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
