import test from 'node:test';
import assert from 'node:assert/strict';
import { computeSquadCompatibility, filterGames } from './filtering';
import {
  validateCommunityPost,
  validateEmail,
  validatePassword,
  validateTournamentInput,
  validateUsername,
} from './validation';
import { parseOAuthCallbackParams } from '../integrations/supabaseClient';
import { validateSupabaseConfig } from '../integrations/supabaseValidation';
import {
  mapCloudGameToLibraryEntry,
  mapCloudUserToProfile,
  sanitizeCloudLibraryEntryInput,
  sanitizeCloudProfileInput,
} from './cloudMappers.ts';
import { GameItem, SquadCandidate } from '../types';

const sampleGames: GameItem[] = [
  {
    id: 'g1',
    slug: 'nebula-protocol',
    title: 'Nebula Protocol',
    genre: 'Tactical Shooter',
    platforms: ['PC', 'Console'],
    releaseYear: 2025,
    releaseStatus: 'Released',
    categoryTag: 'trending',
    ratingLabel: 'Demo 4.8',
    playerCountLabel: 'Demo 14.2k active',
    description: 'Zero-G tactical matches.',
    developer: 'Orbital Forge',
    accentTone: 'purple',
    screenshots: [],
    reviews: [],
    isDemo: true,
  },
  {
    id: 'g2',
    slug: 'pocket-vanguard',
    title: 'Pocket Vanguard',
    genre: 'Strategy',
    platforms: ['Mobile'],
    releaseYear: 2026,
    releaseStatus: 'Upcoming',
    categoryTag: 'upcoming',
    ratingLabel: 'Demo Preview',
    playerCountLabel: 'Pre-registration',
    description: 'Cross-platform mobile tactics.',
    developer: 'Northstar Studio',
    accentTone: 'cyan',
    screenshots: [],
    reviews: [],
    isDemo: true,
  },
];

test('filterGames filters by platform, search, and category accurately', () => {
  const pcOnly = filterGames(sampleGames, {
    search: '',
    platform: 'PC',
    genre: 'All',
    year: 'All',
    category: 'all',
  });
  assert.equal(pcOnly.length, 1);
  assert.equal(pcOnly[0].id, 'g1');

  const mobileUpcoming = filterGames(sampleGames, {
    search: 'vanguard',
    platform: 'Mobile',
    genre: 'All',
    year: '2026',
    category: 'upcoming',
  });
  assert.equal(mobileUpcoming.length, 1);
  assert.equal(mobileUpcoming[0].id, 'g2');
});

test('computeSquadCompatibility scores shared games, platforms, region, and language', () => {
  const user = {
    favoriteGames: ['Nebula Protocol', 'Apex Velocity'],
    platforms: ['PC' as const],
    language: 'English',
    region: 'Europe West',
    playSchedule: 'Evenings',
  };
  const candidate: SquadCandidate = {
    id: 'c1',
    username: 'KiraVex',
    displayName: 'Kira',
    platforms: ['PC', 'Console'],
    games: ['Nebula Protocol'],
    language: 'English',
    region: 'Europe West',
    playingTimes: 'Evenings',
    note: 'Ranked duo queue.',
    requestStatus: 'none',
    isDemo: true,
  };

  const result = computeSquadCompatibility(user, candidate);
  assert.equal(result.score, 70);
  assert.deepEqual(result.sharedGames, ['Nebula Protocol']);
  assert.deepEqual(result.sharedPlatforms, ['PC']);
});

test('validation helpers reject invalid input and accept valid input', () => {
  assert.equal(validateEmail('bad-email') !== null, true);
  assert.equal(validateEmail('player@youruniverse.gg'), null);

  assert.equal(validateUsername('ab') !== null, true);
  assert.equal(validateUsername('nova_strike'), null);

  assert.equal(validatePassword('short') !== null, true);
  assert.equal(validatePassword('lettersonly') !== null, true);
  assert.equal(validatePassword('Gamer2026'), null);

  assert.equal(
    validateTournamentInput({
      title: 'Hi',
      gameTitle: 'Nebula Protocol',
      maxParticipants: 16,
      registrationDeadline: '2026-12-20',
    }) !== null,
    true
  );

  assert.equal(
    validateTournamentInput({
      title: 'Winter Open Cup',
      gameTitle: 'Nebula Protocol',
      maxParticipants: 16,
      registrationDeadline: '2026-12-20',
    }),
    null
  );

  assert.equal(validateCommunityPost('Hey', 'Short') !== null, true);
  assert.equal(validateCommunityPost('Weekend Scrims', 'Looking for two flex players this Friday night.'), null);
});

test('parseOAuthCallbackParams detects OAuth cancellation and callback errors', () => {
  const clean = parseOAuthCallbackParams('', '');
  assert.equal(clean.hasError, false);

  const cancelled = parseOAuthCallbackParams(
    '?error=access_denied&error_description=User+cancelled+the+login',
    ''
  );
  assert.equal(cancelled.hasError, true);
  assert.equal(cancelled.errorCode, 'access_denied');
  assert.match(cancelled.errorMessage ?? '', /cancelled/i);

  const hashError = parseOAuthCallbackParams('', '#error=server_error&error_description=Provider+timeout');
  assert.equal(hashError.hasError, true);
  assert.equal(hashError.errorMessage, 'Provider timeout');
});

function fakeJwt(payload: Record<string, unknown>): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${header}.${body}.signature`;
}

test('validateSupabaseConfig validates missing, invalid, service_role, and valid configs accurately', () => {
  const missing = validateSupabaseConfig('', '');
  assert.equal(missing.valid, false);
  assert.equal(missing.status, 'missing');

  const placeholder = validateSupabaseConfig('https://your-project-ref.supabase.co', 'your-anon-key');
  assert.equal(placeholder.valid, false);
  assert.equal(placeholder.status, 'missing');

  const badUrl = validateSupabaseConfig('not-a-url', fakeJwt({ role: 'anon' }));
  assert.equal(badUrl.valid, false);
  assert.equal(badUrl.status, 'invalid');

  const insecureHttp = validateSupabaseConfig('http://demo.supabase.co', fakeJwt({ role: 'anon' }));
  assert.equal(insecureHttp.valid, false);
  assert.equal(insecureHttp.status, 'invalid');

  const serviceRole = validateSupabaseConfig(
    'https://demo123456.supabase.co',
    fakeJwt({ role: 'service_role' })
  );
  assert.equal(serviceRole.valid, false);
  assert.equal(serviceRole.status, 'invalid');
  assert.match(serviceRole.message ?? '', /service_role/i);

  const secretPrefix = validateSupabaseConfig(
    'https://demo123456.supabase.co',
    'sb_secret_abcdefghijklmnopqrstuv'
  );
  assert.equal(secretPrefix.valid, false);
  assert.equal(secretPrefix.status, 'invalid');

  const validJwt = validateSupabaseConfig(
    'https://demo123456.supabase.co/',
    fakeJwt({ role: 'anon', iss: 'supabase' })
  );
  assert.equal(validJwt.valid, true);
  assert.equal(validJwt.status, 'ready');
  assert.equal(validJwt.url, 'https://demo123456.supabase.co');

  const validPublishable = validateSupabaseConfig(
    'https://demo123456.supabase.co',
    'sb_publishable_1234567890abcdefghij'
  );
  assert.equal(validPublishable.valid, true);
  assert.equal(validPublishable.status, 'ready');
});

test('cloudMappers validate payloads and map Cloud SQL rows cleanly', () => {
  const badProfile = sanitizeCloudProfileInput({ username: 'a!', displayName: 'Test' });
  assert.equal(badProfile.ok, false);

  const okProfile = sanitizeCloudProfileInput({
    username: 'aria_cloud',
    displayName: 'Aria Cloud',
    bio: 'Cross-platform ranked player',
    platforms: ['PC', 'InvalidPlatform', 'Console'],
    region: 'Asia',
    language: 'English',
    playSchedule: 'Nights',
    privacyPublic: true,
  });
  assert.equal(okProfile.ok, true);
  if (okProfile.ok) {
    assert.deepEqual(okProfile.data.platforms, ['PC', 'Console']);
  }

  const badGame = sanitizeCloudLibraryEntryInput({
    externalGameId: 'steam-1245620',
    providerSource: 'public',
    gameTitle: 'Elden Ring',
    rating: 9,
  });
  assert.equal(badGame.ok, false);

  const okGame = sanitizeCloudLibraryEntryInput({
    externalGameId: 'steam-1245620',
    providerSource: 'public',
    gameTitle: 'Elden Ring',
    gameCover: 'https://shared.akamai.steamstatic.com/cover.jpg',
    gamePlatforms: ['PC'],
    isFavorite: true,
    listStatus: 'completed',
    rating: 5,
    reviewText: 'Masterpiece.',
  });
  assert.equal(okGame.ok, true);

  const mappedProfile = mapCloudUserToProfile({
    uid: 'fb_uid_123',
    email: 'aria@example.com',
    username: 'aria_cloud',
    displayName: 'Aria',
    avatarUrl: null,
    bio: 'RPG fan',
    platforms: ['PC'],
    favoriteGames: [],
    interests: [],
    region: 'Global',
    language: 'English',
    playSchedule: 'Flexible',
    privacyPublic: true,
    showActivity: true,
    role: 'member',
  });
  assert.equal(mappedProfile.id, 'fb_uid_123');
  assert.equal(mappedProfile.authProvider, 'google');

  const mappedGame = mapCloudGameToLibraryEntry({
    id: 42,
    externalGameId: 'steam-1245620',
    providerSource: 'public',
    gameTitle: 'Elden Ring',
    gameCover: null,
    gamePlatforms: ['PC'],
    isFavorite: true,
    listStatus: 'favorite',
    rating: 5,
    reviewText: 'Great',
    updatedAt: new Date('2026-12-09T00:00:00Z'),
  });
  assert.equal(mappedGame.id, '42');
  assert.equal(mappedGame.listStatus, 'favorite');
});

