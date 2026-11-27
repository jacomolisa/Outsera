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
import { movieListSchema, movieQuerySchema, movieSchema } from './movies.schemas.js';
import { findMovie, listMovies } from './movies.service.js';

const movieExample = {
  id: 2,
  year: 1980,
  title: 'Cruising',
  winner: false,
  producers: [{ id: 2, name: 'Jerry Weintraub' }],
  studios: [
    { id: 2, name: 'Lorimar Productions' },
    { id: 3, name: 'United Artists' },
  ],
};

const listRoute = createRoute({
  method: 'get',
  path: '/',
  tags: ['Movies'],
  summary: 'Lista de filmes',
  description:
    'Filmes indicados e vencedores, paginados e ordenados por `year`, `title` e `id`. Os filtros são opcionais e combinados com E. Um filtro sem resultado, inclusive um id inexistente, devolve `data` vazio.',
  request: { query: movieQuerySchema },
  responses: {
    200: {
      description: 'Página de filmes.',
      content: {
        'application/json': { schema: movieListSchema, example: { data: [movieExample], page: 1, limit: 20, total: 1, nextPage: null } },
      },
    },
    400: invalidParameterResponse('year'),
    500: internalErrorResponse,
  },
});

const detailRoute = createRoute({
  method: 'get',
  path: '/{id}',
  tags: ['Movies'],
  summary: 'Um filme',
  description: 'Um filme pelo id, com os seus produtores e estúdios.',
  request: { params: idParams('Id do filme.') },
  responses: {
    200: {
      description: 'Filme encontrado.',
      content: { 'application/json': { schema: movieSchema, example: movieExample } },
    },
    400: invalidParameterResponse('id'),
    404: resourceNotFoundResponse,
    500: internalErrorResponse,
  },
});

export function createMoviesRoutes(db: Db) {
  const routes = createRouter();

  routes.openapi(listRoute, async (c) => c.json(await listMovies(db, c.req.valid('query')), 200));

  routes.openapi(detailRoute, async (c) => {
    const found = await findMovie(db, c.req.valid('param').id);
    return found ? c.json(found, 200) : c.json({ message: ERROR_MESSAGES.resourceNotFound }, 404);
  });

  return routes;
}
