// Documentado em docs/database-schema.md. Altere junto com ddl.ts.
import { sql } from 'drizzle-orm';
import { check, index, integer, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const movie = sqliteTable(
  'movie',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    year: integer('year').notNull(),
    title: text('title').notNull(),
    titleSearch: text('title_search').notNull(),
    winner: integer('winner', { mode: 'boolean' }).notNull().default(false),
  },
  (table) => [
    check('movie_winner_check', sql`${table.winner} IN (0, 1)`),
    index('idx_movie_winner_year').on(table.winner, table.year),
  ],
);

export const producer = sqliteTable('producer', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull().unique(),
  nameSearch: text('name_search').notNull(),
});

export const studio = sqliteTable('studio', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull().unique(),
  nameSearch: text('name_search').notNull(),
});

export const movieProducer = sqliteTable(
  'movie_producer',
  {
    movieId: integer('movie_id')
      .notNull()
      .references(() => movie.id),
    producerId: integer('producer_id')
      .notNull()
      .references(() => producer.id),
  },
  (table) => [
    primaryKey({ columns: [table.movieId, table.producerId] }),
    index('idx_movie_producer_producer').on(table.producerId),
  ],
);

export const movieStudio = sqliteTable(
  'movie_studio',
  {
    movieId: integer('movie_id')
      .notNull()
      .references(() => movie.id),
    studioId: integer('studio_id')
      .notNull()
      .references(() => studio.id),
  },
  (table) => [
    primaryKey({ columns: [table.movieId, table.studioId] }),
    index('idx_movie_studio_studio').on(table.studioId),
  ],
);
