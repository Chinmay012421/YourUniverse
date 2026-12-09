/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import { ProtectedRouteGate } from './components/ProtectedRouteGate';
import { ToastContainer } from './components/ToastContainer';
import { firebaseAuth } from './lib/firebase';
import { useToast } from './hooks/useToast';
import {
  getSupabaseClient,
  hydrateSupabaseRuntimeConfig,
  isSupabaseConfigured,
  parseOAuthCallbackParams,
  subscribeSupabaseConfig,
} from './integrations/supabaseClient';
import { AppShell } from './layouts/AppShell';
import { AdminPreviewPage } from './pages/AdminPreviewPage';
import { AiLabPage } from './pages/AiLabPage';
import { AuthPage } from './pages/AuthPage';
import { CommunitiesPage } from './pages/CommunitiesPage';
import { DashboardPage } from './pages/DashboardPage';
import { ExploreGamesPage } from './pages/ExploreGamesPage';
import { FindPlayersPage } from './pages/FindPlayersPage';
import { LandingPage } from './pages/LandingPage';
import { LeaderboardsPage } from './pages/LeaderboardsPage';
import { MessagesPage } from './pages/MessagesPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { ProfilePage } from './pages/ProfilePage';
import { SettingsPage } from './pages/SettingsPage';
import { TournamentsPage } from './pages/TournamentsPage';
import {
  ensureUserProfile,
  persistProfileUpdates,
  signOutAccount,
} from './services/authService';
import {
  DEMO_ACHIEVEMENTS,
  DEMO_COMMUNITIES,
  DEMO_CONVERSATIONS,
  DEMO_GAMES,
  DEMO_LEADERBOARD,
  DEMO_NOTIFICATIONS,
  DEMO_POSTS,
  DEMO_SQUAD_CANDIDATES,
  DEMO_TOURNAMENTS,
  INITIAL_DEMO_PROFILE,
  INITIAL_SETTINGS,
} from './services/demoData';
import {
  fetchUserGameLibrary,
  upsertUserGameLibraryEntry,
} from './services/gameLibraryService';
import {
  fetchCloudMe,
  saveCloudLibraryEntry,
  saveCloudProfile,
} from './services/cloudApiService';
import {
  AppSettings,
  AuthViewMode,
  CommunityItem,
  CommunityPost,
  ConversationItem,
  GameItem,
  GamerProfile,
  NavSection,
  NotificationItem,
  PlatformType,
  SquadCandidate,
  TournamentItem,
  UserGameEntry,
} from './types';

const PUBLIC_SECTIONS = new Set<NavSection>(['explore', 'communities', 'leaderboards']);

function getInitialViewState(): {
  showWorkspace: boolean;
  section: NavSection;
  authMode: AuthViewMode | null;
  oauthError: string | null;
} {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    const oauthCheck = parseOAuthCallbackParams(
      window.location.search,
      window.location.hash
    );

    if (oauthCheck.hasError) {
      window.history.replaceState({}, '', window.location.pathname);
      return {
        showWorkspace: false,
        section: 'explore',
        authMode: 'login',
        oauthError: oauthCheck.errorMessage,
      };
    }

    const authParam = params.get('auth');
    if (
      authParam === 'login' ||
      authParam === 'signup' ||
      authParam === 'forgot-password' ||
      authParam === 'reset-password'
    ) {
      return {
        showWorkspace: false,
        section: 'explore',
        authMode: authParam,
        oauthError: null,
      };
    }

    if (params.get('autostart') === '1') {
      return {
        showWorkspace: true,
        section: 'explore',
        authMode: null,
        oauthError: null,
      };
    }
  }
  return {
    showWorkspace: false,
    section: 'explore',
    authMode: null,
    oauthError: null,
  };
}

export default function App() {
  const initial = getInitialViewState();
  const [supabaseConfigured, setSupabaseConfigured] = useState(() => isSupabaseConfigured());

  const [inWorkspace, setInWorkspace] = useState(initial.showWorkspace);
  const [activeSection, setActiveSection] = useState<NavSection>(initial.section);
  const [authViewMode, setAuthViewMode] = useState<AuthViewMode | null>(initial.authMode);
  const [oauthError, setOauthError] = useState<string | null>(initial.oauthError);

  const [authUser, setAuthUser] = useState<User | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [demoPreviewMode, setDemoPreviewMode] = useState(false);
  const authUserRef = useRef<User | null>(null);
  authUserRef.current = authUser;

  const [profile, setProfile] = useState<GamerProfile>(INITIAL_DEMO_PROFILE);
  const [userLibrary, setUserLibrary] = useState<UserGameEntry[]>([]);
  const [games, setGames] = useState<GameItem[]>(DEMO_GAMES);
  const [favoriteGameIds, setFavoriteGameIds] = useState<string[]>([
    'game-nebula-protocol',
    'game-aether-chronicles',
  ]);
  const [selectedGameId, setSelectedGameId] = useState<string | null>(null);

  const [tournaments, setTournaments] = useState<TournamentItem[]>(DEMO_TOURNAMENTS);
  const [communities, setCommunities] = useState<CommunityItem[]>(DEMO_COMMUNITIES);
  const [posts, setPosts] = useState<CommunityPost[]>(DEMO_POSTS);
  const [candidates, setCandidates] = useState<SquadCandidate[]>(DEMO_SQUAD_CANDIDATES);
  const [notifications, setNotifications] = useState<NotificationItem[]>(DEMO_NOTIFICATIONS);
  const [conversations, setConversations] = useState<ConversationItem[]>(DEMO_CONVERSATIONS);
  const [settings, setSettings] = useState<AppSettings>(INITIAL_SETTINGS);

  const { toasts, pushToast, dismissToast } = useToast();

  const isAuthenticated = Boolean(authUser || firebaseUser);

  // Firebase Google Auth Session Listener -> hydrates profile & library from Cloud SQL
  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(firebaseAuth, async (fbUser) => {
      if (!active) return;
      setFirebaseUser(fbUser);

      if (fbUser) {
        setDemoPreviewMode(false);
        try {
          const data = await fetchCloudMe();
          if (!active) return;
          setProfile(data.profile);
          setUserLibrary(data.library);
        } catch {
          if (!active) return;
          setProfile({
            ...INITIAL_DEMO_PROFILE,
            id: fbUser.uid,
            username: (fbUser.email?.split('@')[0] || 'player')
              .toLowerCase()
              .replace(/[^a-z0-9_-]/g, '_')
              .slice(0, 18),
            displayName: fbUser.displayName || fbUser.email?.split('@')[0] || 'YourUniverse Player',
            email: fbUser.email ?? undefined,
            authProvider: 'google',
            avatarUrl: fbUser.photoURL ?? undefined,
          });
        }
        setAuthViewMode((current) => {
          if (current) {
            setInWorkspace(true);
            setActiveSection('home');
          }
          return null;
        });
      } else if (!authUserRef.current) {
        setUserLibrary([]);
        setProfile(INITIAL_DEMO_PROFILE);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  // Hydrate optional runtime public Supabase config if not inlined at build time
  useEffect(() => {
    const unsub = subscribeSupabaseConfig(() => {
      setSupabaseConfigured(isSupabaseConfigured());
    });
    hydrateSupabaseRuntimeConfig().then((status) => {
      setSupabaseConfigured(status.valid);
    });
    return unsub;
  }, []);

  // Real Supabase Session & OAuth Listener
  useEffect(() => {
    if (!supabaseConfigured) return;
    const supabase = getSupabaseClient();
    if (!supabase) return;

    let active = true;

    const cleanOAuthCallbackUrl = () => {
      if (typeof window === 'undefined') return;
      const params = new URLSearchParams(window.location.search);
      const hasOAuthArtifacts =
        params.has('code') ||
        window.location.hash.includes('access_token=') ||
        window.location.hash.includes('refresh_token=');
      if (hasOAuthArtifacts) {
        window.history.replaceState({}, '', window.location.pathname);
      }
    };

    const hydrateAuthenticatedUser = async (user: User) => {
      const loadedProfile = await ensureUserProfile(user);
      const library = await fetchUserGameLibrary(user.id);
      if (!active) return;
      setProfile(loadedProfile);
      setUserLibrary(library);
      setDemoPreviewMode(false);
    };

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      if (data.session?.user) {
        setAuthUser(data.session.user);
        hydrateAuthenticatedUser(data.session.user);
        setAuthViewMode(null);
        setInWorkspace(true);
        setActiveSection((prev) => (prev === 'auth' ? 'home' : prev));
        cleanOAuthCallbackUrl();
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === 'PASSWORD_RECOVERY') {
        setAuthViewMode('reset-password');
        return;
      }
      if (session?.user) {
        setAuthUser(session.user);
        hydrateAuthenticatedUser(session.user);
        if (event === 'SIGNED_IN') {
          setAuthViewMode(null);
          setInWorkspace(true);
          setActiveSection('home');
          cleanOAuthCallbackUrl();
        }
      } else {
        setAuthUser(null);
        setUserLibrary([]);
        setProfile(INITIAL_DEMO_PROFILE);
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [supabaseConfigured]);

  const unreadNotifications = notifications.filter((n) => !n.read).length;
  const unreadMessages = conversations.reduce((acc, c) => acc + c.unreadCount, 0);

  const handleEnterPlatform = (section: NavSection = 'explore') => {
    setAuthViewMode(null);
    setActiveSection(section);
    setSelectedGameId(null);
    setInWorkspace(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenAuth = (mode: AuthViewMode) => {
    setOauthError(null);
    setAuthViewMode(mode);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = async () => {
    await signOutAccount();
    setAuthUser(null);
    setFirebaseUser(null);
    setDemoPreviewMode(false);
    setUserLibrary([]);
    setProfile(INITIAL_DEMO_PROFILE);
    setActiveSection('explore');
    pushToast({ type: 'info', title: 'Signed out of YourUniverse' });
  };

  const handleNavigate = (section: NavSection) => {
    setActiveSection(section);
    if (section !== 'explore') {
      setSelectedGameId(null);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveLibraryEntry = async (
    entry: Omit<UserGameEntry, 'id' | 'updatedAt'>
  ) => {
    if (firebaseUser) {
      const res = await saveCloudLibraryEntry(entry);
      if (res.ok === false) {
        pushToast({
          type: 'error',
          title: 'Unable to update library',
          description: res.error,
        });
        return;
      }
      setUserLibrary(res.library);
      pushToast({
        type: 'success',
        title: `Saved ${entry.gameTitle}`,
        description: `List: ${entry.listStatus.replace('_', ' ')}`,
      });
      return;
    }

    if (!authUser) {
      handleOpenAuth('login');
      return;
    }
    const res = await upsertUserGameLibraryEntry(authUser.id, entry);
    if (!res.ok) {
      pushToast({
        type: 'error',
        title: 'Unable to update library',
        description: res.error,
      });
      return;
    }
    const refreshed = await fetchUserGameLibrary(authUser.id);
    setUserLibrary(refreshed);
    pushToast({
      type: 'success',
      title: `Saved ${entry.gameTitle}`,
      description: `List: ${entry.listStatus.replace('_', ' ')}`,
    });
  };

  const handleToggleFavorite = (gameId: string) => {
    const game = games.find((g) => g.id === gameId);
    setFavoriteGameIds((prev) => {
      const exists = prev.includes(gameId);
      const next = exists ? prev.filter((id) => id !== gameId) : [...prev, gameId];
      pushToast({
        type: 'success',
        title: exists ? 'Removed from demo favorites' : 'Added to demo favorites',
        description: game ? `${game.title} updated in demo list.` : undefined,
      });
      return next;
    });
  };

  const handleAddGameReview = (gameId: string, rating: number, comment: string) => {
    setGames((prev) =>
      prev.map((g) =>
        g.id === gameId
          ? {
              ...g,
              reviews: [
                {
                  id: `rev-${Date.now()}`,
                  author: profile.username,
                  rating,
                  comment,
                  createdAt: 'Just now',
                },
                ...g.reviews,
              ],
            }
          : g
      )
    );
    pushToast({ type: 'success', title: 'Demo review added' });
  };

  const handleToggleJoinTournament = (tournamentId: string) => {
    setTournaments((prev) =>
      prev.map((trn) => {
        if (trn.id !== tournamentId) return trn;
        const joining = !trn.joined;
        pushToast({
          type: 'success',
          title: joining ? `Registered for ${trn.title}` : `Left ${trn.title}`,
        });
        return {
          ...trn,
          joined: joining,
          registeredCount: joining
            ? Math.min(trn.maxParticipants, trn.registeredCount + 1)
            : Math.max(0, trn.registeredCount - 1),
        };
      })
    );
  };

  const handleCreateTournament = (input: {
    title: string;
    gameTitle: string;
    format: 'Solo' | 'Team';
    platform: PlatformType;
    maxParticipants: number;
    registrationDeadline: string;
    rulesSummary: string;
  }) => {
    const newTournament: TournamentItem = {
      id: `trn-${Date.now()}`,
      title: input.title,
      gameTitle: input.gameTitle,
      format: input.format,
      platform: input.platform,
      maxParticipants: input.maxParticipants,
      registeredCount: 1,
      registrationDeadline: input.registrationDeadline,
      startDate: `${input.registrationDeadline} 19:00 UTC`,
      status: 'Registration Open',
      entryType: 'Free Non-Cash',
      description: 'Organizer-created free community bracket.',
      rulesSummary: input.rulesSummary,
      joined: true,
      matches: [],
      isDemo: true,
    };
    setTournaments((prev) => [newTournament, ...prev]);
    pushToast({
      type: 'success',
      title: 'Tournament created',
      description: `${input.title} published to Tournament Arena.`,
    });
  };

  const handleVerifyMatch = (tournamentId: string, matchId: string) => {
    setTournaments((prev) =>
      prev.map((trn) =>
        trn.id === tournamentId
          ? {
              ...trn,
              matches: trn.matches.map((m) =>
                m.id === matchId ? { ...m, status: 'Completed' } : m
              ),
            }
          : trn
      )
    );
    pushToast({ type: 'success', title: 'Match result verified' });
  };

  const handleToggleJoinCommunity = (communityId: string) => {
    if (!isAuthenticated && !demoPreviewMode) {
      handleOpenAuth('login');
      return;
    }
    setCommunities((prev) =>
      prev.map((c) => {
        if (c.id !== communityId) return c;
        const joining = !c.joined;
        pushToast({
          type: 'info',
          title: joining ? `Joined ${c.name}` : `Left ${c.name}`,
        });
        return {
          ...c,
          joined: joining,
          memberCount: joining ? c.memberCount + 1 : Math.max(0, c.memberCount - 1),
        };
      })
    );
  };

  const handleCreatePost = (communityId: string, title: string, content: string) => {
    if (!isAuthenticated && !demoPreviewMode) {
      handleOpenAuth('login');
      return;
    }
    const com = communities.find((c) => c.id === communityId);
    const newPost: CommunityPost = {
      id: `post-${Date.now()}`,
      communityId,
      communityName: com?.name ?? 'Community',
      authorUsername: profile.username,
      authorRole: 'Member',
      title,
      content,
      createdAt: 'Just now',
      likes: 1,
      likedByMe: true,
      comments: [],
      isDemo: true,
    };
    setPosts((prev) => [newPost, ...prev]);
    pushToast({ type: 'success', title: 'Post published' });
  };

  const handleToggleLikePost = (postId: string) => {
    if (!isAuthenticated && !demoPreviewMode) {
      handleOpenAuth('login');
      return;
    }
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? {
              ...p,
              likedByMe: !p.likedByMe,
              likes: p.likedByMe ? Math.max(0, p.likes - 1) : p.likes + 1,
            }
          : p
      )
    );
  };

  const handleAddComment = (postId: string, text: string) => {
    if (!isAuthenticated && !demoPreviewMode) {
      handleOpenAuth('login');
      return;
    }
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? {
              ...p,
              comments: [
                ...p.comments,
                {
                  id: `cmt-${Date.now()}`,
                  author: profile.username,
                  text,
                  createdAt: 'Just now',
                },
              ],
            }
          : p
      )
    );
  };

  const handleReportPost = () => {
    pushToast({
      type: 'info',
      title: 'Content report queued',
      description: 'Moderation review logs require Stage 8 server configuration.',
    });
  };

  const handleSendSquadRequest = (candidateId: string) => {
    setCandidates((prev) =>
      prev.map((c) => (c.id === candidateId ? { ...c, requestStatus: 'sent' } : c))
    );
    pushToast({ type: 'success', title: 'Teammate request sent' });
  };

  const handleRespondSquadRequest = (
    candidateId: string,
    decision: 'accepted' | 'declined'
  ) => {
    setCandidates((prev) =>
      prev.map((c) => (c.id === candidateId ? { ...c, requestStatus: decision } : c))
    );
    pushToast({
      type: 'info',
      title: decision === 'accepted' ? 'Teammate accepted' : 'Squadmate disconnected',
    });
  };

  const handleCreateSquadNote = (note: string, platform: PlatformType) => {
    const entry: SquadCandidate = {
      id: `sq-${Date.now()}`,
      username: profile.username,
      displayName: profile.displayName,
      platforms: [platform],
      games: profile.favoriteGames.slice(0, 2),
      language: profile.language,
      region: profile.region,
      playingTimes: profile.playSchedule,
      note,
      requestStatus: 'accepted',
      isDemo: true,
    };
    setCandidates((prev) => [entry, ...prev]);
    pushToast({ type: 'success', title: 'Squad request posted' });
  };

  const handleSelectConversation = (conversationId: string) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === conversationId ? { ...c, unreadCount: 0 } : c))
    );
  };

  const handleSendMessage = (conversationId: string, text: string) => {
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setConversations((prev) =>
      prev.map((c) =>
        c.id === conversationId
          ? {
              ...c,
              lastTimestamp: time,
              messages: [
                ...c.messages,
                {
                  id: `msg-${Date.now()}`,
                  sender: profile.username,
                  text,
                  timestamp: time,
                  fromMe: true,
                },
              ],
            }
          : c
      )
    );
  };

  const handleMarkNotificationRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const handleMarkAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    pushToast({ type: 'info', title: 'All notifications marked read' });
  };

  const handleUpdateProfile = async (next: GamerProfile) => {
    setProfile(next);
    if (firebaseUser) {
      const res = await saveCloudProfile(next);
      if (res.ok === false) {
        pushToast({ type: 'error', title: 'Profile update failed', description: res.error });
        return;
      }
      setProfile(res.profile);
      pushToast({ type: 'success', title: 'Profile saved to Cloud SQL' });
      return;
    }
    if (authUser) {
      const res = await persistProfileUpdates(next);
      if (!res.ok) {
        pushToast({ type: 'error', title: 'Profile update failed', description: res.error });
        return;
      }
    }
    pushToast({
      type: 'success',
      title: isAuthenticated ? 'Profile saved' : 'Profile updated (Demo)',
    });
  };

  const isRouteProtected = !PUBLIC_SECTIONS.has(activeSection) && !isAuthenticated && !demoPreviewMode;

  const SECTION_NAMES: Record<NavSection, string> = {
    home: 'Home Dashboard',
    explore: 'Explore Games',
    tournaments: 'Tournaments',
    communities: 'Communities',
    leaderboards: 'Leaderboards',
    'find-players': 'Find Players',
    'ai-lab': 'YourUniverse AI Lab',
    messages: 'Messages',
    notifications: 'Notifications',
    profile: 'My Profile',
    settings: 'Settings',
    admin: 'Admin Preview',
    auth: 'Authentication',
  };

  return (
    <>
      {authViewMode ? (
        <AuthPage
          mode={authViewMode}
          oauthError={oauthError}
          onChangeMode={setAuthViewMode}
          onBack={() => setAuthViewMode(null)}
          onAuthSuccess={(message) => {
            setAuthViewMode(null);
            setInWorkspace(true);
            setActiveSection('home');
            pushToast({ type: 'success', title: message });
          }}
        />
      ) : !inWorkspace ? (
        <LandingPage
          onEnterPlatform={handleEnterPlatform}
          onOpenAuth={handleOpenAuth}
          isAuthenticated={isAuthenticated}
        />
      ) : (
        <AppShell
          activeSection={activeSection}
          onNavigate={handleNavigate}
          onOpenLanding={() => setInWorkspace(false)}
          onOpenAuth={handleOpenAuth}
          onLogout={handleLogout}
          isAuthenticated={isAuthenticated}
          demoPreviewMode={demoPreviewMode}
          profile={profile}
          unreadNotifications={unreadNotifications}
          unreadMessages={unreadMessages}
        >
          {isRouteProtected ? (
            <ProtectedRouteGate
              sectionName={SECTION_NAMES[activeSection]}
              supabaseConfigured={supabaseConfigured}
              onOpenAuth={handleOpenAuth}
              onEnableDemoPreview={() => {
                setDemoPreviewMode(true);
                pushToast({
                  type: 'info',
                  title: 'Demo UI Preview active',
                  description: 'Viewing Stage 1 demo data without simulated authentication.',
                });
              }}
            />
          ) : (
            <>
              {activeSection === 'home' && (
                <DashboardPage
                  profile={profile}
                  games={games}
                  favoriteGameIds={favoriteGameIds}
                  tournaments={tournaments}
                  communities={communities}
                  candidates={candidates}
                  posts={posts}
                  achievements={DEMO_ACHIEVEMENTS}
                  notifications={notifications}
                  onNavigate={handleNavigate}
                  onSelectGame={(gameId) => {
                    setSelectedGameId(gameId);
                    setActiveSection('explore');
                  }}
                />
              )}

              {activeSection === 'explore' && (
                <ExploreGamesPage
                  demoGames={games}
                  favoriteDemoGameIds={favoriteGameIds}
                  selectedDemoGameId={selectedGameId}
                  onSelectDemoGame={setSelectedGameId}
                  onToggleDemoFavorite={handleToggleFavorite}
                  onAddDemoReview={handleAddGameReview}
                  isAuthenticated={isAuthenticated}
                  userLibrary={userLibrary}
                  onSaveLibraryEntry={handleSaveLibraryEntry}
                  onRequireAuth={() => handleOpenAuth('login')}
                />
              )}

              {activeSection === 'tournaments' && (
                <TournamentsPage
                  tournaments={tournaments}
                  onToggleJoin={handleToggleJoinTournament}
                  onCreateTournament={handleCreateTournament}
                  onVerifyMatch={handleVerifyMatch}
                />
              )}

              {activeSection === 'communities' && (
                <CommunitiesPage
                  communities={communities}
                  posts={posts}
                  onToggleJoinCommunity={handleToggleJoinCommunity}
                  onCreatePost={handleCreatePost}
                  onToggleLikePost={handleToggleLikePost}
                  onAddComment={handleAddComment}
                  onReportPost={handleReportPost}
                />
              )}

              {activeSection === 'leaderboards' && (
                <LeaderboardsPage rows={DEMO_LEADERBOARD} achievements={DEMO_ACHIEVEMENTS} />
              )}

              {activeSection === 'find-players' && (
                <FindPlayersPage
                  profile={profile}
                  candidates={candidates}
                  onSendRequest={handleSendSquadRequest}
                  onRespondRequest={handleRespondSquadRequest}
                  onCreateSquadNote={handleCreateSquadNote}
                />
              )}

              {activeSection === 'ai-lab' && <AiLabPage />}

              {activeSection === 'messages' && (
                <MessagesPage
                  conversations={conversations}
                  onSelectConversation={handleSelectConversation}
                  onSendMessage={handleSendMessage}
                  onReportConversation={(user) =>
                    pushToast({
                      type: 'info',
                      title: `Safety action queued for @${user}`,
                      description: 'Blocking & reporting persist via Supabase in Stage 6.',
                    })
                  }
                />
              )}

              {activeSection === 'notifications' && (
                <NotificationsPage
                  notifications={notifications}
                  onMarkRead={handleMarkNotificationRead}
                  onMarkAllRead={handleMarkAllNotificationsRead}
                />
              )}

              {activeSection === 'profile' && (
                <ProfilePage
                  profile={profile}
                  achievements={DEMO_ACHIEVEMENTS}
                  userLibrary={userLibrary}
                  isAuthenticated={isAuthenticated}
                  onUpdateProfile={handleUpdateProfile}
                />
              )}

              {activeSection === 'settings' && (
                <SettingsPage
                  settings={settings}
                  onUpdateSettings={(next) => {
                    setSettings(next);
                    pushToast({ type: 'info', title: 'Preferences saved locally' });
                  }}
                />
              )}

              {activeSection === 'admin' && <AdminPreviewPage />}
            </>
          )}
        </AppShell>
      )}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}
