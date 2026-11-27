// Lista, filtros e detalhe. Ordem em docs/domain-rules.md, "Consultas".
import { and, asc, count, eq, inArray } from 'drizzle-orm';
import { movieProducer, movieStudio, producer } from '../../database/schema.js';
import type { Db } from '../../libs/database/sqlite-adapter.js';
import { offsetOf } from '../../shared/pagination.js';
import { contains } from '../../shared/search.js';
import type { ProducerQuery } from './producers.schemas.js';

const producerColumns = { id: producer.id, name: producer.name };

export async function listProducers(db: Db, query: ProducerQuery) {
  const where = and(...filtersOf(db, query));
  const [counted, data] = await Promise.all([
    db.select({ total: count() }).from(producer).where(where),
    db
      .select(producerColumns)
      .from(producer)
      .where(where)
      .orderBy(asc(producer.name))
      .limit(query.limit)
      .offset(offsetOf(query)),
  ]);

  return { data, page: query.page, limit: query.limit, total: counted[0]?.total ?? 0 };
}

export async function findProducer(db: Db, id: number) {
  const [found] = await db.select(producerColumns).from(producer).where(eq(producer.id, id));
  return found;
}

function filtersOf(db: Db, { name, studioId }: ProducerQuery) {
  // Produtores com ao menos um filme do estúdio, vencedor ou não.
  const idsInStudio = (id: number) =>
    db
      .select({ id: movieProducer.producerId })
      .from(movieProducer)
      .innerJoin(movieStudio, eq(movieStudio.movieId, movieProducer.movieId))
      .where(eq(movieStudio.studioId, id));

  return [
    name === undefined ? undefined : contains(producer.nameSearch, name),
    studioId === undefined ? undefined : inArray(producer.id, idsInStudio(studioId)),
  ];
}
