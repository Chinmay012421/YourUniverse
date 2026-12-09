import { useMemo, useState } from 'react';
import { Check, Plus, UserPlus, X } from 'lucide-react';
import { EmptyState, SectionHeader } from '../components/StatePrimitives';
import { GamerProfile, PlatformType, SquadCandidate } from '../types';
import { computeSquadCompatibility } from '../utils/filtering';

interface FindPlayersPageProps {
  profile: GamerProfile;
  candidates: SquadCandidate[];
  onSendRequest: (candidateId: string) => void;
  onRespondRequest: (candidateId: string, decision: 'accepted' | 'declined') => void;
  onCreateSquadNote: (note: string, platform: PlatformType) => void;
}

export function FindPlayersPage({
  profile,
  candidates,
  onSendRequest,
  onRespondRequest,
  onCreateSquadNote,
}: FindPlayersPageProps) {
  const [platformFilter, setPlatformFilter] = useState<'All' | PlatformType>('All');
  const [regionFilter, setRegionFilter] = useState('All');
  const [languageFilter, setLanguageFilter] = useState('All');
  const [squadNote, setSquadNote] = useState('');
  const [squadPlatform, setSquadPlatform] = useState<PlatformType>(profile.platforms[0] ?? 'PC');
  const [showPostBox, setShowPostBox] = useState(false);

  const regions = useMemo(
    () => ['All', ...Array.from(new Set(candidates.map((c) => c.region)))],
    [candidates]
  );

  const languages = useMemo(
    () => ['All', ...Array.from(new Set(candidates.map((c) => c.language)))],
    [candidates]
  );

  const rankedCandidates = useMemo(() => {
    return candidates
      .filter((c) => {
        if (platformFilter !== 'All' && !c.platforms.includes(platformFilter)) return false;
        if (regionFilter !== 'All' && c.region !== regionFilter) return false;
        if (languageFilter !== 'All' && c.language !== languageFilter) return false;
        return true;
      })
      .map((candidate) => ({
        candidate,
        compatibility: computeSquadCompatibility(profile, candidate),
      }))
      .sort((a, b) => b.compatibility.score - a.compatibility.score);
  }, [candidates, platformFilter, regionFilter, languageFilter, profile]);

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Find Players & Squad Finder"
        subtitle="Compatibility matches use shared titles, platforms, region, language, and play times. Private contact details and exact locations are never exposed."
        isDemoNotice
        action={
          <button
            type="button"
            onClick={() => setShowPostBox((prev) => !prev)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#7C3AED] px-4 py-2 text-sm font-medium text-white hover:bg-[#6D28D9] transition-colors whitespace-nowrap"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {showPostBox ? 'Close Request' : 'Post Squad Request'}
          </button>
        }
      />

      {showPostBox && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (squadNote.trim().length < 6) return;
            onCreateSquadNote(squadNote.trim(), squadPlatform);
            setSquadNote('');
            setShowPostBox(false);
          }}
          className="rounded-xl border border-[#282E44] bg-[#101219] p-5 space-y-3"
        >
          <h2 className="font-display text-base font-semibold text-[#F4F5F8]">
            Create Public Squad Request (Safe Region Only)
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label htmlFor="squad-note" className="block text-xs text-[#9BA3B4] mb-1">
                Playstyle &amp; Goals
              </label>
              <input
                id="squad-note"
                type="text"
                value={squadNote}
                onChange={(e) => setSquadNote(e.target.value)}
                placeholder="Looking for ranked duo / weekend scrim teammates..."
                className="w-full rounded-lg border border-[#262B3D] bg-[#0B0D12] px-3 py-2 text-sm text-[#F4F5F8]"
              />
            </div>
            <div>
              <label htmlFor="squad-plat" className="block text-xs text-[#9BA3B4] mb-1">
                Primary Platform
              </label>
              <select
                id="squad-plat"
                value={squadPlatform}
                onChange={(e) => setSquadPlatform(e.target.value as PlatformType)}
                className="w-full rounded-lg border border-[#262B3D] bg-[#0B0D12] px-3 py-2 text-sm text-[#F4F5F8]"
              >
                <option value="PC">PC</option>
                <option value="Console">Console</option>
                <option value="Mobile">Mobile</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="rounded-lg bg-[#7C3AED] px-4 py-2 text-sm font-medium text-white hover:bg-[#6D28D9]"
            >
              Publish Squad Request
            </button>
          </div>
        </form>
      )}

      {/* Filter Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-xl border border-[#1E2230] bg-[#101219] p-4">
        <div>
          <label htmlFor="sq-platform" className="block text-xs text-[#8A93A6] mb-1">
            Platform
          </label>
          <select
            id="sq-platform"
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value as 'All' | PlatformType)}
            className="w-full rounded-lg border border-[#262B3D] bg-[#0B0D12] px-3 py-2 text-sm text-[#F4F5F8]"
          >
            <option value="All">All Platforms</option>
            <option value="PC">PC</option>
            <option value="Console">Console</option>
            <option value="Mobile">Mobile</option>
          </select>
        </div>

        <div>
          <label htmlFor="sq-region" className="block text-xs text-[#8A93A6] mb-1">
            Region
          </label>
          <select
            id="sq-region"
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value)}
            className="w-full rounded-lg border border-[#262B3D] bg-[#0B0D12] px-3 py-2 text-sm text-[#F4F5F8]"
          >
            {regions.map((r) => (
              <option key={r} value={r}>
                {r === 'All' ? 'All Regions' : r}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="sq-lang" className="block text-xs text-[#8A93A6] mb-1">
            Language
          </label>
          <select
            id="sq-lang"
            value={languageFilter}
            onChange={(e) => setLanguageFilter(e.target.value)}
            className="w-full rounded-lg border border-[#262B3D] bg-[#0B0D12] px-3 py-2 text-sm text-[#F4F5F8]"
          >
            {languages.map((l) => (
              <option key={l} value={l}>
                {l === 'All' ? 'All Languages' : l}
              </option>
            ))}
          </select>
        </div>
      </div>

      {rankedCandidates.length === 0 ? (
        <EmptyState
          title="No matching squad candidates"
          description="Broaden your region, platform, or language filters to discover compatible players."
          actionLabel="Reset Squad Filters"
          onAction={() => {
            setPlatformFilter('All');
            setRegionFilter('All');
            setLanguageFilter('All');
          }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {rankedCandidates.map(({ candidate, compatibility }) => (
            <div
              key={candidate.id}
              className="rounded-xl border border-[#1E2230] bg-[#101219] p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-base font-semibold text-[#F4F5F8]">
                      @{candidate.username}
                    </h2>
                    <p className="text-xs text-[#9BA3B4]">
                      {candidate.platforms.join(' / ')} · {candidate.region} · {candidate.language}
                    </p>
                  </div>
                  <span className="font-mono text-sm font-semibold tabular-nums text-[#22D3EE]">
                    {compatibility.score}% match
                  </span>
                </div>

                <p className="mt-3 text-sm text-[#D1D5DB]">{candidate.note}</p>

                <p className="mt-3 text-xs text-[#8A93A6]">
                  Games: {candidate.games.join(' · ')}
                </p>
                <p className="mt-1 text-xs text-[#8A93A6]">
                  Schedule: {candidate.playingTimes}
                  {compatibility.reasons.length > 0 && ` · ${compatibility.reasons.join(' · ')}`}
                </p>
              </div>

              <div className="pt-3 border-t border-[#1C202E] flex items-center justify-between gap-3">
                {candidate.requestStatus === 'none' && (
                  <button
                    type="button"
                    onClick={() => onSendRequest(candidate.id)}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#7C3AED] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#6D28D9] transition-colors"
                  >
                    <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                    Send Teammate Request
                  </button>
                )}
                {candidate.requestStatus === 'sent' && (
                  <span className="text-xs font-medium text-[#C4B5FD]">
                    Request sent (Demo)
                  </span>
                )}
                {candidate.requestStatus === 'accepted' && (
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-[#22D3EE]">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Squadmate Connected
                    </span>
                    <button
                      type="button"
                      onClick={() => onRespondRequest(candidate.id, 'declined')}
                      aria-label={`Remove ${candidate.username} from squad`}
                      className="inline-flex items-center gap-1 text-xs text-[#8A93A6] hover:text-[#F87171]"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                      Disconnect
                    </button>
                  </div>
                )}
                {candidate.requestStatus === 'declined' && (
                  <button
                    type="button"
                    onClick={() => onSendRequest(candidate.id)}
                    className="text-xs font-medium text-[#9BA3B4] hover:text-white"
                  >
                    Send Request Again
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
