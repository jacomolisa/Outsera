import { z } from '@hono/zod-openapi';

/** Campos `{ id, name }`, usados por produtores, estúdios e pelas referências dentro de um filme. */
export const namedResourceShape = {
  id: z.number().int().openapi({ description: 'Identificador, estável para o mesmo CSV.', example: 1 }),
  name: z.string().openapi({ description: 'Nome, como está no CSV, sem espaços sobrando.', example: 'Allan Carr' }),
};

export const referenceSchema = z
  .object(namedResourceShape)
  .openapi('Reference', { description: 'Referência a um produtor ou estúdio.' });

export type Reference = z.infer<typeof referenceSchema>;
