import { z } from '@hono/zod-openapi';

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
