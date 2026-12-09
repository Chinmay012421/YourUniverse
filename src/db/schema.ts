import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  username: text('username').notNull(),
  displayName: text('display_name').notNull(),
  avatarUrl: text('avatar_url'),
  bio: text('bio').notNull().default('Cross-platform YourUniverse player.'),
  platforms: text('platforms').array().notNull().default(['PC']),
  favoriteGames: text('favorite_games').array().notNull().default([]),
  interests: text('interests').array().notNull().default([]),
  region: text('region').notNull().default('Global'),
  language: text('language').notNull().default('English'),
  playSchedule: text('play_schedule').notNull().default('Flexible'),
  privacyPublic: boolean('privacy_public').notNull().default(true),
  showActivity: boolean('show_activity').notNull().default(true),
  role: text('role').notNull().default('member'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const userGames = pgTable(
  'user_games',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    externalGameId: text('external_game_id').notNull(),
    providerSource: text('provider_source').notNull().default('public'),
    gameTitle: text('game_title').notNull(),
    gameCover: text('game_cover'),
    gamePlatforms: text('game_platforms').array().notNull().default([]),
    isFavorite: boolean('is_favorite').notNull().default(false),
    listStatus: text('list_status').notNull().default('want_to_play'),
    rating: integer('rating'),
    reviewText: text('review_text'),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('idx_cloud_user_games_unique').on(
      table.userId,
      table.providerSource,
      table.externalGameId
    ),
  ]
);

export const usersRelations = relations(users, ({ many }) => ({
  games: many(userGames),
}));

export const userGamesRelations = relations(userGames, ({ one }) => ({
  user: one(users, {
    fields: [userGames.userId],
    references: [users.id],
  }),
}));
