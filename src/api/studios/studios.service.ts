// Lista, filtros e detalhe. Ordem em docs/domain-rules.md, "Consultas".
import { and, asc, count, eq, inArray } from 'drizzle-orm';
import { movieProducer, movieStudio, studio } from '../../database/schema.js';
import type { Db } from '../../libs/database/sqlite-adapter.js';
import { offsetOf } from '../../shared/pagination.js';
import { contains } from '../../shared/search.js';
import type { StudioQuery } from './studios.schemas.js';

const studioColumns = { id: studio.id, name: studio.name };

export async function listStudios(db: Db, query: StudioQuery) {
  const where = and(...filtersOf(db, query));
  const [counted, data] = await Promise.all([
    db.select({ total: count() }).from(studio).where(where),
    db
      .select(studioColumns)
      .from(studio)
      .where(where)
      .orderBy(asc(studio.name))
      .limit(query.limit)
      .offset(offsetOf(query)),
  ]);

  return { data, page: query.page, limit: query.limit, total: counted[0]?.total ?? 0 };
}

export async function findStudio(db: Db, id: number) {
  const [found] = await db.select(studioColumns).from(studio).where(eq(studio.id, id));
  return found;
}

function filtersOf(db: Db, { name, producerId }: StudioQuery) {
  // Estúdios com ao menos um filme do produtor, vencedor ou não.
  const idsOfProducer = (id: number) =>
    db
      .select({ id: movieStudio.studioId })
      .from(movieStudio)
      .innerJoin(movieProducer, eq(movieProducer.movieId, movieStudio.movieId))
      .where(eq(movieProducer.producerId, id));

  return [
    name === undefined ? undefined : contains(studio.nameSearch, name),
    producerId === undefined ? undefined : inArray(studio.id, idsOfProducer(producerId)),
  ];
}
