import { z } from '@hono/zod-openapi';
import { paginatedSchema, paginationShape } from '../../shared/pagination.js';
import { optionalInteger } from '../../shared/params.js';
import { referenceSchema } from '../../shared/reference.js';
import { searchTerm } from '../../shared/search.js';

export const movieSchema = z
  .object({
    id: z.number().int().openapi({ description: 'Identificador, estável para o mesmo CSV.', example: 1 }),
    year: z.number().int().openapi({ description: 'Ano do filme no CSV.', example: 1980 }),
    title: z.string().openapi({ description: 'Título do filme.', example: 'Cruising' }),
    winner: z.boolean().openapi({ description: 'Se o filme venceu a categoria Pior Filme.', example: true }),
    producers: z.array(referenceSchema).openapi({ description: 'Produtores, ordenados por nome. Pode ser vazio.' }),
    studios: z.array(referenceSchema).openapi({ description: 'Estúdios, ordenados por nome. Pode ser vazio.' }),
  })
  .openapi('Movie', { description: 'Filme indicado à categoria Pior Filme.' });

export const movieListSchema = paginatedSchema(movieSchema, 'MovieList', 'Página de filmes.');

const COMBINES = 'Combina com os outros filtros usando E.';
const KEEPS_RELATIONS = 'O filme continua com todos os seus produtores e estúdios.';

export const movieQuerySchema = z.object({
  title: searchTerm('do título', 'cru'),
  year: optionalInteger({ description: `Ano exato. ${COMBINES}`, example: 1980, minimum: 0 }),
  winner: z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional()
    .openapi({
      type: 'boolean',
      enum: undefined,
      description: `\`true\` traz só os vencedores e \`false\`, só os demais. ${COMBINES}`,
      example: true,
      param: { required: false },
    }),
  producerId: optionalInteger({
    description: `Filmes que têm este produtor. ${KEEPS_RELATIONS} ${COMBINES}`,
    example: 1,
    minimum: 1,
  }),
  studioId: optionalInteger({
    description: `Filmes que têm este estúdio. ${KEEPS_RELATIONS} ${COMBINES}`,
    example: 1,
    minimum: 1,
  }),
  ...paginationShape,
});

export type Movie = z.infer<typeof movieSchema>;
export type MovieQuery = z.infer<typeof movieQuerySchema>;
