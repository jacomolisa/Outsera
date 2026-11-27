// Lista, filtros e detalhe. Ordem em docs/domain-rules.md, "Consultas".
import { and, asc, count, eq, inArray } from 'drizzle-orm';
import { movie, movieProducer, movieStudio, producer, studio } from '../../database/schema.js';
import type { Db } from '../../libs/database/sqlite-adapter.js';
import { offsetOf } from '../../shared/pagination.js';
import type { Reference } from '../../shared/reference.js';
import { contains } from '../../shared/search.js';
import type { Movie, MovieQuery } from './movies.schemas.js';

const movieColumns = { id: movie.id, year: movie.year, title: movie.title, winner: movie.winner };

type MovieRow = Omit<Movie, 'producers' | 'studios'>;

export async function listMovies(db: Db, query: MovieQuery) {
  const where = and(...filtersOf(db, query));
  const [counted, rows] = await Promise.all([
    db.select({ total: count() }).from(movie).where(where),
    db
      .select(movieColumns)
      .from(movie)
      .where(where)
      .orderBy(asc(movie.year), asc(movie.title), asc(movie.id))
      .limit(query.limit)
      .offset(offsetOf(query)),
  ]);

  return {
    data: await withRelations(db, rows),
    page: query.page,
    limit: query.limit,
    total: counted[0]?.total ?? 0,
  };
}

export async function findMovie(db: Db, id: number): Promise<Movie | undefined> {
  const rows = await db.select(movieColumns).from(movie).where(eq(movie.id, id));
  const [found] = await withRelations(db, rows);
  return found;
}

// Os filtros por relação usam subconsultas, para não repetir o filme nem cortar as suas relações.
function filtersOf(db: Db, { title, year, winner, producerId, studioId }: MovieQuery) {
  const idsOfProducer = (id: number) =>
    db.select({ id: movieProducer.movieId }).from(movieProducer).where(eq(movieProducer.producerId, id));
  const idsOfStudio = (id: number) =>
    db.select({ id: movieStudio.movieId }).from(movieStudio).where(eq(movieStudio.studioId, id));

  return [
    title === undefined ? undefined : contains(movie.titleSearch, title),
    year === undefined ? undefined : eq(movie.year, year),
    winner === undefined ? undefined : eq(movie.winner, winner),
    producerId === undefined ? undefined : inArray(movie.id, idsOfProducer(producerId)),
    studioId === undefined ? undefined : inArray(movie.id, idsOfStudio(studioId)),
  ];
}

/** Busca produtores e estúdios de todos os filmes de uma vez, com uma consulta por relação. */
async function withRelations(db: Db, rows: MovieRow[]): Promise<Movie[]> {
  if (rows.length === 0) return [];
  const ids = rows.map((row) => row.id);

  const [producers, studios] = await Promise.all([
    db
      .select({ movieId: movieProducer.movieId, id: producer.id, name: producer.name })
      .from(movieProducer)
      .innerJoin(producer, eq(producer.id, movieProducer.producerId))
      .where(inArray(movieProducer.movieId, ids))
      .orderBy(asc(producer.name)),
    db
      .select({ movieId: movieStudio.movieId, id: studio.id, name: studio.name })
      .from(movieStudio)
      .innerJoin(studio, eq(studio.id, movieStudio.studioId))
      .where(inArray(movieStudio.movieId, ids))
      .orderBy(asc(studio.name)),
  ]);

  const producersByMovie = groupByMovie(producers);
  const studiosByMovie = groupByMovie(studios);

  return rows.map((row) => ({
    ...row,
    producers: producersByMovie.get(row.id) ?? [],
    studios: studiosByMovie.get(row.id) ?? [],
  }));
}

function groupByMovie(relations: (Reference & { movieId: number })[]): Map<number, Reference[]> {
  const groups = new Map<number, Reference[]>();
  for (const { movieId, id, name } of relations) {
    const group = groups.get(movieId) ?? [];
    group.push({ id, name });
    groups.set(movieId, group);
  }
  return groups;
}
