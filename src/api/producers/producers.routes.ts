import { createRoute } from '@hono/zod-openapi';
import type { Db } from '../../libs/database/sqlite-adapter.js';
import {
  ERROR_MESSAGES,
  internalErrorResponse,
  invalidParameterResponse,
  resourceNotFoundResponse,
} from '../../shared/errors.js';
import { idParams } from '../../shared/params.js';
import { createRouter } from '../../shared/router.js';
import { findProducerIntervals } from './intervals.service.js';
import {
  producerIntervalsSchema,
  producerListSchema,
  producerQuerySchema,
  producerSchema,
} from './producers.schemas.js';
import { findProducer, listProducers } from './producers.service.js';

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

const producerExample = { id: 1, name: 'Allan Carr' };

const listRoute = createRoute({
  method: 'get',
  path: '/',
  tags: ['Producers'],
  summary: 'Lista de produtores',
  description:
    'Produtores de todos os filmes, vencedores ou não, paginados e ordenados por `name` em comparação simples de texto (maiúsculas antes de minúsculas). Os filtros são opcionais e combinados com E. Um filtro sem resultado, inclusive um id inexistente, devolve `data` vazio.',
  request: { query: producerQuerySchema },
  responses: {
    200: {
      description: 'Página de produtores.',
      content: {
        'application/json': {
          schema: producerListSchema,
          example: { data: [producerExample], page: 1, limit: 20, total: 1, nextPage: null },
        },
      },
    },
    400: invalidParameterResponse('studioId'),
    500: internalErrorResponse,
  },
});

const detailRoute = createRoute({
  method: 'get',
  path: '/{id}',
  tags: ['Producers'],
  summary: 'Um produtor',
  description: 'Um produtor pelo id.',
  request: { params: idParams('Id do produtor.') },
  responses: {
    200: {
      description: 'Produtor encontrado.',
      content: { 'application/json': { schema: producerSchema, example: producerExample } },
    },
    400: invalidParameterResponse('id'),
    404: resourceNotFoundResponse,
    500: internalErrorResponse,
  },
});

export function createProducersRoutes(db: Db) {
  const routes = createRouter();

  // /intervals vem antes de /{id}, senão "intervals" seria tratado como um id.
  routes.openapi(intervalsRoute, async (c) => c.json(await findProducerIntervals(db), 200));

  routes.openapi(listRoute, async (c) => c.json(await listProducers(db, c.req.valid('query')), 200));

  routes.openapi(detailRoute, async (c) => {
    const found = await findProducer(db, c.req.valid('param').id);
    return found ? c.json(found, 200) : c.json({ message: ERROR_MESSAGES.resourceNotFound }, 404);
  });

  return routes;
}
