import { z } from '@hono/zod-openapi';
import { integerWithDefault } from './params.js';

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

export const paginationShape = {
  page: integerWithDefault({ description: 'Número da página.', example: 1, minimum: 1, defaultValue: 1 }),
  limit: integerWithDefault({
    description: 'Quantidade máxima de itens por página.',
    example: DEFAULT_LIMIT,
    minimum: 1,
    maximum: MAX_LIMIT,
    defaultValue: DEFAULT_LIMIT,
  }),
};

export interface Pagination {
  page: number;
  limit: number;
}

export function offsetOf({ page, limit }: Pagination): number {
  return (page - 1) * limit;
}

/** Envelope das listas. `nextPage` é `null` quando não há mais itens depois desta página. */
export function pageOf<T>(data: T[], { page, limit }: Pagination, total: number) {
  return { data, page, limit, total, nextPage: page * limit < total ? page + 1 : null };
}

export function paginatedSchema<T extends z.ZodType>(item: T, name: string, description: string) {
  return z
    .object({
      data: z.array(item).openapi({ description: 'Itens da página. Vazio além da última página.' }),
      page: z.number().int().openapi({ description: 'Página devolvida.', example: 1 }),
      limit: z.number().int().openapi({ description: 'Máximo de itens por página.', example: DEFAULT_LIMIT }),
      total: z
        .number()
        .int()
        .openapi({ description: 'Quantidade de itens que atendem aos filtros, antes da paginação.', example: 1 }),
      nextPage: z.number().int().nullable().openapi({
        description:
          'Número da próxima página, ou `null` quando não há. Para buscá-la, repita a requisição com os mesmos filtros e `limit`.',
        example: 2,
      }),
    })
    .openapi(name, { description });
}
