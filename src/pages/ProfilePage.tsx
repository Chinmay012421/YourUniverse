import { useEffect, useState } from 'react';
import { Edit3, Save, User } from 'lucide-react';
import { SectionHeader } from '../components/StatePrimitives';
import {
  AchievementItem,
  GameLibraryListStatus,
  GamerProfile,
  PlatformType,
  UserGameEntry,
} from '../types';
import { validateUsername } from '../utils/validation';

interface ProfilePageProps {
  profile: GamerProfile;
  achievements: AchievementItem[];
  userLibrary: UserGameEntry[];
  isAuthenticated: boolean;
  onUpdateProfile: (updated: GamerProfile) => Promise<void> | void;
}

const LIST_LABELS: { id: GameLibraryListStatus; label: string }[] = [
  { id: 'favorite', label: 'Favourite Games' },
  { id: 'playing', label: 'Currently Playing' },
  { id: 'completed', label: 'Completed Games' },
  { id: 'want_to_play', label: 'Want to Play' },
  { id: 'dropped', label: 'Dropped Games' },
];

export function ProfilePage({
  profile,
  achievements,
  userLibrary,
  isAuthenticated,
  onUpdateProfile,
}: ProfilePageProps) {
  const [editing, setEditing] = useState(false);
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [username, setUsername] = useState(profile.username);
  const [bio, setBio] = useState(profile.bio);
  const [region, setRegion] = useState(profile.region);
  const [language, setLanguage] = useState(profile.language);
  const [platforms, setPlatforms] = useState<PlatformType[]>(profile.platforms);
  const [privacyPublic, setPrivacyPublic] = useState(profile.privacyPublic);
  const [error, setError] = useState<string | null>(null);
  const [activeListTab, setActiveListTab] = useState<GameLibraryListStatus>('playing');

  useEffect(() => {
    setDisplayName(profile.displayName);
    setUsername(profile.username);
    setBio(profile.bio);
    setRegion(profile.region);
    setLanguage(profile.language);
    setPlatforms(profile.platforms);
    setPrivacyPublic(profile.privacyPublic);
  }, [profile]);

  const togglePlatform = (plat: PlatformType) => {
    setPlatforms((prev) =>
      prev.includes(plat) ? (prev.length > 1 ? prev.filter((p) => p !== plat) : prev) : [...prev, plat]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const userErr = validateUsername(username);
    if (userErr) {
      setError(userErr);
      return;
    }
    if (displayName.trim().length < 2) {
      setError('Display name must be at least 2 characters.');
      return;
    }
    setError(null);
    await onUpdateProfile({
      ...profile,
      displayName: displayName.trim(),
      username: username.trim(),
      bio: bio.trim(),
      region: region.trim(),
      language: language.trim(),
      platforms,
      privacyPublic,
    });
    setEditing(false);
  };

  const filteredLibrary = userLibrary.filter((item) =>
    activeListTab === 'favorite'
      ? item.isFavorite || item.listStatus === 'favorite'
      : item.listStatus === activeListTab
  );

  return (
    <div className="space-y-6">
      <SectionHeader
        title="My Profile"
        subtitle={
          isAuthenticated
            ? `Signed in via ${profile.authProvider ?? 'Google'} · Synced with your YourUniverse profile.`
            : 'Customizable cross-platform gamer identity (Demo Preview).'
        }
        isDemoNotice={!isAuthenticated}
        action={
          <button
            type="button"
            onClick={() => setEditing((prev) => !prev)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#7C3AED] px-4 py-2 text-sm font-medium text-white hover:bg-[#6D28D9] transition-colors whitespace-nowrap"
          >
            <Edit3 className="h-4 w-4" aria-hidden="true" />
            {editing ? 'Cancel Edit' : 'Edit Profile'}
          </button>
        }
      />

      {/* Profile Header Banner */}
      <div className="rounded-xl border border-[#1E2230] bg-[#101219] overflow-hidden">
        <div
          className="h-28 w-full bg-gradient-to-r from-[#1A1330] via-[#13182A] to-[#0D212B] border-b border-[#1E2230]"
          aria-hidden="true"
        />
        <div className="px-6 pb-6 -mt-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="flex items-end gap-4">
            {profile.avatarUrl ? (
              <img
                src={profile.avatarUrl}
                alt={profile.displayName}
                referrerPolicy="no-referrer"
                className="h-20 w-20 rounded-xl object-cover border-2 border-[#09090D] bg-[#161925]"
              />
            ) : (
              <div className="h-20 w-20 rounded-xl border-2 border-[#09090D] bg-[#161925] flex items-center justify-center text-[#22D3EE]">
                <User className="h-8 w-8" aria-hidden="true" />
              </div>
            )}
            <div>
              <h2 className="font-display text-xl font-bold text-[#F4F5F8]">
                {profile.displayName}
              </h2>
              <p className="text-sm text-[#22D3EE]">
                @{profile.username}
                {profile.authProvider ? ` · ${profile.authProvider}` : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs text-[#9BA3B4] font-mono tabular-nums">
            <span>{profile.followers} followers</span>
            <span>{profile.following} following</span>
            <span>{profile.privacyPublic ? 'Public Profile' : 'Private Profile'}</span>
          </div>
        </div>
      </div>

      {editing ? (
        <form
          onSubmit={handleSave}
          className="rounded-xl border border-[#282E44] bg-[#101219] p-6 space-y-4"
        >
          <h3 className="font-display text-lg font-semibold text-[#F4F5F8]">
            Edit Gamer Identity
          </h3>
          {error && (
            <p role="alert" className="text-xs text-[#F87171]">
              {error}
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prof-display" className="block text-xs text-[#9BA3B4] mb-1">
                Display Name
              </label>
              <input
                id="prof-display"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full rounded-lg border border-[#262B3D] bg-[#0B0D12] px-3 py-2 text-sm text-[#F4F5F8]"
              />
            </div>
            <div>
              <label htmlFor="prof-username" className="block text-xs text-[#9BA3B4] mb-1">
                Unique Username
              </label>
              <input
                id="prof-username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full rounded-lg border border-[#262B3D] bg-[#0B0D12] px-3 py-2 text-sm text-[#F4F5F8]"
              />
            </div>
            <div>
              <label htmlFor="prof-region" className="block text-xs text-[#9BA3B4] mb-1">
                Region
              </label>
              <input
                id="prof-region"
                type="text"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                className="w-full rounded-lg border border-[#262B3D] bg-[#0B0D12] px-3 py-2 text-sm text-[#F4F5F8]"
              />
            </div>
            <div>
              <label htmlFor="prof-language" className="block text-xs text-[#9BA3B4] mb-1">
                Primary Language
              </label>
              <input
                id="prof-language"
                type="text"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full rounded-lg border border-[#262B3D] bg-[#0B0D12] px-3 py-2 text-sm text-[#F4F5F8]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="prof-bio" className="block text-xs text-[#9BA3B4] mb-1">
              Biography
            </label>
            <textarea
              id="prof-bio"
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full rounded-lg border border-[#262B3D] bg-[#0B0D12] px-3 py-2 text-sm text-[#F4F5F8]"
            />
          </div>

          <div>
            <p className="text-xs text-[#9BA3B4] mb-2">Gaming Platforms</p>
            <div className="flex flex-wrap gap-2">
              {(['PC', 'Console', 'Mobile'] as PlatformType[]).map((plat) => {
                const active = platforms.includes(plat);
                return (
                  <button
                    key={plat}
                    type="button"
                    onClick={() => togglePlatform(plat)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium border transition-colors ${
                      active
                        ? 'border-[#7C3AED] bg-[#7C3AED]/20 text-white'
                        : 'border-[#262B3D] bg-[#0B0D12] text-[#9BA3B4]'
                    }`}
                  >
                    {plat}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-sm text-[#D1D5DB] cursor-pointer">
            <input
              type="checkbox"
              checked={privacyPublic}
              onChange={(e) => setPrivacyPublic(e.target.checked)}
              className="rounded border-[#262B3D] bg-[#0B0D12]"
            />
            Show profile in public Squad Finder &amp; Leaderboards
          </label>

          <div className="flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-[#7C3AED] px-4 py-2 text-sm font-medium text-white hover:bg-[#6D28D9]"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              Save Profile
            </button>
          </div>
        </form>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-5">
            <div className="rounded-xl border border-[#1E2230] bg-[#101219] p-5">
              <h3 className="font-display text-base font-semibold text-[#F4F5F8]">Biography</h3>
              <p className="mt-2 text-sm text-[#D1D5DB] leading-relaxed">
                {profile.bio || 'No biography set yet.'}
              </p>
              <p className="mt-4 text-xs text-[#9BA3B4]">
                Platforms: {profile.platforms.join(' / ')} · Region: {profile.region} · Language:{' '}
                {profile.language}
              </p>
              <p className="mt-1 text-xs text-[#9BA3B4]">Schedule: {profile.playSchedule}</p>
            </div>

            {/* Supabase User Game Library Section */}
            <div className="rounded-xl border border-[#1E2230] bg-[#101219] p-5 space-y-4">
              <h3 className="font-display text-base font-semibold text-[#F4F5F8]">
                My Game Library ({userLibrary.length})
              </h3>
              <div className="flex flex-wrap gap-1 rounded-lg bg-[#0B0D12] p-1 border border-[#1B1F2C]">
                {LIST_LABELS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveListTab(tab.id)}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                      activeListTab === tab.id
                        ? 'bg-[#7C3AED] text-white'
                        : 'text-[#9BA3B4] hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              {filteredLibrary.length === 0 ? (
                <p className="text-xs text-[#9BA3B4]">
                  No games saved in this list yet. Open any game in Explore Games to add it.
                </p>
              ) : (
                <div className="divide-y divide-[#1C202E]">
                  {filteredLibrary.map((entry) => (
                    <div key={entry.id} className="py-2.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#F4F5F8] truncate">
                          {entry.gameTitle}
                        </p>
                        <p className="text-xs text-[#8A93A6] truncate">
                          {entry.providerSource.toUpperCase()} · {entry.gamePlatforms.slice(0, 3).join(' / ') || 'Multi-platform'}
                        </p>
                      </div>
                      {entry.rating && (
                        <span className="font-mono text-xs tabular-nums text-[#22D3EE] shrink-0">
                          {entry.rating}/5
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 rounded-xl border border-[#1E2230] bg-[#101219] p-5">
            <h3 className="font-display text-base font-semibold text-[#F4F5F8] mb-3">
              Unlocked Achievements
            </h3>
            <div className="divide-y divide-[#1C202E]">
              {achievements
                .filter((a) => a.unlocked)
                .map((ach) => (
                  <div key={ach.id} className="py-2.5 first:pt-0 last:pb-0">
                    <p className="text-sm font-medium text-[#F4F5F8]">{ach.title}</p>
                    <p className="text-xs text-[#9BA3B4]">{ach.description}</p>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
