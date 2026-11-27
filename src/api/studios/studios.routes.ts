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
import { studioListSchema, studioQuerySchema, studioSchema } from './studios.schemas.js';
import { findStudio, listStudios } from './studios.service.js';

const studioExample = { id: 3, name: 'United Artists' };

const listRoute = createRoute({
  method: 'get',
  path: '/',
  tags: ['Studios'],
  summary: 'Lista de estúdios',
  description:
    'Estúdios de todos os filmes, vencedores ou não, paginados e ordenados por `name` em comparação simples de texto (maiúsculas antes de minúsculas). Os filtros são opcionais e combinados com E. Um filtro sem resultado, inclusive um id inexistente, devolve `data` vazio.',
  request: { query: studioQuerySchema },
  responses: {
    200: {
      description: 'Página de estúdios.',
      content: {
        'application/json': {
          schema: studioListSchema,
          example: { data: [studioExample], page: 1, limit: 20, total: 1, nextPage: null },
        },
      },
    },
    400: invalidParameterResponse('producerId'),
    500: internalErrorResponse,
  },
});

const detailRoute = createRoute({
  method: 'get',
  path: '/{id}',
  tags: ['Studios'],
  summary: 'Um estúdio',
  description: 'Um estúdio pelo id.',
  request: { params: idParams('Id do estúdio.') },
  responses: {
    200: {
      description: 'Estúdio encontrado.',
      content: { 'application/json': { schema: studioSchema, example: studioExample } },
    },
    400: invalidParameterResponse('id'),
    404: resourceNotFoundResponse,
    500: internalErrorResponse,
  },
});

export function createStudiosRoutes(db: Db) {
  const routes = createRouter();

  routes.openapi(listRoute, async (c) => c.json(await listStudios(db, c.req.valid('query')), 200));

  routes.openapi(detailRoute, async (c) => {
    const found = await findStudio(db, c.req.valid('param').id);
    return found ? c.json(found, 200) : c.json({ message: ERROR_MESSAGES.resourceNotFound }, 404);
  });

  return routes;
}
