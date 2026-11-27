// Agrupador da camada HTTP: monta os módulos. Sem regra de negócio.
import { OpenAPIHono } from '@hono/zod-openapi';
import type { Db } from '../libs/database/sqlite-adapter.js';
import { ERROR_MESSAGES } from '../shared/errors.js';
import { createMoviesRoutes } from './movies/movies.routes.js';
import { registerDocs } from './openapi.js';
import { createProducersRoutes } from './producers/producers.routes.js';
import { createStudiosRoutes } from './studios/studios.routes.js';

export function createApi(db: Db) {
  const api = new OpenAPIHono();

  api.route('/producers', createProducersRoutes(db));
  api.route('/movies', createMoviesRoutes(db));
  api.route('/studios', createStudiosRoutes(db));
  registerDocs(api);

  api.notFound((c) => c.json({ message: ERROR_MESSAGES.routeNotFound }, 404));
  api.onError((error, c) => {
    console.error(error);
    return c.json({ message: ERROR_MESSAGES.internal }, 500);
  });

  return api;
}
