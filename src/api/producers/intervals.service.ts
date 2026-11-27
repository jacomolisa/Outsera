// Regras do cálculo em docs/domain-rules.md, "Cálculo dos intervalos".
import { asc, eq, isNotNull, max, min, sql } from 'drizzle-orm';
import { movie, movieProducer, producer } from '../../database/schema.js';
import type { Db } from '../../libs/database/sqlite-adapter.js';
import type { ProducerIntervals } from './producers.schemas.js';

export async function findProducerIntervals(db: Db): Promise<ProducerIntervals> {
  const [shortest, longest] = await Promise.all([findIntervals(db, min), findIntervals(db, max)]);
  return { min: shortest, max: longest };
}

/** Todos os intervalos cujo valor é o extremo escolhido (menor ou maior), com os empates. */
function findIntervals(db: Db, extreme: typeof min | typeof max) {
  // Cada vitória com o ano da vitória anterior do mesmo produtor.
  const wins = db.$with('wins').as(
    db
      .select({
        producer: sql<string>`${producer.name}`.as('producer'),
        previousWin: sql<number | null>`
          lag(${movie.year}) over (partition by ${movieProducer.producerId} order by ${movie.year})
        `.as('previous_win'),
        followingWin: sql<number>`${movie.year}`.as('following_win'),
      })
      .from(movieProducer)
      .innerJoin(movie, eq(movie.id, movieProducer.movieId))
      .innerJoin(producer, eq(producer.id, movieProducer.producerId))
      .where(eq(movie.winner, true)),
  );

  // A primeira vitória de cada produtor não tem anterior, então não gera intervalo.
  const intervals = db.$with('intervals').as(
    db
      .select({
        producer: wins.producer,
        interval: sql<number>`${wins.followingWin} - ${wins.previousWin}`.as('interval'),
        previousWin: sql<number>`${wins.previousWin}`.as('previous_win'),
        followingWin: wins.followingWin,
      })
      .from(wins)
      .where(isNotNull(wins.previousWin)),
  );

  return db
    .with(wins, intervals)
    .select()
    .from(intervals)
    .where(eq(intervals.interval, db.select({ value: extreme(intervals.interval) }).from(intervals)))
    .orderBy(asc(intervals.previousWin), asc(intervals.followingWin), asc(intervals.producer));
}
