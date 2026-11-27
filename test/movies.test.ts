// GET /movies e /movies/{id}. A numeração segue docs/test-scenarios.md.
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { openDatabase } from '../src/libs/database/sqlite-adapter.js';
import { expectedOf, fixtureCsv, getJson, idsOf, listOf } from './helpers.js';

const expected = expectedOf('catalog');

let app: Awaited<ReturnType<typeof createApp>>;

beforeAll(async () => {
  app = await createApp({ csvPath: fixtureCsv('catalog') });
});

const movieById = (id: number) => expected.movies.find((movie: any) => movie.id === id);

describe('lista e detalhe de filmes', () => {
  it('cenário 37: lista ordenada, com o envelope e os ids da carga', async () => {
    expect(await getJson(app, '/movies')).toEqual({ status: 200, body: listOf(expected.movies) });
  });

  it.each([1, 2, 3, 4, 5, 6])('cenário 38: filme %i', async (id) => {
    expect(await getJson(app, `/movies/${id}`)).toEqual({ status: 200, body: movieById(id) });
  });

  it.each(expected.movieQueries.filters as Query[])('cenário 39: ?$query', async ({ query, ids }) => {
    const { status, body } = await getJson(app, `/movies?${query}`);

    expect(status).toBe(200);
    expect(idsOf(body)).toEqual(ids);
    expect(body.total).toBe(ids.length);
    expect(body.data).toEqual(ids.map(movieById));
  });

  it.each(expected.movieQueries.search as Query[])('cenário 40: ?$query', async ({ query, ids }) => {
    const { body } = await getJson(app, `/movies?${query}`);

    expect(idsOf(body)).toEqual(ids);
    expect(body.total).toBe(ids.length);
  });

  it.each([
    ['limit=2', 1, 2, expected.movies.slice(0, 2), 2],
    ['limit=2&page=2', 2, 2, expected.movies.slice(2, 4), 3],
    ['limit=4&page=2', 2, 4, expected.movies.slice(4), null],
    ['limit=100', 1, 100, expected.movies, null],
    ['page=2', 2, 20, [], null],
    ['page=9007199254740991&limit=100', 9007199254740991, 100, [], null],
  ])('cenário 41: ?%s', async (query, page, limit, data, nextPage) => {
    expect(await getJson(app, `/movies?${query}`)).toEqual({
      status: 200,
      body: { data, page, limit, total: 6, nextPage },
    });
  });

  it.each([
    ['limit=5', 2],
    ['limit=5&page=2', null],
    ['limit=2&page=3', null],
    ['limit=6', null],
    ['limit=2&page=4', null],
    ['producerId=999', null],
  ])('cenário 55: ?%s', async (query, nextPage) => {
    expect((await getJson(app, `/movies?${query}`)).body.nextPage).toBe(nextPage);
  });
});

describe('parâmetros de /movies', () => {
  it.each([
    ['year=', 'year'],
    ['year=-1', 'year'],
    ['year=abc', 'year'],
    ['year=1e3', 'year'],
    ['year=%201990', 'year'],
    ['year=9007199254740992', 'year'],
    ['page=0', 'page'],
    ['page=1.5', 'page'],
    ['page=%2B1', 'page'],
    ['page=', 'page'],
    ['limit=0', 'limit'],
    ['limit=101', 'limit'],
    ['winner=TRUE', 'winner'],
    ['winner=1', 'winner'],
    ['winner=', 'winner'],
    ['producerId=0', 'producerId'],
    ['studioId=x', 'studioId'],
    ['title=', 'title'],
    ['title=%20%20', 'title'],
    ['title=%CC%81', 'title'],
  ])('cenário 42: ?%s responde 400', async (query, parameter) => {
    expect(await getJson(app, `/movies?${query}`)).toEqual({
      status: 400,
      body: { message: expect.stringContaining(`parâmetro inválido: ${parameter}`) },
    });
  });

  it.each([
    ['/movies?year=1980&year=1981', 'year'],
    ['/movies?title=a&title=b', 'title'],
    ['/movies?winner=true&winner=true', 'winner'],
    ['/movies?page=1&page=2', 'page'],
  ])('cenário 43: parâmetro repetido em %s', async (path, parameter) => {
    expect(await getJson(app, path)).toEqual({
      status: 400,
      body: { message: expect.stringContaining(`parâmetro inválido: ${parameter}`) },
    });
  });

  it('cenário 43: parâmetro desconhecido é ignorado', async () => {
    expect(await getJson(app, '/movies?foo=1&foo=2')).toEqual({ status: 200, body: listOf(expected.movies) });
  });
});

describe('ids e falhas', () => {
  it.each(['0', 'abc', '1.5', '%2B1', '-1', '9007199254740992'])('cenário 44: id %s responde 400', async (id) => {
    expect(await getJson(app, `/movies/${id}`)).toEqual({
      status: 400,
      body: { message: expect.stringContaining('parâmetro inválido: id') },
    });
  });

  it('cenário 44: id inexistente responde 404', async () => {
    expect(await getJson(app, '/movies/999')).toEqual({
      status: 404,
      body: { message: expect.stringContaining('recurso não encontrado') },
    });
  });

  it.each(['/movies', '/movies/1'])('cenário 52: falha de banco em %s', async (path) => {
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

    expect(await getJson(empty, '/movies')).toEqual({ status: 200, body: listOf([]) });
  });
});

interface Query {
  query: string;
  ids: number[];
}
