// GET /studios e /studios/{id}. A numeração segue docs/test-scenarios.md.
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { openDatabase } from '../src/libs/database/sqlite-adapter.js';
import { expectedOf, fixtureCsv, getJson, listOf } from './helpers.js';

const expected = expectedOf('catalog');

let app: Awaited<ReturnType<typeof createApp>>;

beforeAll(async () => {
  app = await createApp({ csvPath: fixtureCsv('catalog') });
});

const studioById = (id: number) => expected.studios.find((studio: any) => studio.id === id);

describe('lista e detalhe de estúdios', () => {
  it('cenário 49: nomes colapsados e lista ordenada em comparação simples', async () => {
    expect(await getJson(app, '/studios')).toEqual({ status: 200, body: listOf(expected.studios) });
  });

  it('cenário 49: paginação', async () => {
    expect(await getJson(app, '/studios?limit=3&page=2')).toEqual({
      status: 200,
      body: { data: expected.studios.slice(3), page: 2, limit: 3, total: 4, nextPage: null },
    });
  });

  it.each([
    ['limit=3', 2],
    ['limit=2', 2],
    ['limit=4', null],
    ['limit=3&page=3', null],
    ['name=zzz', null],
  ])('cenário 55: ?%s', async (query, nextPage) => {
    expect((await getJson(app, `/studios?${query}`)).body.nextPage).toBe(nextPage);
  });

  it.each([1, 2, 3, 4])('cenário 49: estúdio %i', async (id) => {
    expect(await getJson(app, `/studios/${id}`)).toEqual({ status: 200, body: studioById(id) });
  });

  it.each(expected.studioQueries as { query: string; ids: number[] }[])(
    'cenário 50: ?$query',
    async ({ query, ids }) => {
      expect(await getJson(app, `/studios?${query}`)).toEqual({ status: 200, body: listOf(ids.map(studioById)) });
    },
  );
});

describe('parâmetros e falhas de /studios', () => {
  it.each([
    ['producerId=0', 'producerId'],
    ['producerId=abc', 'producerId'],
    ['limit=0', 'limit'],
    ['page=0', 'page'],
    ['name=%20%20', 'name'],
  ])('cenário 51: ?%s responde 400', async (query, parameter) => {
    expect(await getJson(app, `/studios?${query}`)).toEqual({
      status: 400,
      body: { message: expect.stringContaining(`parâmetro inválido: ${parameter}`) },
    });
  });

  it.each([
    ['name=a&name=b', 'name'],
    ['producerId=1&producerId=2', 'producerId'],
  ])('cenário 43: parâmetro repetido ?%s', async (query, parameter) => {
    expect(await getJson(app, `/studios?${query}`)).toEqual({
      status: 400,
      body: { message: expect.stringContaining(`parâmetro inválido: ${parameter}`) },
    });
  });

  it.each([
    ['0', 400, 'parâmetro inválido: id'],
    ['abc', 400, 'parâmetro inválido: id'],
    ['999', 404, 'recurso não encontrado'],
  ])('cenário 44: id %s', async (id, status, message) => {
    expect(await getJson(app, `/studios/${id}`)).toEqual({
      status,
      body: { message: expect.stringContaining(message) },
    });
  });

  it.each(['/studios', '/studios/1'])('cenário 52: falha de banco em %s', async (path) => {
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

    expect(await getJson(empty, '/studios')).toEqual({ status: 200, body: listOf([]) });
  });
});
