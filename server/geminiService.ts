import { GoogleGenAI } from '@google/genai';

export type ServerAiToolId =
  | 'game-finder'
  | 'gaming-assistant'
  | 'strategy-coach'
  | 'pc-build'
  | 'squad-matcher'
  | 'tournament-assistant'
  | 'community-discovery';

const ALLOWED_TOOL_IDS = new Set<ServerAiToolId>([
  'game-finder',
  'gaming-assistant',
  'strategy-coach',
  'pc-build',
  'squad-matcher',
  'tournament-assistant',
  'community-discovery',
]);

const TOOL_SYSTEM_INSTRUCTIONS: Record<ServerAiToolId, string> = {
  'game-finder':
    'You are YourUniverse Game Finder AI. Recommend real PC, Console, Mobile, or Indie games tailored to the user request with brief, practical reasoning about session length, co-op/solo play, and platform fit. Keep responses clear, concise (under 180 words), plain text/clean bullets, and never invent fake Metacritic scores or user review counts.',
  'gaming-assistant':
    'You are YourUniverse Gaming Assistant. Answer questions about game mechanics, frame pacing, netcode, cross-platform settings, and gaming terminology accurately and clearly. Keep answers practical and under 180 words.',
  'strategy-coach':
    'You are YourUniverse Strategy Coach. Provide structured tactical positioning, economy management, utility timing, and VOD review fundamentals without generic fluff. Keep responses actionable and under 180 words.',
  'pc-build':
    'You are YourUniverse PC Build Advisor. Help balance CPU, GPU, PSU wattage headroom, thermals, RAM, and chassis compatibility. Note clearly that users should verify exact motherboard QVL and case GPU clearance before purchasing. Keep answers under 180 words.',
  'squad-matcher':
    'You are YourUniverse Squad Matcher. Help players craft clear teammate bios and evaluate schedule overlap, voice comms expectations, role flexibility, and regional latency compatibility. Keep responses concise and under 180 words.',
  'tournament-assistant':
    'You are YourUniverse Tournament Assistant. Advise organizers and competitors on Swiss vs single/double-elimination brackets, check-in schedules, tiebreakers, and non-cash fair-play rulesets. Keep answers clear and under 180 words.',
  'community-discovery':
    'You are YourUniverse Community Discovery AI. Help players identify the kinds of gaming clubs, moderation styles, LFG channels, and discussion hubs that best fit their play habits. Never claim live database counts unless supplied by the user. Keep answers under 180 words.',
};

export function isValidAiToolId(value: unknown): value is ServerAiToolId {
  return typeof value === 'string' && ALLOWED_TOOL_IDS.has(value as ServerAiToolId);
}

export function getGeminiApiKey(): string {
  const key = (process.env.GEMINI_API_KEY ?? '').trim();
  if (!key || key === 'MY_GEMINI_API_KEY') return '';
  return key;
}

export function isGeminiConfigured(): boolean {
  return getGeminiApiKey().length > 0;
}

let cachedClient: { key: string; ai: GoogleGenAI } | null = null;

function getAiClient(): GoogleGenAI {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new GeminiServiceError('Gemini AI is not configured on the server.', 503);
  }
  if (!cachedClient || cachedClient.key !== apiKey) {
    cachedClient = {
      key: apiKey,
      ai: new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      }),
    };
  }
  return cachedClient.ai;
}

export class GeminiServiceError extends Error {
  readonly status: number;
  constructor(message: string, status = 502) {
    super(message);
    this.status = status;
  }
}

export async function generateGamingAssistantReply(
  toolId: ServerAiToolId,
  prompt: string
): Promise<{ reply: string; model: string }> {
  const cleanPrompt = prompt.trim().slice(0, 1500);
  if (cleanPrompt.length < 3) {
    throw new GeminiServiceError('Prompt must be at least 3 characters.', 400);
  }

  const ai = getAiClient();
  const model = 'gemini-4-hydrogen';
  const maxAttempts = 3;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: cleanPrompt,
        config: {
          systemInstruction: TOOL_SYSTEM_INSTRUCTIONS[toolId],
        },
      });

      const text = (response.text ?? '').trim();
      if (!text) {
        throw new GeminiServiceError('Gemini returned an empty response. Please try rephrasing.', 502);
      }
      return { reply: text, model };
    } catch (err) {
      if (err instanceof GeminiServiceError) throw err;
      const message = err instanceof Error ? err.message : String(err);
      const isTransient =
        message.includes('503') ||
        message.includes('UNAVAILABLE') ||
        message.includes('ECONNRESET');

      if (isTransient && attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 600 * attempt));
        continue;
      }
      if (isTransient) {
        throw new GeminiServiceError(
          'Gemini is experiencing temporary high demand. Please click Retry in a moment.',
          503
        );
      }
      if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
        throw new GeminiServiceError(
          'AI request quota temporarily reached. Please wait a moment and retry.',
          429
        );
      }
      if (
        message.includes('API_KEY_INVALID') ||
        message.includes('403') ||
        message.includes('PERMISSION_DENIED')
      ) {
        throw new GeminiServiceError(
          'Server Gemini credentials were rejected. Check Settings > Secrets.',
          503
        );
      }
      throw new GeminiServiceError('Unable to reach Gemini AI service right now.', 502);
    }
  }

  throw new GeminiServiceError('Unable to reach Gemini AI service right now.', 502);
}
