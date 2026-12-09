import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildRawgQueryString,
  GameProviderRegistry,
  parsePublicGameId,
  sanitizeCatalogueParams,
  stripHtmlToText,
} from './gameProviders.ts';
import { isValidAiToolId } from './geminiService.ts';
import { SlidingWindowRateLimiter, TtlCache } from './rateLimit.ts';

test('sanitizeCatalogueParams clamps bounds and rejects invalid values', () => {
  const params = sanitizeCatalogueParams({
    search: '  elden ring  ',
    exact: 'true',
    platform: 'nintendo',
    genre: 'role-playing-games-rpg',
    year: '2022',
    minRating: '99',
    mode: 'multiplayer',
    collection: 'recent',
    sort: 'rating',
    page: '-4',
    pageSize: '999',
  });

  assert.equal(params.search, 'elden ring');
  assert.equal(params.exact, true);
  assert.equal(params.platform, 'nintendo');
  assert.equal(params.genre, 'role-playing-games-rpg');
  assert.equal(params.year, '2022');
  assert.equal(params.minRating, 5);
  assert.equal(params.mode, 'multiplayer');
  assert.equal(params.collection, 'recent');
  assert.equal(params.sort, 'rating');
  assert.equal(params.page, 1);
  assert.equal(params.pageSize, 40);
});

test('buildRawgQueryString maps platforms, retro ranges, and ordering cleanly', () => {
  const params = sanitizeCatalogueParams({
    search: 'zelda',
    platform: 'retro',
    mode: 'singleplayer',
    sort: 'release_date',
    page: '2',
    pageSize: '12',
  });

  const qs = buildRawgQueryString(params, 'test-key');
  assert.equal(qs.get('search'), 'zelda');
  assert.equal(qs.get('dates'), '1978-01-01,2005-12-31');
  assert.equal(qs.get('tags'), 'singleplayer');
  assert.equal(qs.get('ordering'), '-released');
  assert.equal(qs.get('page'), '2');
});

test('SlidingWindowRateLimiter enforces per-window request cap', () => {
  const limiter = new SlidingWindowRateLimiter(2, 10_000);
  const t0 = 1000;
  assert.equal(limiter.check('1.2.3.4', t0).allowed, true);
  assert.equal(limiter.check('1.2.3.4', t0 + 100).allowed, true);
  const blocked = limiter.check('1.2.3.4', t0 + 200);
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.retryAfterSeconds >= 9, true);
  assert.equal(limiter.check('1.2.3.4', t0 + 11_000).allowed, true);
});

test('TtlCache expires entries after ttlMs', () => {
  const cache = new TtlCache<string>(1000, 10);
  cache.set('k1', 'val', 100);
  assert.equal(cache.get('k1', 500), 'val');
  assert.equal(cache.get('k1', 1200), null);
});

test('GameProviderRegistry falls back automatically to zero-key public provider', () => {
  const origRawg = process.env.RAWG_API_KEY;
  const origIgdb = process.env.IGDB_CLIENT_ID;
  delete process.env.RAWG_API_KEY;
  delete process.env.IGDB_CLIENT_ID;

  const registry = new GameProviderRegistry();
  const status = registry.getStatus();
  assert.equal(status.rawgConfigured, false);
  assert.equal(status.igdbConfigured, false);
  assert.equal(status.publicFallbackActive, true);
  assert.equal(status.activeProvider, 'public');

  if (origRawg !== undefined) process.env.RAWG_API_KEY = origRawg;
  if (origIgdb !== undefined) process.env.IGDB_CLIENT_ID = origIgdb;
});

test('stripHtmlToText removes markup and decodes entities safely', () => {
  const raw = '<p>Rise, <strong>Tarnished</strong> &amp; explore!<br/>Line 2 &quot;quoted&quot;</p>';
  assert.equal(stripHtmlToText(raw), 'Rise, Tarnished & explore!\nLine 2 "quoted"');
});

test('parsePublicGameId validates steam and ftg identifiers', () => {
  assert.deepEqual(parsePublicGameId('steam-1245620'), { source: 'steam', id: '1245620' });
  assert.deepEqual(parsePublicGameId('ftg-540'), { source: 'ftg', id: '540' });
  assert.equal(parsePublicGameId('invalid-abc'), null);
  assert.equal(parsePublicGameId('steam-../etc'), null);
});

test('isValidAiToolId accepts known tools and rejects arbitrary strings', () => {
  assert.equal(isValidAiToolId('game-finder'), true);
  assert.equal(isValidAiToolId('pc-build'), true);
  assert.equal(isValidAiToolId('unknown-tool'), false);
});

