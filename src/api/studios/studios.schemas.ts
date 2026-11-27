import { z } from '@hono/zod-openapi';
import { paginatedSchema, paginationShape } from '../../shared/pagination.js';
import { optionalInteger } from '../../shared/params.js';
import { namedResourceShape } from '../../shared/reference.js';
import { searchTerm } from '../../shared/search.js';

export const studioSchema = z.object(namedResourceShape).openapi('Studio', { description: 'Estúdio de filmes.' });

export const studioListSchema = paginatedSchema(studioSchema, 'StudioList', 'Página de estúdios.');

export const studioQuerySchema = z.object({
  name: searchTerm('do nome', 'artists'),
  producerId: optionalInteger({
    description:
      'Estúdios com ao menos um filme deste produtor, vencedor ou não. Combina com os outros filtros usando E.',
    example: 1,
    minimum: 1,
  }),
  ...paginationShape,
});

export type StudioQuery = z.infer<typeof studioQuerySchema>;
