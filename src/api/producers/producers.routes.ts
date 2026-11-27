import { createRoute } from '@hono/zod-openapi';
import type { Db } from '../../libs/database/sqlite-adapter.js';
import { internalErrorResponse } from '../../shared/errors.js';
import { createRouter } from '../../shared/router.js';
import { findProducerIntervals } from './intervals.service.js';
import { producerIntervalsSchema } from './producers.schemas.js';

const intervalsRoute = createRoute({
  method: 'get',
  path: '/intervals',
  tags: ['Producers'],
  summary: 'Menor e maior intervalo entre prêmios',
  description: [
    'Produtores com o menor (`min`) e o maior (`max`) intervalo entre duas vitórias consecutivas.',
    '',
    '- Só filmes vencedores entram no cálculo.',
    '- O intervalo é calculado por produtor, entre vitórias vizinhas em ordem de ano: quem tem 3 vitórias gera 2 intervalos. Quem tem uma só não gera nenhum.',
    '- Um filme com vários produtores conta para cada um deles.',
    '- Em caso de empate, todos os intervalos empatados são listados. O mesmo produtor aparece mais de uma vez se tiver mais de um intervalo empatado.',
    '- Cada lista é ordenada por `previousWin`, `followingWin` e `producer`.',
    '- Sem nenhum intervalo calculável, as duas listas vêm vazias.',
  ].join('\n'),
  responses: {
    200: {
      description: 'Intervalos calculados. As listas podem estar vazias.',
      content: {
        'application/json': {
          schema: producerIntervalsSchema,
          example: {
            min: [{ producer: 'Joel Silver', interval: 1, previousWin: 1990, followingWin: 1991 }],
            max: [{ producer: 'Matthew Vaughn', interval: 13, previousWin: 2002, followingWin: 2015 }],
          },
        },
      },
    },
    500: internalErrorResponse,
  },
});

export function createProducersRoutes(db: Db) {
  const routes = createRouter();

  routes.openapi(intervalsRoute, async (c) => c.json(await findProducerIntervals(db), 200));

  return routes;
}
