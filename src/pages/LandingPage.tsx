import { useState } from 'react';
import { ArrowRight, CheckCircle2, Compass, Cpu, Shield, Trophy, Users } from 'lucide-react';
import { motion } from 'motion/react';
import { BrandMark } from '../components/BrandMark';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { HERO_ARENA_IMAGE } from '../services/demoData';
import { AuthViewMode, NavSection } from '../types';
import { validateEmail } from '../utils/validation';

interface LandingPageProps {
  onEnterPlatform: (initialSection?: NavSection) => void;
  onOpenAuth: (mode: AuthViewMode) => void;
  isAuthenticated: boolean;
}

const CAPABILITIES = [
  {
    index: '01.',
    title: 'Cross-Platform Game Discovery',
    description:
      'Search and filter PC, Mobile, and Console titles by genre, release year, and verified community reviews without fabricated metadata.',
    section: 'explore' as NavSection,
    icon: Compass,
    span: 'lg:col-span-2',
  },
  {
    index: '02.',
    title: 'Free Non-Cash Tournament Arena',
    description:
      'Organize solo or team brackets with registration deadlines, seeding, match reporting, and transparent result verification.',
    section: 'tournaments' as NavSection,
    icon: Trophy,
    span: 'lg:col-span-1',
  },
  {
    index: '03.',
    title: 'Compatibility-Driven Squad Finder',
    description:
      'Match with teammates by shared titles, platforms, language, region, and playing schedules while keeping personal details private.',
    section: 'find-players' as NavSection,
    icon: Users,
    span: 'lg:col-span-1',
  },
  {
    index: '04.',
    title: 'YourUniverse AI Lab',
    description:
      'Seven focused gaming assistants for game discovery, strategy coaching, PC build compatibility, and squad planning powered securely via server-side Gemini integration.',
    section: 'ai-lab' as NavSection,
    icon: Cpu,
    span: 'lg:col-span-2',
  },
];

export function LandingPage({
  onEnterPlatform,
  onOpenAuth,
  isAuthenticated,
}: LandingPageProps) {
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);

  const handleWaitlistSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateEmail(email);
    if (err) {
      setEmailError(err);
      return;
    }
    setEmailError(null);
    setSubmittedEmail(email.trim());
    setEmail('');
  };

  return (
    <div className="min-h-screen bg-[#09090D] text-[#F4F5F8] flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-[#1A1E2B] bg-[#09090D]/95 backdrop-blur">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <a href="#top" className="whitespace-nowrap shrink-0">
            <BrandMark />
          </a>

          <nav aria-label="Landing sections" className="hidden md:flex items-center gap-7 text-sm font-medium text-[#A2AAB9]">
            <button
              type="button"
              onClick={() => onEnterPlatform('explore')}
              className="hover:text-[#F4F5F8] transition-colors whitespace-nowrap shrink-0"
            >
              Explore Games
            </button>
            <button
              type="button"
              onClick={() => onEnterPlatform('communities')}
              className="hover:text-[#F4F5F8] transition-colors whitespace-nowrap shrink-0"
            >
              Communities
            </button>
            <a href="#architecture" className="hover:text-[#F4F5F8] transition-colors whitespace-nowrap shrink-0">
              Architecture
            </a>
            {!isAuthenticated ? (
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                className="hover:text-[#F4F5F8] transition-colors whitespace-nowrap shrink-0"
              >
                Login
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onEnterPlatform('home')}
                className="hover:text-[#F4F5F8] transition-colors whitespace-nowrap shrink-0"
              >
                Dashboard
              </button>
            )}
          </nav>

          <div className="shrink-0">
            {isAuthenticated ? (
              <button
                type="button"
                onClick={() => onEnterPlatform('home')}
                className="inline-flex items-center gap-2 rounded-lg bg-[#7C3AED] px-4 py-2 text-sm font-medium text-white hover:bg-[#6D28D9] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#22D3EE]"
              >
                Enter Platform
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onOpenAuth('signup')}
                className="inline-flex items-center gap-2 rounded-lg bg-[#7C3AED] px-4 py-2 text-sm font-medium text-white hover:bg-[#6D28D9] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#22D3EE]"
              >
                Sign Up
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-16 lg:pt-20 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="lg:col-span-6 flex flex-col justify-center"
            >
              <p className="text-sm font-medium text-[#22D3EE] mb-4">
                YourUniverse · PC, Mobile &amp; Console Ecosystem
              </p>
              <h1 className="font-display text-[clamp(2.25rem,4vw,3.75rem)] font-bold tracking-tight leading-[1.08] text-[#F4F5F8]">
                One Universe. Every Gamer. Endless Possibilities.
              </h1>
              <p className="mt-5 text-base sm:text-lg text-[#A2AAB9] leading-relaxed max-w-xl">
                A unified home for discovering games across platforms, organizing structured non-cash tournaments, building active communities, and finding reliable teammates.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onEnterPlatform('explore')}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#7C3AED] px-6 py-3 text-sm font-semibold text-white hover:bg-[#6D28D9] transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#22D3EE]"
                >
                  Explore Game Catalogue
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                {!isAuthenticated ? (
                  <button
                    type="button"
                    onClick={() => onOpenAuth('login')}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#272C3E] bg-[#11141D] px-5 py-3 text-sm font-medium text-[#E5E7EB] hover:bg-[#191D2A] transition-colors whitespace-nowrap"
                  >
                    Sign In with Google / Discord
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onEnterPlatform('home')}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#272C3E] bg-[#11141D] px-5 py-3 text-sm font-medium text-[#E5E7EB] hover:bg-[#191D2A] transition-colors whitespace-nowrap"
                  >
                    Open Dashboard
                  </button>
                )}
              </div>

              <div className="mt-8 pt-6 border-t border-[#1A1E2B] flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#8A93A6]">
                <span>Stage 1 Foundation Live</span>
                <span aria-hidden="true">·</span>
                <span>11 Connected Modules</span>
                <span aria-hidden="true">·</span>
                <span>Demo Preview Data Labelled Clearly</span>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.99 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3 }}
              className="lg:col-span-6 flex"
            >
              <div className="relative w-full rounded-xl overflow-hidden border border-[#232738] bg-[#101219] aspect-video lg:aspect-auto lg:min-h-[400px]">
                <ImageWithFallback
                  src={HERO_ARENA_IMAGE}
                  alt="YourUniverse gaming studio environment"
                  className="w-full h-full object-cover"
                  fallbackTitle="YourUniverse Command Arena"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#09090D]/80 via-[#09090D]/15 to-transparent"
                />
                <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-4 text-xs text-[#D1D5DB]">
                  <span>Cross-Platform Arena · PC · Console · Mobile</span>
                  <span className="font-mono tabular-nums text-[#22D3EE]">Stage 1</span>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Full-Width Proof Strip below Hero Split */}
        <section className="border-y border-[#1A1E2B] bg-[#0C0E14]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <p className="font-mono text-2xl font-semibold tabular-nums text-[#F4F5F8]">11</p>
              <p className="mt-1 text-xs text-[#9BA3B4]">Core workspace modules built</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold tabular-nums text-[#F4F5F8]">3</p>
              <p className="mt-1 text-xs text-[#9BA3B4]">Supported ecosystems (PC, Console, Mobile)</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold tabular-nums text-[#F4F5F8]">22</p>
              <p className="mt-1 text-xs text-[#9BA3B4]">Relational schema tables prepared</p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold tabular-nums text-[#22D3EE]">7</p>
              <p className="mt-1 text-xs text-[#9BA3B4]">Specialized AI Lab gaming assistants</p>
            </div>
          </div>
        </section>

        {/* Asymmetric Capabilities Bento */}
        <section id="ecosystem" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="max-w-2xl mb-10">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#F4F5F8]">
              Engineered for players, organizers, and communities
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#9BA3B4]">
              Every module inside YourUniverse connects cleanly so your profile, squad preferences, communities, and tournament history live in one place.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {CAPABILITIES.map((cap) => {
              const Icon = cap.icon;
              return (
                <div
                  key={cap.index}
                  className={`${cap.span} rounded-xl border border-[#1E2230] bg-[#101219] p-6 flex flex-col justify-between hover:border-[#32384F] transition-colors`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-4 mb-4">
                      <span className="font-mono text-sm font-medium text-[#22D3EE] tabular-nums">
                        {cap.index}
                      </span>
                      <Icon className="h-5 w-5 text-[#8B5CF6]" aria-hidden="true" />
                    </div>
                    <h3 className="font-display text-xl font-semibold text-[#F4F5F8]">
                      {cap.title}
                    </h3>
                    <p className="mt-2.5 text-sm text-[#9BA3B4] leading-relaxed">
                      {cap.description}
                    </p>
                  </div>
                  <div className="mt-6 pt-4 border-t border-[#1B1F2C]">
                    <button
                      type="button"
                      onClick={() => onEnterPlatform(cap.section)}
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-[#C4B5FD] hover:text-white transition-colors"
                    >
                      Explore module
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Security & Staged Architecture */}
        <section id="tournaments" className="border-t border-[#1A1E2B] bg-[#0B0D12]">
          <div id="architecture" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5">
              <div className="inline-flex items-center gap-2 text-sm font-medium text-[#22D3EE] mb-3">
                <Shield className="h-4 w-4" aria-hidden="true" />
                <span>Transparent Staged Architecture</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#F4F5F8]">
                Honest foundation today, scalable backend next
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[#9BA3B4] leading-relaxed">
                Stage 1 establishes the complete design system, modular frontend structure, and interactive local workspace with clearly labelled demo data. Subsequent stages wire Supabase Auth, PostgreSQL Row Level Security, external game catalogues, and server-side Gemini AI routes.
              </p>
            </div>

            <div className="lg:col-span-7 divide-y divide-[#1B1F2D] rounded-xl border border-[#1E2230] bg-[#101219]">
              {[
                {
                  stage: 'Stage 1 · Active',
                  title: 'Design System, Navigation & Core Views',
                  detail: 'Responsive shell, 11 main sections, resilient media, and validated interactions.',
                },
                {
                  stage: 'Stage 2 · Next',
                  title: 'Supabase Authentication & Gamer Profiles',
                  detail: 'Row Level Security, persistent profiles, privacy controls, and session management.',
                },
                {
                  stage: 'Stages 3–6',
                  title: 'Live Game Catalogue, Social, Brackets & Squads',
                  detail: 'Verified API integration, real-time messaging, non-cash brackets, and matching.',
                },
                {
                  stage: 'Stages 7–8',
                  title: 'Server-Side Gemini AI Lab & Admin Governance',
                  detail: 'Protected AI proxy routes, rate limiting, moderation queue, and Render deployment.',
                },
              ].map((row) => (
                <div key={row.stage} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-medium text-[#8B5CF6]">{row.stage}</p>
                    <h3 className="font-display text-base font-semibold text-[#F4F5F8] mt-0.5">
                      {row.title}
                    </h3>
                  </div>
                  <p className="text-xs sm:text-sm text-[#9BA3B4] max-w-sm sm:text-right">
                    {row.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Early Access / Stage 2 Notification Form */}
        <section id="updates" className="border-t border-[#1A1E2B]">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#F4F5F8]">
              Ready for the Stage 2 launch
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-[#9BA3B4]">
              Reserve your handle notification for when Supabase authentication and live cross-platform profiles open.
            </p>

            {submittedEmail ? (
              <div
                role="status"
                className="mt-6 inline-flex items-center gap-2.5 rounded-xl border border-[#164E63] bg-[#0B1D26] px-5 py-3.5 text-sm text-[#CFFAFE]"
              >
                <CheckCircle2 className="h-4 w-4 text-[#22D3EE]" aria-hidden="true" />
                <span>
                  Registered <strong className="font-semibold">{submittedEmail}</strong> in local Stage 1 preview state.
                </span>
              </div>
            ) : (
              <form
                onSubmit={handleWaitlistSubmit}
                noValidate
                className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-start justify-center gap-3 max-w-lg mx-auto"
              >
                <div className="flex-1 text-left">
                  <label htmlFor="waitlist-email" className="sr-only">
                    Email address
                  </label>
                  <input
                    id="waitlist-email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (emailError) setEmailError(null);
                    }}
                    placeholder="player@youruniverse.gg"
                    className="w-full rounded-lg border border-[#262B3D] bg-[#101219] px-4 py-2.5 text-sm text-[#F4F5F8] placeholder-[#6F788C] focus:border-[#7C3AED] focus:outline-none"
                  />
                  {emailError && (
                    <p role="alert" className="mt-1.5 text-xs text-[#F87171]">
                      {emailError}
                    </p>
                  )}
                </div>
                <button
                  type="submit"
                  className="rounded-lg bg-[#7C3AED] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#6D28D9] transition-colors whitespace-nowrap shrink-0"
                >
                  Notify Me
                </button>
              </form>
            )}
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-[#1A1E2B] bg-[#09090D]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#8A93A6]">
          <div className="flex items-center gap-3">
            <BrandMark />
            <span aria-hidden="true">·</span>
            <span>One Universe. Every Gamer. Endless Possibilities.</span>
          </div>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => onEnterPlatform('home')}
              className="hover:text-[#F4F5F8] transition-colors"
            >
              Dashboard
            </button>
            <button
              type="button"
              onClick={() => onEnterPlatform('explore')}
              className="hover:text-[#F4F5F8] transition-colors"
            >
              Explore Games
            </button>
            <button
              type="button"
              onClick={() => onEnterPlatform('tournaments')}
              className="hover:text-[#F4F5F8] transition-colors"
            >
              Tournaments
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
