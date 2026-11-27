// Formato único de erro. Documentado em docs/api-contract.md, "Erros".
import { z } from '@hono/zod-openapi';

export const ERROR_MESSAGES = {
  routeNotFound: 'rota não encontrada',
  internal: 'erro interno',
} as const;

export const errorSchema = z
  .object({
    message: z.string().openapi({ description: 'Texto legível que explica o erro.' }),
  })
  .openapi('Error', { description: 'Formato único de erro da API.' });

/** Resposta de erro para a documentação de uma rota. */
export function errorResponse(description: string, message: string) {
  return {
    description,
    content: { 'application/json': { schema: errorSchema, example: { message } } },
  };
}

export const internalErrorResponse = errorResponse('Erro inesperado no servidor.', ERROR_MESSAGES.internal);
