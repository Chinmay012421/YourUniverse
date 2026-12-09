import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  GameProviderRegistry,
  ProviderUpstreamError,
  sanitizeCatalogueParams,
} from './server/gameProviders.ts';
import { SlidingWindowRateLimiter } from './server/rateLimit.ts';
import {
  GeminiServiceError,
  generateGamingAssistantReply,
  isGeminiConfigured,
  isValidAiToolId,
} from './server/geminiService.ts';
import { validateSupabaseConfig } from './src/integrations/supabaseValidation.ts';
import { AuthRequest, requireAuth } from './src/middleware/auth.ts';
import {
  getCloudGameReviews,
  getCloudUserLibrary,
  getOrCreateCloudUser,
  updateCloudUserProfile,
  upsertCloudUserGame,
} from './src/db/users.ts';
import {
  mapCloudGameToLibraryEntry,
  mapCloudUserToProfile,
  sanitizeCloudLibraryEntryInput,
  sanitizeCloudProfileInput,
} from './src/utils/cloudMappers.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT ?? 3000);
const registry = new GameProviderRegistry();
const limiter = new SlidingWindowRateLimiter(60, 60_000);
const aiLimiter = new SlidingWindowRateLimiter(20, 60_000);

app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));

function rateLimitMiddleware(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
) {
  const clientKey = req.ip || 'unknown';
  const decision = limiter.check(clientKey);
  res.setHeader('X-RateLimit-Remaining', String(decision.remaining));
  if (!decision.allowed) {
    res.setHeader('Retry-After', String(decision.retryAfterSeconds));
    res.status(429).json({
      error: 'Too many requests. Please wait a moment before searching again.',
      retryAfterSeconds: decision.retryAfterSeconds,
    });
    return;
  }
  next();
}

function aiRateLimitMiddleware(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
) {
  const clientKey = req.ip || 'unknown';
  const decision = aiLimiter.check(clientKey);
  res.setHeader('X-RateLimit-Remaining', String(decision.remaining));
  if (!decision.allowed) {
    res.setHeader('Retry-After', String(decision.retryAfterSeconds));
    res.status(429).json({
      error: 'Too many AI requests. Please wait a few seconds before asking again.',
      retryAfterSeconds: decision.retryAfterSeconds,
    });
    return;
  }
  next();
}

app.get('/api/health', (_req, res) => {
  const supabaseState = validateSupabaseConfig(
    process.env.VITE_SUPABASE_URL,
    process.env.VITE_SUPABASE_ANON_KEY
  );
  const cloudDbConfigured = Boolean(process.env.SQL_HOST && process.env.SQL_DB_NAME);
  res.json({
    ok: true,
    catalogue: registry.getStatus(),
    geminiConfigured: isGeminiConfigured(),
    cloudDbConfigured,
    supabaseConfigured: supabaseState.valid,
    supabaseStatus: supabaseState.status,
  });
});

app.get('/api/cloud/me', requireAuth, async (req: AuthRequest, res) => {
  const uid = req.user?.uid;
  if (!uid) {
    res.status(401).json({ error: 'Unauthorized: Missing user identifier.' });
    return;
  }

  try {
    const email = req.user?.email ?? `${uid}@users.local`;
    const userRow = await getOrCreateCloudUser({
      uid,
      email,
      displayName: typeof req.user?.name === 'string' ? req.user.name : undefined,
      avatarUrl: typeof req.user?.picture === 'string' ? req.user.picture : undefined,
    });
    const libraryRows = await getCloudUserLibrary(uid);
    res.json({
      ok: true,
      profile: mapCloudUserToProfile(userRow),
      library: libraryRows.map(mapCloudGameToLibraryEntry),
    });
  } catch {
    res.status(500).json({ error: 'Unable to load your YourUniverse account.' });
  }
});

app.put('/api/cloud/profile', requireAuth, async (req: AuthRequest, res) => {
  const uid = req.user?.uid;
  if (!uid) {
    res.status(401).json({ error: 'Unauthorized: Missing user identifier.' });
    return;
  }

  const parsed = sanitizeCloudProfileInput(req.body);
  if (parsed.ok === false) {
    res.status(400).json({ error: parsed.error });
    return;
  }

  try {
    const email = req.user?.email ?? `${uid}@users.local`;
    await getOrCreateCloudUser({
      uid,
      email,
      displayName: parsed.data.displayName,
      avatarUrl: typeof req.user?.picture === 'string' ? req.user.picture : undefined,
    });
    const updated = await updateCloudUserProfile(uid, parsed.data);
    if (!updated) {
      res.status(404).json({ error: 'Account record not found.' });
      return;
    }
    res.json({
      ok: true,
      profile: mapCloudUserToProfile(updated),
    });
  } catch {
    res.status(500).json({ error: 'Unable to save profile updates.' });
  }
});

app.post('/api/cloud/library', requireAuth, async (req: AuthRequest, res) => {
  const uid = req.user?.uid;
  if (!uid) {
    res.status(401).json({ error: 'Unauthorized: Missing user identifier.' });
    return;
  }

  const parsed = sanitizeCloudLibraryEntryInput(req.body);
  if (parsed.ok === false) {
    res.status(400).json({ error: parsed.error });
    return;
  }

  try {
    const email = req.user?.email ?? `${uid}@users.local`;
    const rows = await upsertCloudUserGame(uid, email, parsed.data);
    res.json({
      ok: true,
      library: rows.map(mapCloudGameToLibraryEntry),
    });
  } catch {
    res.status(500).json({ error: 'Unable to update your game library.' });
  }
});

app.get('/api/cloud/reviews', rateLimitMiddleware, async (req, res) => {
  const externalGameId =
    typeof req.query.externalGameId === 'string' ? req.query.externalGameId.trim() : '';
  const providerSource =
    typeof req.query.providerSource === 'string' ? req.query.providerSource.trim() : '';

  if (
    !externalGameId ||
    externalGameId.length > 100 ||
    !['rawg', 'igdb', 'public', 'demo'].includes(providerSource)
  ) {
    res.status(400).json({ error: 'Valid externalGameId and providerSource are required.' });
    return;
  }

  try {
    const rows = await getCloudGameReviews(externalGameId, providerSource);
    res.json({
      reviews: rows.map((row) => ({
        id: String(row.id),
        authorUsername: row.authorUsername,
        rating: typeof row.rating === 'number' ? row.rating : 5,
        reviewText: String(row.reviewText ?? ''),
        createdAt:
          row.updatedAt instanceof Date
            ? row.updatedAt.toLocaleDateString()
            : new Date(row.updatedAt).toLocaleDateString(),
      })),
    });
  } catch {
    res.status(500).json({ error: 'Unable to load community reviews.' });
  }
});

app.get('/api/ai/status', (_req, res) => {
  res.json({
    configured: isGeminiConfigured(),
    model: 'gemini-4-hydrogen',
  });
});

app.post('/api/ai/chat', aiRateLimitMiddleware, async (req, res) => {
  const { toolId, prompt } = (req.body ?? {}) as { toolId?: unknown; prompt?: unknown };
  if (!isValidAiToolId(toolId)) {
    res.status(400).json({ error: 'Invalid AI assistant tool selected.' });
    return;
  }
  if (typeof prompt !== 'string' || prompt.trim().length < 3) {
    res.status(400).json({ error: 'Enter at least 3 characters for your prompt.' });
    return;
  }

  try {
    const result = await generateGamingAssistantReply(toolId, prompt);
    res.json({
      ok: true,
      toolId,
      reply: result.reply,
      model: result.model,
    });
  } catch (err) {
    if (err instanceof GeminiServiceError) {
      res.status(err.status).json({ error: err.message });
      return;
    }
    res.status(502).json({ error: 'Unable to complete AI request.' });
  }
});

app.get('/api/auth/config', (_req, res) => {
  const supabaseState = validateSupabaseConfig(
    process.env.VITE_SUPABASE_URL,
    process.env.VITE_SUPABASE_ANON_KEY
  );
  res.setHeader('Cache-Control', 'no-store');
  res.json({
    configured: supabaseState.valid,
    status: supabaseState.status,
    url: supabaseState.valid ? supabaseState.url : '',
    anonKey: supabaseState.valid ? supabaseState.anonKey : '',
    message: supabaseState.message,
  });
});

app.get('/api/games/status', (_req, res) => {
  res.json(registry.getStatus());
});

app.get('/api/games/autocomplete', rateLimitMiddleware, async (req, res) => {
  const provider = registry.getActiveProvider();
  try {
    const query = typeof req.query.q === 'string' ? req.query.q : '';
    const items = await provider.autocomplete(query);
    res.json({ configured: true, items });
  } catch (err) {
    if (err instanceof ProviderUpstreamError) {
      res.status(err.status).json({ error: err.message });
      return;
    }
    res.status(502).json({ error: 'Autocomplete lookup failed.' });
  }
});

app.get('/api/games', rateLimitMiddleware, async (req, res) => {
  const params = sanitizeCatalogueParams(req.query as Record<string, unknown>);
  const provider = registry.getActiveProvider();

  try {
    const result = await provider.searchGames(params);
    res.json(result);
  } catch (err) {
    if (err instanceof ProviderUpstreamError) {
      res.status(err.status).json({ error: err.message });
      return;
    }
    res.status(502).json({ error: 'Unable to reach external game catalogue provider.' });
  }
});

app.get('/api/games/:id/related', rateLimitMiddleware, async (req, res) => {
  const provider = registry.getActiveProvider();
  try {
    const games = await provider.getRelatedGames(req.params.id);
    res.json({ configured: true, games });
  } catch {
    res.json({ configured: true, games: [] });
  }
});

app.get('/api/games/:id', rateLimitMiddleware, async (req, res) => {
  const provider = registry.getActiveProvider();

  try {
    const detail = await provider.getGameDetails(req.params.id);
    if (!detail) {
      res.status(404).json({ error: 'Game not found in connected catalogue.' });
      return;
    }
    res.json({ configured: true, game: detail });
  } catch (err) {
    if (err instanceof ProviderUpstreamError) {
      res.status(err.status).json({ error: err.message });
      return;
    }
    res.status(502).json({ error: 'Failed to load game details.' });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`YourUniverse server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
