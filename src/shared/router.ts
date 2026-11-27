import { OpenAPIHono } from '@hono/zod-openapi';
import { ERROR_MESSAGES } from './errors.js';

/** Router de um módulo, com os erros de validação no formato da API. */
export function createRouter() {
  return new OpenAPIHono({
    defaultHook: (result, c) => {
      if (!result.success) {
        const name = String(result.error.issues[0]?.path[0]);
        return c.json({ message: ERROR_MESSAGES.invalidParameter(name) }, 400);
      }
    },
  });
}
