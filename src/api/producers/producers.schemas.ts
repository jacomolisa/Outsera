import { z } from '@hono/zod-openapi';
import { paginatedSchema, paginationShape } from '../../shared/pagination.js';
import { optionalInteger } from '../../shared/params.js';
import { namedResourceShape } from '../../shared/reference.js';
import { searchTerm } from '../../shared/search.js';

export const producerSchema = z.object(namedResourceShape).openapi('Producer', { description: 'Produtor de filmes.' });

export const producerListSchema = paginatedSchema(producerSchema, 'ProducerList', 'Página de produtores.');

export const producerQuerySchema = z.object({
  name: searchTerm('do nome', 'carr'),
  studioId: optionalInteger({
    description:
      'Produtores com ao menos um filme deste estúdio, vencedor ou não. Combina com os outros filtros usando E.',
    example: 1,
    minimum: 1,
  }),
  ...paginationShape,
});

export type ProducerQuery = z.infer<typeof producerQuerySchema>;

export const intervalSchema = z
  .object({
    producer: z.string().openapi({ description: 'Nome do produtor.', example: 'Joel Silver' }),
    interval: z.number().int().min(0).openapi({
      description: 'Anos entre as duas vitórias (followingWin - previousWin). É 0 para vitórias no mesmo ano.',
      example: 1,
    }),
    previousWin: z.number().int().openapi({ description: 'Ano da vitória anterior.', example: 1990 }),
    followingWin: z.number().int().openapi({ description: 'Ano da vitória seguinte.', example: 1991 }),
  })
  .openapi('Interval', { description: 'Intervalo entre duas vitórias consecutivas de um produtor.' });

export const producerIntervalsSchema = z
  .object({
    min: z.array(intervalSchema).openapi({
      description: 'Todos os intervalos com o menor valor. Vazio se não houver intervalo.',
    }),
    max: z.array(intervalSchema).openapi({
      description: 'Todos os intervalos com o maior valor. Vazio se não houver intervalo.',
    }),
  })
  .openapi('ProducerIntervals', { description: 'Menores e maiores intervalos entre prêmios.' });

export type ProducerIntervals = z.infer<typeof producerIntervalsSchema>;
