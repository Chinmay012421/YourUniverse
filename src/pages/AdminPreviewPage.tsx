import { useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { SectionHeader } from '../components/StatePrimitives';

interface ReportPreviewItem {
  id: string;
  target: string;
  reason: string;
  status: 'Open' | 'Resolved';
}

export function AdminPreviewPage() {
  const [reports, setReports] = useState<ReportPreviewItem[]>([
    {
      id: 'rep-1',
      target: 'Post #408 · Orbital Tacticians',
      reason: 'Off-topic promotional link',
      status: 'Open',
    },
    {
      id: 'rep-2',
      target: 'Match Result #m-4 · Midnight Time Trial',
      reason: 'Screenshot verification requested',
      status: 'Open',
    },
  ]);

  const toggleStatus = (id: string) => {
    setReports((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, status: r.status === 'Open' ? 'Resolved' : 'Open' } : r
      )
    );
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Admin Dashboard Preview (Stage 8)"
        subtitle="Preview of moderation and platform operations. Production enforcement requires server-side RBAC and RLS policies."
        isDemoNotice
      />

      <div className="rounded-xl border border-[#7C3AED]/40 bg-[#131222] p-4 flex items-start gap-3">
        <ShieldAlert className="h-5 w-5 text-[#C4B5FD] shrink-0 mt-0.5" aria-hidden="true" />
        <p className="text-xs sm:text-sm text-[#D1D5DB]">
          In Stage 8, administrator routes and mutations are strictly verified on the server and via PostgreSQL Row Level Security—never through frontend visibility alone.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Demo Registered Users', value: '1,284' },
          { label: 'Demo Active Communities', value: '4' },
          { label: 'Demo Open Brackets', value: '3' },
          {
            label: 'Open Reports',
            value: String(reports.filter((r) => r.status === 'Open').length),
          },
        ].map((stat) => (
          <div key={stat.label} className="rounded-xl border border-[#1E2230] bg-[#101219] p-4">
            <p className="text-xs text-[#9BA3B4]">{stat.label}</p>
            <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#F4F5F8]">
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-[#1E2230] bg-[#101219] divide-y divide-[#1C202E]">
        <div className="p-4">
          <h2 className="font-display text-base font-semibold text-[#F4F5F8]">
            Moderation Queue (Demo Preview)
          </h2>
        </div>
        {reports.map((rep) => (
          <div key={rep.id} className="p-4 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-[#F4F5F8]">{rep.target}</p>
              <p className="text-xs text-[#9BA3B4]">{rep.reason}</p>
            </div>
            <button
              type="button"
              onClick={() => toggleStatus(rep.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                rep.status === 'Resolved'
                  ? 'border border-[#2A3248] bg-[#151824] text-[#22D3EE]'
                  : 'bg-[#7C3AED] text-white hover:bg-[#6D28D9]'
              }`}
            >
              {rep.status === 'Resolved' ? 'Resolved' : 'Mark Resolved'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
