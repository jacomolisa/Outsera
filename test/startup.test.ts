// Falhas de inicialização. A numeração segue docs/test-scenarios.md.
import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { expectedOf, fixtureCsv } from './helpers.js';

describe('CSV inválido impede a inicialização', () => {
  it.each([
    [13, 'malformed-columns'],
    [14, 'malformed-year'],
    [15, 'missing-header-column'],
    [25, 'header-wrong-order'],
    [26, 'header-extra-column'],
    [27, 'invalid-encoding'],
    [28, 'year-empty'],
    [28, 'year-negative'],
    [28, 'year-decimal'],
    [28, 'year-exponent'],
    [28, 'year-unsafe'],
    [31, 'empty-fields-line'],
    [32, 'line-number-with-blanks'],
  ])('cenário %i: %s', async (_, scenario) => {
    await expect(createApp({ csvPath: fixtureCsv(scenario) })).rejects.toThrow(expectedOf(scenario).error);
  });

  it('cenário 16: arquivo inexistente', async () => {
    await expect(createApp({ csvPath: 'test/fixtures/inexistente.csv' })).rejects.toThrow(
      'não foi possível ler o arquivo CSV',
    );
  });
});

describe('configuração inválida impede a inicialização', () => {
  it.each(['abc', '0', '70000'])('cenário 34: PORT=%s', (port) => {
    const server = spawnSync(process.execPath, ['--import', 'tsx', 'src/server.ts'], {
      env: { ...process.env, PORT: port },
      encoding: 'utf8',
      timeout: 20_000,
    });

    expect(server.status).toBeGreaterThan(0);
    expect(server.stderr).toContain('PORT inválida');
  });
});
