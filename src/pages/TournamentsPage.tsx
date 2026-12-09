import { useState } from 'react';
import { Calendar, CheckCircle2, Plus, Trophy, Users } from 'lucide-react';
import { EmptyState, SectionHeader } from '../components/StatePrimitives';
import { PlatformType, TournamentItem } from '../types';
import { validateTournamentInput } from '../utils/validation';

interface TournamentsPageProps {
  tournaments: TournamentItem[];
  onToggleJoin: (tournamentId: string) => void;
  onCreateTournament: (input: {
    title: string;
    gameTitle: string;
    format: 'Solo' | 'Team';
    platform: PlatformType;
    maxParticipants: number;
    registrationDeadline: string;
    rulesSummary: string;
  }) => void;
  onVerifyMatch: (tournamentId: string, matchId: string) => void;
}

export function TournamentsPage({
  tournaments,
  onToggleJoin,
  onCreateTournament,
  onVerifyMatch,
}: TournamentsPageProps) {
  const [formatFilter, setFormatFilter] = useState<'All' | 'Solo' | 'Team'>('All');
  const [showCreate, setShowCreate] = useState(false);
  const [selectedId, setSelectedId] = useState<string>(tournaments[0]?.id ?? '');

  const [title, setTitle] = useState('');
  const [gameTitle, setGameTitle] = useState('Nebula Protocol');
  const [format, setFormat] = useState<'Solo' | 'Team'>('Team');
  const [platform, setPlatform] = useState<PlatformType>('PC');
  const [maxParticipants, setMaxParticipants] = useState(16);
  const [deadline, setDeadline] = useState('2026-12-24');
  const [rulesSummary, setRulesSummary] = useState('Best-of-3 single elimination. Free non-cash bracket.');
  const [formError, setFormError] = useState<string | null>(null);

  const visibleTournaments = tournaments.filter((t) =>
    formatFilter === 'All' ? true : t.format === formatFilter
  );

  const activeTournament =
    visibleTournaments.find((t) => t.id === selectedId) ?? visibleTournaments[0] ?? null;

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateTournamentInput({
      title,
      gameTitle,
      maxParticipants,
      registrationDeadline: deadline,
    });
    if (err) {
      setFormError(err);
      return;
    }
    onCreateTournament({
      title: title.trim(),
      gameTitle: gameTitle.trim(),
      format,
      platform,
      maxParticipants,
      registrationDeadline: deadline,
      rulesSummary: rulesSummary.trim(),
    });
    setTitle('');
    setFormError(null);
    setShowCreate(false);
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Tournament Arena"
        subtitle="Free, non-cash community brackets across PC, Console, and Mobile. No betting or cash wagering."
        isDemoNotice
        action={
          <button
            type="button"
            onClick={() => setShowCreate((prev) => !prev)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#7C3AED] px-4 py-2 text-sm font-medium text-white hover:bg-[#6D28D9] transition-colors whitespace-nowrap"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {showCreate ? 'Close Form' : 'Create Tournament'}
          </button>
        }
      />

      {showCreate && (
        <form
          onSubmit={handleCreateSubmit}
          className="rounded-xl border border-[#282E44] bg-[#101219] p-5 space-y-4"
        >
          <h2 className="font-display text-lg font-semibold text-[#F4F5F8]">
            Create Free Non-Cash Tournament (Demo State)
          </h2>
          {formError && (
            <p role="alert" className="text-xs text-[#F87171]">
              {formError}
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label htmlFor="trn-title" className="block text-xs font-medium text-[#9BA3B4] mb-1">
                Tournament Title
              </label>
              <input
                id="trn-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Solstice Open Bracket"
                className="w-full rounded-lg border border-[#262B3D] bg-[#0B0D12] px-3 py-2 text-sm text-[#F4F5F8]"
              />
            </div>
            <div>
              <label htmlFor="trn-game" className="block text-xs font-medium text-[#9BA3B4] mb-1">
                Game Title
              </label>
              <input
                id="trn-game"
                type="text"
                value={gameTitle}
                onChange={(e) => setGameTitle(e.target.value)}
                className="w-full rounded-lg border border-[#262B3D] bg-[#0B0D12] px-3 py-2 text-sm text-[#F4F5F8]"
              />
            </div>
            <div>
              <label htmlFor="trn-format" className="block text-xs font-medium text-[#9BA3B4] mb-1">
                Format
              </label>
              <select
                id="trn-format"
                value={format}
                onChange={(e) => setFormat(e.target.value as 'Solo' | 'Team')}
                className="w-full rounded-lg border border-[#262B3D] bg-[#0B0D12] px-3 py-2 text-sm text-[#F4F5F8]"
              >
                <option value="Team">Team Competition</option>
                <option value="Solo">Solo Competition</option>
              </select>
            </div>
            <div>
              <label htmlFor="trn-platform" className="block text-xs font-medium text-[#9BA3B4] mb-1">
                Platform
              </label>
              <select
                id="trn-platform"
                value={platform}
                onChange={(e) => setPlatform(e.target.value as PlatformType)}
                className="w-full rounded-lg border border-[#262B3D] bg-[#0B0D12] px-3 py-2 text-sm text-[#F4F5F8]"
              >
                <option value="PC">PC</option>
                <option value="Console">Console</option>
                <option value="Mobile">Mobile</option>
              </select>
            </div>
            <div>
              <label htmlFor="trn-cap" className="block text-xs font-medium text-[#9BA3B4] mb-1">
                Max Participants
              </label>
              <input
                id="trn-cap"
                type="number"
                min={4}
                max={128}
                value={maxParticipants}
                onChange={(e) => setMaxParticipants(Number(e.target.value))}
                className="w-full rounded-lg border border-[#262B3D] bg-[#0B0D12] px-3 py-2 text-sm text-[#F4F5F8] font-mono tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="trn-deadline" className="block text-xs font-medium text-[#9BA3B4] mb-1">
                Registration Deadline
              </label>
              <input
                id="trn-deadline"
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full rounded-lg border border-[#262B3D] bg-[#0B0D12] px-3 py-2 text-sm text-[#F4F5F8]"
              />
            </div>
          </div>
          <div>
            <label htmlFor="trn-rules" className="block text-xs font-medium text-[#9BA3B4] mb-1">
              Rules Summary
            </label>
            <input
              id="trn-rules"
              type="text"
              value={rulesSummary}
              onChange={(e) => setRulesSummary(e.target.value)}
              className="w-full rounded-lg border border-[#262B3D] bg-[#0B0D12] px-3 py-2 text-sm text-[#F4F5F8]"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="rounded-lg border border-[#262B3D] px-4 py-2 text-sm text-[#9BA3B4] hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#7C3AED] px-4 py-2 text-sm font-medium text-white hover:bg-[#6D28D9]"
            >
              Publish Bracket
            </button>
          </div>
        </form>
      )}

      {/* Format Filter Tabs */}
      <div className="inline-flex items-center gap-1 rounded-lg bg-[#101219] p-1 border border-[#1E2230]">
        {(['All', 'Team', 'Solo'] as const).map((fmt) => (
          <button
            key={fmt}
            type="button"
            onClick={() => setFormatFilter(fmt)}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              formatFilter === fmt ? 'bg-[#7C3AED] text-white' : 'text-[#9BA3B4] hover:text-white'
            }`}
          >
            {fmt === 'All' ? 'All Brackets' : `${fmt} Competitions`}
          </button>
        ))}
      </div>

      {visibleTournaments.length === 0 ? (
        <EmptyState
          title="No tournaments in this format"
          description="Create a new free tournament or switch back to All Brackets."
          actionLabel="Show All Brackets"
          onAction={() => setFormatFilter('All')}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Tournament List */}
          <div className="lg:col-span-5 space-y-3">
            {visibleTournaments.map((trn) => {
              const selected = activeTournament?.id === trn.id;
              return (
                <button
                  key={trn.id}
                  type="button"
                  onClick={() => setSelectedId(trn.id)}
                  className={`w-full text-left rounded-xl border p-4 transition-colors ${
                    selected
                      ? 'border-[#7C3AED] bg-[#141624]'
                      : 'border-[#1E2230] bg-[#101219] hover:border-[#2E344A]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="font-display text-base font-semibold text-[#F4F5F8]">
                      {trn.title}
                    </h2>
                    <span className="text-xs font-medium text-[#22D3EE] shrink-0">
                      {trn.status}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#9BA3B4]">
                    {trn.gameTitle} · {trn.format} · {trn.platform} · {trn.entryType}
                  </p>
                  <div className="mt-3 flex items-center justify-between text-xs text-[#8A93A6] font-mono tabular-nums">
                    <span>
                      {trn.registeredCount}/{trn.maxParticipants} registered
                    </span>
                    <span>Deadline {trn.registrationDeadline}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected Bracket & Match Schedule */}
          {activeTournament && (
            <div className="lg:col-span-7 rounded-xl border border-[#1E2230] bg-[#101219] p-5 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-[#1C202E] pb-4">
                <div>
                  <p className="text-xs font-medium text-[#22D3EE]">
                    {activeTournament.entryType} · {activeTournament.platform}
                  </p>
                  <h2 className="mt-1 font-display text-xl font-semibold text-[#F4F5F8]">
                    {activeTournament.title}
                  </h2>
                  <p className="mt-1.5 text-sm text-[#9BA3B4]">{activeTournament.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleJoin(activeTournament.id)}
                  className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    activeTournament.joined
                      ? 'border border-[#333B54] bg-[#181C2B] text-[#E5E7EB] hover:bg-[#22273B]'
                      : 'bg-[#7C3AED] text-white hover:bg-[#6D28D9]'
                  }`}
                >
                  {activeTournament.joined ? 'Leave Bracket' : 'Register Now'}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="rounded-lg border border-[#1C202E] bg-[#0B0D12] p-3">
                  <div className="flex items-center gap-1.5 text-[#8A93A6]">
                    <Users className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Participants</span>
                  </div>
                  <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-[#F4F5F8]">
                    {activeTournament.registeredCount} / {activeTournament.maxParticipants}
                  </p>
                </div>
                <div className="rounded-lg border border-[#1C202E] bg-[#0B0D12] p-3">
                  <div className="flex items-center gap-1.5 text-[#8A93A6]">
                    <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Start Time</span>
                  </div>
                  <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-[#F4F5F8]">
                    {activeTournament.startDate}
                  </p>
                </div>
                <div className="rounded-lg border border-[#1C202E] bg-[#0B0D12] p-3">
                  <div className="flex items-center gap-1.5 text-[#8A93A6]">
                    <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Format</span>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-[#F4F5F8]">
                    {activeTournament.format}
                  </p>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8A93A6] mb-1.5">
                  Rules &amp; Fair Play
                </h3>
                <p className="text-sm text-[#D1D5DB]">{activeTournament.rulesSummary}</p>
              </div>

              <div>
                <h3 className="font-display text-base font-semibold text-[#F4F5F8] mb-3">
                  Match Schedule &amp; Verification
                </h3>
                {activeTournament.matches.length === 0 ? (
                  <p className="text-sm text-[#9BA3B4]">
                    Matches generate once registration closes on {activeTournament.registrationDeadline}.
                  </p>
                ) : (
                  <div className="divide-y divide-[#1C202E] rounded-lg border border-[#1C202E] bg-[#0B0D12]">
                    {activeTournament.matches.map((match) => (
                      <div
                        key={match.id}
                        className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div>
                          <p className="text-xs text-[#8A93A6]">
                            {match.round} · {match.scheduledAt}
                          </p>
                          <p className="mt-0.5 text-sm font-medium text-[#F4F5F8]">
                            {match.playerA} vs {match.playerB}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-sm tabular-nums text-[#22D3EE]">
                            {match.scoreA !== null ? `${match.scoreA} - ${match.scoreB}` : 'Pending'}
                          </span>
                          {match.status === 'Verification Pending' ? (
                            <button
                              type="button"
                              onClick={() => onVerifyMatch(activeTournament.id, match.id)}
                              className="inline-flex items-center gap-1 rounded-md bg-[#7C3AED] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#6D28D9]"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                              Verify Result
                            </button>
                          ) : (
                            <span className="text-xs text-[#9BA3B4]">{match.status}</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
