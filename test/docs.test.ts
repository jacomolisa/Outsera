// Documentação da API. A numeração segue docs/test-scenarios.md.
import { beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { CHALLENGE_CSV, getJson } from './helpers.js';

let app: Awaited<ReturnType<typeof createApp>>;
let spec: any;

beforeAll(async () => {
  app = await createApp({ csvPath: CHALLENGE_CSV });
  spec = (await getJson(app, '/openapi.json')).body;
});

describe('documentação', () => {
  it('cenário 18: o OpenAPI descreve /producers/intervals', async () => {
    const response = await app.request('/openapi.json');

    expect(response.status).toBe(200);
    expect(spec.info).toEqual({ title: expect.any(String), version: expect.any(String), description: expect.any(String) });
    const operation = spec.paths['/producers/intervals'].get;
    expect(operation).toMatchObject({ tags: ['Producers'], summary: expect.any(String), description: expect.any(String) });
    expect(Object.keys(operation.responses)).toEqual(['200', '500']);
    for (const response of Object.values<any>(operation.responses)) {
      const content = response.content['application/json'];
      expect(response.description).toBeTruthy();
      expect(content.schema.$ref).toBeTruthy();
      expect(content.example).toBeTruthy();
    }
  });

  it('cenário 18: GET /docs entrega o Swagger UI', async () => {
    const response = await app.request('/docs');

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('text/html');
    expect(await response.text()).toContain('/openapi.json');
  });
});
