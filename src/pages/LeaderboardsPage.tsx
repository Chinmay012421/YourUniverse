import { useState } from 'react';
import { Award, CheckCircle2 } from 'lucide-react';
import { SectionHeader } from '../components/StatePrimitives';
import { AchievementItem, LeaderboardRow } from '../types';

interface LeaderboardsPageProps {
  rows: LeaderboardRow[];
  achievements: AchievementItem[];
}

export function LeaderboardsPage({ rows, achievements }: LeaderboardsPageProps) {
  const [period, setPeriod] = useState<'all' | 'global' | 'weekly' | 'monthly'>('all');

  const visibleRows = rows.filter((r) => (period === 'all' ? true : r.period === period));

  return (
    <div className="space-y-8">
      <SectionHeader
        title="Leaderboards & Achievements"
        subtitle="Rankings reflect verified platform match records. Sample figures below are clearly labelled as Stage 1 demo data."
        isDemoNotice
      />

      {/* Period Filter */}
      <div className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-[#101219] p-1 border border-[#1E2230]">
        {([
          { id: 'all', label: 'All Verified Demo' },
          { id: 'global', label: 'Global' },
          { id: 'weekly', label: 'Weekly' },
          { id: 'monthly', label: 'Monthly' },
        ] as const).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setPeriod(tab.id)}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              period === tab.id ? 'bg-[#7C3AED] text-white' : 'text-[#9BA3B4] hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Rankings Table */}
      <div className="rounded-xl border border-[#1E2230] bg-[#101219] overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#1E2230] text-xs font-medium text-[#8A93A6]">
              <th className="py-3 px-4">Rank</th>
              <th className="py-3 px-4">Player</th>
              <th className="py-3 px-4">Primary Title</th>
              <th className="py-3 px-4">Platform</th>
              <th className="py-3 px-4 text-right">Verified Wins</th>
              <th className="py-3 px-4 text-right">Points</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1A1E2B] text-sm">
            {visibleRows.map((row) => (
              <tr key={`${row.rank}-${row.username}`} className="hover:bg-[#151824] transition-colors">
                <td className="py-3 px-4 font-mono tabular-nums text-[#22D3EE] font-semibold">
                  #{row.rank}
                </td>
                <td className="py-3 px-4 font-medium text-[#F4F5F8]">@{row.username}</td>
                <td className="py-3 px-4 text-[#D1D5DB]">{row.primaryGame}</td>
                <td className="py-3 px-4 text-[#9BA3B4]">{row.platform}</td>
                <td className="py-3 px-4 text-right font-mono tabular-nums text-[#D1D5DB]">
                  {row.verifiedWins}
                </td>
                <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#F4F5F8]">
                  {row.points.toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Achievements Collection */}
      <section>
        <h2 className="font-display text-xl font-semibold text-[#F4F5F8] mb-4">
          Achievement Collection
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {achievements.map((ach) => (
            <div
              key={ach.id}
              className={`rounded-xl border p-4 ${
                ach.unlocked
                  ? 'border-[#2D354F] bg-[#111420]'
                  : 'border-[#1B1F2C] bg-[#0C0E14] opacity-75'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <span className="text-xs font-medium text-[#8B5CF6]">{ach.category}</span>
                {ach.unlocked ? (
                  <CheckCircle2 className="h-4 w-4 text-[#22D3EE]" aria-hidden="true" />
                ) : (
                  <Award className="h-4 w-4 text-[#6B7280]" aria-hidden="true" />
                )}
              </div>
              <h3 className="font-display text-sm font-semibold text-[#F4F5F8]">{ach.title}</h3>
              <p className="mt-1 text-xs text-[#9BA3B4] leading-relaxed">{ach.description}</p>
              <p className="mt-3 text-xs font-mono text-[#7F889B]">
                {ach.unlocked ? `Unlocked · ${ach.unlockedAt}` : 'Locked'}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
