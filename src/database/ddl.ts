// Única fonte do DDL. Documentado em docs/database-schema.md. Altere junto com schema.ts.
export const ddl = `
CREATE TABLE movie (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  year INTEGER NOT NULL,
  title TEXT NOT NULL,
  title_search TEXT NOT NULL,
  winner INTEGER NOT NULL DEFAULT 0 CHECK (winner IN (0, 1))
);

CREATE TABLE producer (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  name_search TEXT NOT NULL
);

CREATE TABLE studio (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  name_search TEXT NOT NULL
);

CREATE TABLE movie_producer (
  movie_id INTEGER NOT NULL REFERENCES movie (id),
  producer_id INTEGER NOT NULL REFERENCES producer (id),
  PRIMARY KEY (movie_id, producer_id)
);

CREATE TABLE movie_studio (
  movie_id INTEGER NOT NULL REFERENCES movie (id),
  studio_id INTEGER NOT NULL REFERENCES studio (id),
  PRIMARY KEY (movie_id, studio_id)
);

CREATE INDEX idx_movie_winner_year ON movie (winner, year);
CREATE INDEX idx_movie_producer_producer ON movie_producer (producer_id);
CREATE INDEX idx_movie_studio_studio ON movie_studio (studio_id);
`;
