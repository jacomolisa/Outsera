// GET /producers e /producers/{id}. A numeração segue docs/test-scenarios.md.
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { openDatabase } from '../src/libs/database/sqlite-adapter.js';
import { expectedOf, fixtureCsv, getJson, listOf } from './helpers.js';

const expected = expectedOf('catalog');

let app: Awaited<ReturnType<typeof createApp>>;

beforeAll(async () => {
  app = await createApp({ csvPath: fixtureCsv('catalog') });
});

const producerById = (id: number) => expected.producers.find((producer: any) => producer.id === id);

describe('lista e detalhe de produtores', () => {
  it('cenário 45: lista ordenada em comparação simples', async () => {
    expect(await getJson(app, '/producers')).toEqual({ status: 200, body: listOf(expected.producers) });
  });

  it('cenário 45: paginação', async () => {
    expect(await getJson(app, '/producers?limit=2&page=3')).toEqual({
      status: 200,
      body: { data: expected.producers.slice(4), page: 3, limit: 2, total: 5, nextPage: null },
    });
  });

  it.each([
    ['limit=2', 2],
    ['limit=2&page=2', 3],
    ['limit=5', null],
    ['limit=2&page=4', null],
    ['name=zzz', null],
  ])('cenário 55: ?%s', async (query, nextPage) => {
    expect((await getJson(app, `/producers?${query}`)).body.nextPage).toBe(nextPage);
  });

  it.each([1, 2, 3, 4, 5])('cenário 45: produtor %i', async (id) => {
    expect(await getJson(app, `/producers/${id}`)).toEqual({ status: 200, body: producerById(id) });
  });

  it.each(expected.producerQueries as { query: string; ids: number[] }[])(
    'cenário 46: ?$query',
    async ({ query, ids }) => {
      expect(await getJson(app, `/producers?${query}`)).toEqual({ status: 200, body: listOf(ids.map(producerById)) });
    },
  );

  it('cenário 47: /producers/intervals não é tratado como id', async () => {
    const { status, body } = await getJson(app, '/producers/intervals');

    expect(status).toBe(200);
    expect(Object.keys(body)).toEqual(['min', 'max']);
  });
});

describe('parâmetros e falhas de /producers', () => {
  it.each([
    ['studioId=0', 'studioId'],
    ['studioId=1.0', 'studioId'],
    ['limit=101', 'limit'],
    ['page=abc', 'page'],
    ['name=', 'name'],
    ['name=%20', 'name'],
  ])('cenário 48: ?%s responde 400', async (query, parameter) => {
    expect(await getJson(app, `/producers?${query}`)).toEqual({
      status: 400,
      body: { message: expect.stringContaining(`parâmetro inválido: ${parameter}`) },
    });
  });

  it.each([
    ['name=a&name=b', 'name'],
    ['studioId=1&studioId=2', 'studioId'],
    ['limit=1&limit=1', 'limit'],
  ])('cenário 43: parâmetro repetido ?%s', async (query, parameter) => {
    expect(await getJson(app, `/producers?${query}`)).toEqual({
      status: 400,
      body: { message: expect.stringContaining(`parâmetro inválido: ${parameter}`) },
    });
  });

  it.each([
    ['0', 400, 'parâmetro inválido: id'],
    ['abc', 400, 'parâmetro inválido: id'],
    ['999', 404, 'recurso não encontrado'],
  ])('cenário 44: id %s', async (id, status, message) => {
    expect(await getJson(app, `/producers/${id}`)).toEqual({
      status,
      body: { message: expect.stringContaining(message) },
    });
  });

  it.each(['/producers', '/producers/1'])('cenário 52: falha de banco em %s', async (path) => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const database = openDatabase();
    const broken = await createApp({ csvPath: fixtureCsv('catalog'), database });
    database.close();

    expect(await getJson(broken, path)).toEqual({
      status: 500,
      body: { message: expect.stringContaining('erro interno') },
    });
    log.mockRestore();
  });

  it('cenário 53: base vazia', async () => {
    const empty = await createApp({ csvPath: fixtureCsv('empty-file') });

    expect(await getJson(empty, '/producers')).toEqual({ status: 200, body: listOf([]) });
  });
});
