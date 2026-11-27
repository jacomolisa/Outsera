import { movie, movieProducer, movieStudio, producer, studio } from '../database/schema.js';
import type { Db } from '../libs/database/sqlite-adapter.js';
import { normalizeForSearch } from '../libs/text/normalize.js';
import type { MovieRecord } from './movielist.service.js';

// Linhas por INSERT, bem abaixo do limite de parâmetros do SQLite.
const BATCH_SIZE = 500;

/** Grava os filmes e as relações em uma única transação. */
export async function loadMovies(db: Db, records: MovieRecord[]): Promise<void> {
  const rows = toRows(records);

  await db.transaction(async (tx) => {
    for (const batch of batches(rows.movies)) await tx.insert(movie).values(batch);
    for (const batch of batches(rows.producers)) await tx.insert(producer).values(batch);
    for (const batch of batches(rows.studios)) await tx.insert(studio).values(batch);
    for (const batch of batches(rows.movieProducers)) {
      await tx.insert(movieProducer).values(batch).onConflictDoNothing();
    }
    for (const batch of batches(rows.movieStudios)) {
      await tx.insert(movieStudio).values(batch).onConflictDoNothing();
    }
  });
}

/** Monta as linhas das cinco tabelas, com os ids definidos em docs/domain-rules.md. */
function toRows(records: MovieRecord[]) {
  const producers = new NameRegistry();
  const studios = new NameRegistry();
  const movies: (typeof movie.$inferInsert)[] = [];
  const movieProducers: (typeof movieProducer.$inferInsert)[] = [];
  const movieStudios: (typeof movieStudio.$inferInsert)[] = [];

  records.forEach((record, index) => {
    const movieId = index + 1;
    movies.push({
      id: movieId,
      year: record.year,
      title: record.title,
      titleSearch: normalizeForSearch(record.title),
      winner: record.winner,
    });
    for (const name of record.producers) movieProducers.push({ movieId, producerId: producers.idOf(name) });
    for (const name of record.studios) movieStudios.push({ movieId, studioId: studios.idOf(name) });
  });

  return { movies, producers: producers.rows, studios: studios.rows, movieProducers, movieStudios };
}

/** Atribui ids sequenciais aos nomes, na ordem da primeira aparição. */
class NameRegistry {
  readonly rows: { id: number; name: string; nameSearch: string }[] = [];
  readonly #ids = new Map<string, number>();

  idOf(name: string): number {
    let id = this.#ids.get(name);
    if (id === undefined) {
      id = this.rows.length + 1;
      this.#ids.set(name, id);
      this.rows.push({ id, name, nameSearch: normalizeForSearch(name) });
    }
    return id;
  }
}

function* batches<T>(rows: T[]): Generator<T[]> {
  for (let start = 0; start < rows.length; start += BATCH_SIZE) {
    yield rows.slice(start, start + BATCH_SIZE);
  }
}
