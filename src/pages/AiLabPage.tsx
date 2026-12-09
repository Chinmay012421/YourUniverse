import { useEffect, useState } from 'react';
import { Cpu, Info, Loader2, Send } from 'lucide-react';
import { SectionHeader } from '../components/StatePrimitives';
import { AiToolId } from '../types';

interface AiToolConfig {
  id: AiToolId;
  name: string;
  description: string;
  suggestedPrompts: string[];
  samplePreview: string;
}

const AI_TOOLS: AiToolConfig[] = [
  {
    id: 'game-finder',
    name: 'Game Finder AI',
    description: 'Recommends games tailored to your platforms, genres, and session length.',
    suggestedPrompts: [
      'Suggest 3 tactical co-op titles under 45-minute sessions for PC and Console.',
      'Recommend cross-play racing or strategy games for weekend squads.',
    ],
    samplePreview:
      'Preview Fallback (Gemini unavailable): Based on your PC + Console profile, consider Deep Rock Galactic for 30-minute co-op runs or Rocket League for short cross-play matches.',
  },
  {
    id: 'gaming-assistant',
    name: 'Gaming Assistant',
    description: 'Answers mechanics, terminology, and cross-platform setup questions clearly.',
    suggestedPrompts: [
      'Explain frame-time pacing vs average FPS for competitive shooters.',
      'How should a 4-person squad configure voice comms latency?',
    ],
    samplePreview:
      'Preview Fallback: Consistent frame-time delivery (99th percentile lows) reduces input jitter more noticeably than peak average FPS.',
  },
  {
    id: 'strategy-coach',
    name: 'Strategy Coach',
    description: 'Provides general positioning, economy, and team coordination fundamentals.',
    suggestedPrompts: [
      'Outline a disciplined retake plan for 5v5 tactical maps.',
      'How do we review match replays without blaming individual aim?',
    ],
    samplePreview:
      'Preview Fallback: Anchor your VOD review around decision timestamps—utility timing, trade spacing, and rotation triggers—before analyzing mechanical duels.',
  },
  {
    id: 'pc-build',
    name: 'PC Build Advisor',
    description: 'Helps balance CPU, GPU, PSU wattage, and motherboard/case compatibility.',
    suggestedPrompts: [
      'Check PSU headroom for a mid-range 1440p quiet gaming build.',
      'Compare airflow vs compact mATX trade-offs for a desk setup.',
    ],
    samplePreview:
      'Preview Fallback: Pair a 65W–105W TDP processor with an 80+ Gold PSU sized 25–30% above combined peak component draw for quieter fan curves.',
  },
  {
    id: 'squad-matcher',
    name: 'Squad Matcher',
    description: 'Explains teammate compatibility factors across schedule, region, and comms.',
    suggestedPrompts: [
      'What criteria matter most when forming a weekend tournament five-stack?',
      'Help draft a clear squad finder bio for evening Europe West play.',
    ],
    samplePreview:
      'Preview Fallback: Prioritize overlapping active windows (UTC), shared voice language, and complementary role flexibility over raw rank alone.',
  },
  {
    id: 'tournament-assistant',
    name: 'Tournament Assistant',
    description: 'Clarifies bracket formats, tiebreakers, check-in windows, and fair play rules.',
    suggestedPrompts: [
      'Explain single-elimination vs Swiss format for 16 teams.',
      'Draft a clear non-cash community tournament rule checklist.',
    ],
    samplePreview:
      'Preview Fallback: For 16 teams over one weekend, 4-round Swiss or single elimination with best-of-3 semifinals keeps scheduling predictable.',
  },
  {
    id: 'community-discovery',
    name: 'Community Discovery AI',
    description: 'Finds relevant hubs based on your games, moderation standards, and interests.',
    suggestedPrompts: [
      'Which communities focus on patient co-op raid progression?',
      'Recommend hardware and tactical discussion hubs.',
    ],
    samplePreview:
      'Preview Fallback: Citadel Raiders Collective and Orbital Tacticians align closely with tactical co-op and hardware enthusiasts.',
  },
];

interface ChatTurn {
  id: string;
  toolId: AiToolId;
  prompt: string;
  reply: string;
  isLiveGemini: boolean;
  model?: string;
}

export function AiLabPage() {
  const [activeToolId, setActiveToolId] = useState<AiToolId>('game-finder');
  const [promptInput, setPromptInput] = useState('');
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastPrompt, setLastPrompt] = useState<string>('');
  const [sending, setSending] = useState(false);
  const [geminiReady, setGeminiReady] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/ai/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active) return;
        setGeminiReady(Boolean(data?.configured));
      })
      .catch(() => {
        if (active) setGeminiReady(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const activeTool = AI_TOOLS.find((t) => t.id === activeToolId) ?? AI_TOOLS[0];
  const toolTurns = turns.filter((t) => t.toolId === activeToolId);

  const handleSend = async (text: string) => {
    const trimmed = text.trim();
    if (trimmed.length < 3) {
      setErrorMsg('Enter at least 3 characters to ask the assistant.');
      return;
    }
    if (sending) return;

    setLastPrompt(trimmed);
    setErrorMsg(null);
    setSending(true);
    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ toolId: activeToolId, prompt: trimmed }),
      });
      const payload = (await res.json().catch(() => ({}))) as {
        reply?: string;
        model?: string;
        error?: string;
      };

      if (!res.ok || !payload.reply) {
        setErrorMsg(payload.error || 'Unable to generate AI response.');
        setSending(false);
        return;
      }

      setGeminiReady(true);
      setTurns((prev) => [
        ...prev,
        {
          id: `${Date.now()}`,
          toolId: activeToolId,
          prompt: trimmed,
          reply: payload.reply!,
          isLiveGemini: true,
          model: payload.model,
        },
      ]);
      setPromptInput('');
      setLastPrompt('');
    } catch {
      setErrorMsg('Network error while contacting the AI assistant.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        title="YourUniverse AI Lab"
        subtitle="Seven specialized gaming assistants powered by server-side Gemini AI."
      />

      {geminiReady === false && (
        <div className="rounded-xl border border-[#282E44] bg-[#10131D] p-4 flex items-start gap-3">
          <Info className="h-5 w-5 text-[#22D3EE] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="text-xs sm:text-sm text-[#D1D5DB]">
            <p className="font-semibold text-[#F4F5F8]">
              Server AI Key Unavailable
            </p>
            <p className="mt-0.5 text-[#9BA3B4]">
              AI keys are managed strictly on the server via platform secrets and never exposed in browser code.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6">
        {/* Tool Selector */}
        <div className="lg:col-span-4 flex lg:flex-col gap-2 overflow-x-auto pb-1 lg:pb-0">
          {AI_TOOLS.map((tool) => {
            const active = tool.id === activeToolId;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => {
                  setActiveToolId(tool.id);
                  setErrorMsg(null);
                }}
                className={`shrink-0 lg:shrink w-auto lg:w-full text-left rounded-xl border px-3.5 py-2.5 lg:p-3.5 transition-colors ${
                  active
                    ? 'border-[#7C3AED] bg-[#141624]'
                    : 'border-[#1E2230] bg-[#101219] hover:border-[#2E344A]'
                }`}
              >
                <div className="flex items-center gap-2 whitespace-nowrap">
                  <Cpu
                    className={`h-4 w-4 shrink-0 ${active ? 'text-[#22D3EE]' : 'text-[#8B5CF6]'}`}
                    aria-hidden="true"
                  />
                  <span className="font-display text-sm font-semibold text-[#F4F5F8]">
                    {tool.name}
                  </span>
                </div>
                <p className="hidden lg:block mt-1 text-xs text-[#9BA3B4] leading-relaxed">
                  {tool.description}
                </p>
              </button>
            );
          })}
        </div>

        {/* Workspace Chat Area */}
        <div className="lg:col-span-8 rounded-xl border border-[#1E2230] bg-[#101219] flex flex-col min-h-[480px]">
          <div className="p-4 border-b border-[#1C202E] flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-semibold text-[#F4F5F8]">
                {activeTool.name}
              </h2>
              <p className="text-xs text-[#9BA3B4]">{activeTool.description}</p>
            </div>
            <span className="text-xs font-medium text-[#22D3EE] shrink-0">
              {geminiReady === false ? 'Unavailable' : 'Live Gemini AI'}
            </span>
          </div>

          <div className="flex-1 p-4 space-y-4 overflow-y-auto">
            <div>
              <p className="text-xs font-medium text-[#8A93A6] mb-2">Suggested prompts</p>
              <div className="flex flex-wrap gap-2">
                {activeTool.suggestedPrompts.map((p) => (
                  <button
                    key={p}
                    type="button"
                    disabled={sending}
                    onClick={() => handleSend(p)}
                    className="text-left rounded-lg border border-[#262B3D] bg-[#0B0D12] px-3 py-2 text-xs text-[#D1D5DB] hover:border-[#7C3AED] hover:text-white transition-colors disabled:opacity-50"
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            {toolTurns.length === 0 ? (
              <div className="rounded-lg border border-[#1C202E] bg-[#0B0D12] p-4 text-xs text-[#9BA3B4]">
                Select a suggested prompt above or type your own question below to chat with{' '}
                <strong className="text-[#F4F5F8]">{activeTool.name}</strong>.
              </div>
            ) : (
              <div className="space-y-4">
                {toolTurns.map((turn) => (
                  <div key={turn.id} className="space-y-2.5">
                    <div className="rounded-lg bg-[#181B29] border border-[#282D42] p-3 text-sm text-[#F4F5F8] ml-8">
                      {turn.prompt}
                    </div>
                    <div className="rounded-lg bg-[#0B0D12] border border-[#1E2436] p-3.5 text-sm text-[#D1D5DB] mr-8">
                      <p className="text-xs font-medium text-[#22D3EE] mb-1">
                        {turn.isLiveGemini
                          ? `Gemini AI Response · Distinguished from verified game stats`
                          : 'AI Preview Note'}
                      </p>
                      <p className="whitespace-pre-line leading-relaxed">{turn.reply}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {sending && (
              <div className="rounded-lg bg-[#0B0D12] border border-[#1E2436] p-3.5 text-xs text-[#9BA3B4] mr-8 inline-flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-[#22D3EE]" aria-hidden="true" />
                Generating response with Gemini...
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend(promptInput);
            }}
            className="p-4 border-t border-[#1C202E] space-y-2"
          >
            {errorMsg && (
              <div role="alert" className="flex items-center justify-between gap-3 text-xs text-[#F87171]">
                <span>{errorMsg}</span>
                {lastPrompt.length >= 3 && (
                  <button
                    type="button"
                    disabled={sending}
                    onClick={() => handleSend(lastPrompt)}
                    className="rounded border border-[#2A3045] bg-[#151824] px-2.5 py-1 text-xs font-medium text-[#22D3EE] hover:text-white"
                  >
                    Retry
                  </button>
                )}
              </div>
            )}
            <div className="flex gap-2">
              <label htmlFor="ai-prompt-input" className="sr-only">
                Ask {activeTool.name}
              </label>
              <input
                id="ai-prompt-input"
                type="text"
                value={promptInput}
                disabled={sending}
                onChange={(e) => {
                  setPromptInput(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder={`Ask ${activeTool.name}...`}
                className="flex-1 rounded-lg border border-[#262B3D] bg-[#0B0D12] px-3.5 py-2 text-sm text-[#F4F5F8] placeholder-[#6F788C] focus:border-[#7C3AED] focus:outline-none disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={sending}
                className="inline-flex items-center gap-2 rounded-lg bg-[#7C3AED] px-4 py-2 text-sm font-medium text-white hover:bg-[#6D28D9] transition-colors whitespace-nowrap disabled:opacity-60"
              >
                {sending ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Send className="h-4 w-4" aria-hidden="true" />
                )}
                {sending ? 'Thinking...' : 'Send'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
