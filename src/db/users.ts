import { and, desc, eq, isNotNull } from 'drizzle-orm';
import { db } from './index.ts';
import { userGames, users } from './schema.ts';

function deriveUsername(uid: string, email: string, displayName?: string): string {
  const baseSource = displayName || email.split('@')[0] || 'player';
  const cleaned = baseSource
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '_')
    .slice(0, 18);
  const safeBase = cleaned.length >= 3 ? cleaned : 'player';
  const suffix = uid.replace(/[^a-zA-Z0-9]/g, '').slice(0, 5).toLowerCase() || 'usr';
  return `${safeBase}_${suffix}`;
}

export async function getOrCreateCloudUser(input: {
  uid: string;
  email: string;
  displayName?: string;
  avatarUrl?: string;
}) {
  try {
    const safeDisplay = input.displayName?.trim() || input.email.split('@')[0] || 'YourUniverse Player';
    const defaultUsername = deriveUsername(input.uid, input.email, safeDisplay);

    const existing = await db
      .select()
      .from(users)
      .where(eq(users.uid, input.uid))
      .limit(1);

    if (existing.length > 0) {
      const updated = await db
        .update(users)
        .set({
          email: input.email,
          avatarUrl: input.avatarUrl ?? existing[0].avatarUrl,
          updatedAt: new Date(),
        })
        .where(eq(users.uid, input.uid))
        .returning();
      return updated[0];
    }

    const inserted = await db
      .insert(users)
      .values({
        uid: input.uid,
        email: input.email,
        username: defaultUsername,
        displayName: safeDisplay,
        avatarUrl: input.avatarUrl ?? null,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: input.email,
          updatedAt: new Date(),
        },
      })
      .returning();

    return inserted[0];
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Failed to load user account.', { cause: error });
  }
}

export async function updateCloudUserProfile(
  uid: string,
  updates: {
    username: string;
    displayName: string;
    bio: string;
    platforms: string[];
    region: string;
    language: string;
    playSchedule: string;
    privacyPublic: boolean;
    showActivity?: boolean;
  }
) {
  try {
    const updated = await db
      .update(users)
      .set({
        username: updates.username.trim().slice(0, 32),
        displayName: updates.displayName.trim().slice(0, 48),
        bio: updates.bio.trim().slice(0, 400),
        platforms: updates.platforms.slice(0, 5),
        region: updates.region.trim().slice(0, 40),
        language: updates.language.trim().slice(0, 40),
        playSchedule: updates.playSchedule.trim().slice(0, 60),
        privacyPublic: Boolean(updates.privacyPublic),
        showActivity: updates.showActivity ?? true,
        updatedAt: new Date(),
      })
      .where(eq(users.uid, uid))
      .returning();

    return updated[0] ?? null;
  } catch (error) {
    console.error('Database profile update failed:', error);
    throw new Error('Failed to update user profile.', { cause: error });
  }
}

export async function getCloudUserLibrary(uid: string) {
  try {
    return await db
      .select({
        id: userGames.id,
        externalGameId: userGames.externalGameId,
        providerSource: userGames.providerSource,
        gameTitle: userGames.gameTitle,
        gameCover: userGames.gameCover,
        gamePlatforms: userGames.gamePlatforms,
        isFavorite: userGames.isFavorite,
        listStatus: userGames.listStatus,
        rating: userGames.rating,
        reviewText: userGames.reviewText,
        updatedAt: userGames.updatedAt,
      })
      .from(userGames)
      .innerJoin(users, eq(userGames.userId, users.id))
      .where(eq(users.uid, uid))
      .orderBy(desc(userGames.updatedAt));
  } catch (error) {
    console.error('Database library fetch failed:', error);
    throw new Error('Failed to load game library.', { cause: error });
  }
}

export async function upsertCloudUserGame(
  uid: string,
  email: string,
  entry: {
    externalGameId: string;
    providerSource: string;
    gameTitle: string;
    gameCover: string | null;
    gamePlatforms: string[];
    isFavorite: boolean;
    listStatus: string;
    rating: number | null;
    reviewText: string | null;
  }
) {
  try {
    const userRow = await getOrCreateCloudUser({ uid, email });
    await db
      .insert(userGames)
      .values({
        userId: userRow.id,
        externalGameId: entry.externalGameId.slice(0, 100),
        providerSource: entry.providerSource.slice(0, 20),
        gameTitle: entry.gameTitle.slice(0, 140),
        gameCover: entry.gameCover ? entry.gameCover.slice(0, 500) : null,
        gamePlatforms: entry.gamePlatforms.slice(0, 8),
        isFavorite: Boolean(entry.isFavorite),
        listStatus: entry.listStatus,
        rating: entry.rating,
        reviewText: entry.reviewText ? entry.reviewText.trim().slice(0, 1200) : null,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [userGames.userId, userGames.providerSource, userGames.externalGameId],
        set: {
          gameTitle: entry.gameTitle.slice(0, 140),
          gameCover: entry.gameCover ? entry.gameCover.slice(0, 500) : null,
          gamePlatforms: entry.gamePlatforms.slice(0, 8),
          isFavorite: Boolean(entry.isFavorite),
          listStatus: entry.listStatus,
          rating: entry.rating,
          reviewText: entry.reviewText ? entry.reviewText.trim().slice(0, 1200) : null,
          updatedAt: new Date(),
        },
      });

    return await getCloudUserLibrary(uid);
  } catch (error) {
    console.error('Database library upsert failed:', error);
    throw new Error('Failed to save game to library.', { cause: error });
  }
}

export async function getCloudGameReviews(
  externalGameId: string,
  providerSource: string
) {
  try {
    return await db
      .select({
        id: userGames.id,
        authorUsername: users.username,
        rating: userGames.rating,
        reviewText: userGames.reviewText,
        updatedAt: userGames.updatedAt,
      })
      .from(userGames)
      .innerJoin(users, eq(userGames.userId, users.id))
      .where(
        and(
          eq(userGames.externalGameId, externalGameId),
          eq(userGames.providerSource, providerSource),
          isNotNull(userGames.reviewText)
        )
      )
      .orderBy(desc(userGames.updatedAt))
      .limit(25);
  } catch (error) {
    console.error('Database game reviews fetch failed:', error);
    throw new Error('Failed to load community reviews.', { cause: error });
  }
}
