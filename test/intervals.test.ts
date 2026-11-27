// GET /producers/intervals. A numeração segue docs/test-scenarios.md.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { openDatabase } from '../src/libs/database/sqlite-adapter.js';
import { CHALLENGE_CSV, expectedOf, fixtureCsv, getJson } from './helpers.js';

async function intervalsOf(options?: Parameters<typeof createApp>[0]) {
  return getJson(await createApp(options), '/producers/intervals');
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('GET /producers/intervals', () => {
  it('cenário 1: CSV do desafio', async () => {
    const response = await intervalsOf({ csvPath: CHALLENGE_CSV });

    expect(response).toEqual({ status: 200, body: expectedOf('challenge') });
  });

  it.each([
    [2, 'empty-file'],
    [3, 'header-only'],
    [4, 'no-winners'],
    [5, 'single-wins'],
    [6, 'ties'],
    [7, 'three-wins'],
    [8, 'repeated-interval'],
    [9, 'same-year'],
    [10, 'multiple-producers'],
    [11, 'nominees-ignored'],
    [12, 'format-robustness'],
    [19, 'oxford-comma'],
    [20, 'names-dedup-case'],
    [21, 'winner-values'],
    [22, 'empty-producers'],
    [23, 'name-order'],
    [29, 'blank-lines-and-quotes'],
    [30, 'only-blank-lines'],
  ])('cenário %i: %s', async (_, scenario) => {
    const response = await intervalsOf({ csvPath: fixtureCsv(scenario) });

    expect(response).toEqual({ status: 200, body: expectedOf(scenario) });
  });

  it('cenário 24: usa CSV_PATH, e o parâmetro csvPath tem precedência', async () => {
    vi.stubEnv('CSV_PATH', fixtureCsv('ties'));

    expect((await intervalsOf()).body).toEqual(expectedOf('ties'));
    expect((await intervalsOf({ csvPath: fixtureCsv('three-wins') })).body).toEqual(expectedOf('three-wins'));
  });

  it('cenário 35: CSV_PATH vazia vale o padrão', async () => {
    vi.stubEnv('CSV_PATH', '');

    expect((await intervalsOf()).body).toEqual(expectedOf('challenge'));
  });
});

describe('erros HTTP', () => {
  it.each([
    ['GET', '/nao-existe'],
    ['POST', '/producers/intervals'],
  ])('cenário 17: %s %s responde 404', async (method, path) => {
    const app = await createApp({ csvPath: CHALLENGE_CSV });

    const response = await app.request(path, { method });

    expect(response.status).toBe(404);
    expect((await response.json()) as object).toEqual({ message: expect.stringContaining('rota não encontrada') });
  });

  it('cenário 36: HEAD é atendido pela rota GET, sem corpo', async () => {
    const app = await createApp({ csvPath: CHALLENGE_CSV });

    const response = await app.request('/producers/intervals', { method: 'HEAD' });

    expect(response.status).toBe(200);
    expect(await response.text()).toBe('');
  });

  it('cenário 33: falha de banco responde 500 sem stack trace', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const database = openDatabase();
    const app = await createApp({ csvPath: CHALLENGE_CSV, database });
    database.close();

    const response = await app.request('/producers/intervals');
    const body = await response.text();

    expect(response.status).toBe(500);
    expect(JSON.parse(body)).toEqual({ message: expect.stringContaining('erro interno') });
    expect(body).not.toMatch(/\bat |\.ts|\.js|stack/);
    expect(log).toHaveBeenCalled();
  });
});
