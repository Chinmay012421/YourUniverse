import { useEffect, useState } from 'react';
import { SectionHeader } from '../components/StatePrimitives';
import { getIntegrationStatuses } from '../integrations/configStatus';
import {
  hydrateSupabaseRuntimeConfig,
  subscribeSupabaseConfig,
} from '../integrations/supabaseClient';
import { AppSettings, PlatformType } from '../types';

interface SettingsPageProps {
  settings: AppSettings;
  onUpdateSettings: (next: AppSettings) => void;
}

export function SettingsPage({ settings, onUpdateSettings }: SettingsPageProps) {
  const [runtimeStatus, setRuntimeStatus] = useState<{
    rawgConfigured: boolean;
    igdbConfigured: boolean;
    activeProvider: 'rawg' | 'igdb' | 'public' | null;
    geminiConfigured: boolean;
    cloudDbConfigured: boolean;
  }>({
    rawgConfigured: false,
    igdbConfigured: false,
    activeProvider: null,
    geminiConfigured: false,
    cloudDbConfigured: false,
  });
  const [, setConfigTick] = useState(0);

  useEffect(() => {
    const unsub = subscribeSupabaseConfig(() => setConfigTick((t) => t + 1));
    hydrateSupabaseRuntimeConfig().then(() => setConfigTick((t) => t + 1));

    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) {
          setRuntimeStatus({
            rawgConfigured: Boolean(data.catalogue?.rawgConfigured),
            igdbConfigured: Boolean(data.catalogue?.igdbConfigured),
            activeProvider: data.catalogue?.activeProvider ?? null,
            geminiConfigured: Boolean(data.geminiConfigured),
            cloudDbConfigured: Boolean(data.cloudDbConfigured),
          });
        }
      })
      .catch(() => {});

    return unsub;
  }, []);

  const integrations = getIntegrationStatuses(runtimeStatus);

  const toggle = (key: keyof Pick<
    AppSettings,
    | 'profilePublic'
    | 'showOnlinePresence'
    | 'allowSquadRequests'
    | 'notifyTournaments'
    | 'notifyCommunities'
    | 'notifyMessages'
  >) => {
    onUpdateSettings({ ...settings, [key]: !settings[key] });
  };

  return (
    <div className="space-y-8">
      <SectionHeader
        title="Settings & Integrations"
        subtitle="Manage privacy preferences, notification channels, and inspect external backend service readiness."
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 rounded-xl border border-[#1E2230] bg-[#101219] p-5 space-y-4">
          <h2 className="font-display text-base font-semibold text-[#F4F5F8]">
            Privacy &amp; Safety
          </h2>

          {[
            {
              key: 'profilePublic' as const,
              label: 'Public gamer profile visibility',
              hint: 'Allow other gamers to discover your profile in Squad Finder.',
            },
            {
              key: 'showOnlinePresence' as const,
              label: 'Display active session status',
              hint: 'Share general platform readiness with connected squadmates.',
            },
            {
              key: 'allowSquadRequests' as const,
              label: 'Accept incoming teammate requests',
              hint: 'Enable compatible players to invite you into squads.',
            },
          ].map((item) => (
            <label
              key={item.key}
              className="flex items-start justify-between gap-4 py-2 border-b border-[#1A1E2B] last:border-b-0 cursor-pointer"
            >
              <div>
                <span className="block text-sm font-medium text-[#F4F5F8]">{item.label}</span>
                <span className="block text-xs text-[#9BA3B4]">{item.hint}</span>
              </div>
              <input
                type="checkbox"
                checked={settings[item.key]}
                onChange={() => toggle(item.key)}
                className="mt-1 h-4 w-4 rounded border-[#262B3D] bg-[#0B0D12]"
              />
            </label>
          ))}
        </div>

        <div className="lg:col-span-6 rounded-xl border border-[#1E2230] bg-[#101219] p-5 space-y-4">
          <h2 className="font-display text-base font-semibold text-[#F4F5F8]">
            Notifications &amp; Default Platform
          </h2>

          {[
            {
              key: 'notifyTournaments' as const,
              label: 'Tournament check-ins and match updates',
            },
            {
              key: 'notifyCommunities' as const,
              label: 'Community replies and mentions',
            },
            {
              key: 'notifyMessages' as const,
              label: 'Direct teammate messages',
            },
          ].map((item) => (
            <label
              key={item.key}
              className="flex items-center justify-between gap-4 py-2 border-b border-[#1A1E2B] cursor-pointer"
            >
              <span className="text-sm font-medium text-[#F4F5F8]">{item.label}</span>
              <input
                type="checkbox"
                checked={settings[item.key]}
                onChange={() => toggle(item.key)}
                className="h-4 w-4 rounded border-[#262B3D] bg-[#0B0D12]"
              />
            </label>
          ))}

          <div>
            <label htmlFor="pref-platform" className="block text-xs text-[#9BA3B4] mb-1.5">
              Default Platform Filter
            </label>
            <select
              id="pref-platform"
              value={settings.preferredPlatform}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  preferredPlatform: e.target.value as PlatformType,
                })
              }
              className="w-full rounded-lg border border-[#262B3D] bg-[#0B0D12] px-3 py-2 text-sm text-[#F4F5F8]"
            >
              <option value="PC">PC</option>
              <option value="Console">Console</option>
              <option value="Mobile">Mobile</option>
            </select>
          </div>
        </div>
      </div>

      {/* External Service Readiness Table */}
      <section className="rounded-xl border border-[#1E2230] bg-[#101219] p-5">
        <h2 className="font-display text-base font-semibold text-[#F4F5F8] mb-1">
          External Services Configuration Roadmap
        </h2>
        <p className="text-xs text-[#9BA3B4] mb-4">
          Honest integration status for upcoming stages. Credentials are never embedded in client bundles.
        </p>

        <div className="divide-y divide-[#1C202E]">
          {integrations.map((svc) => (
            <div
              key={svc.id}
              className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div>
                <p className="text-sm font-semibold text-[#F4F5F8]">
                  {svc.name}{' '}
                  <span className="font-mono text-xs text-[#8B5CF6]">({svc.stage})</span>
                </p>
                <p className="text-xs text-[#9BA3B4] mt-0.5">{svc.summary}</p>
              </div>
              <div className="text-left sm:text-right shrink-0">
                <p
                  className={`text-xs font-medium ${
                    svc.configured ? 'text-[#22D3EE]' : 'text-[#FBBF24]'
                  }`}
                >
                  {svc.configured ? 'Configured' : 'Requires Setup'}
                </p>
                <p className="font-mono text-[11px] text-[#7F889B]">
                  {svc.requiredEnv.join(', ')}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
