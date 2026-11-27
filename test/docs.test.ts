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

// Tabela "Endpoints" de docs/api-contract.md.
const CONTRACT = [
  { path: '/producers/intervals', tag: 'Producers', query: [], statuses: ['200', '500'] },
  { path: '/producers', tag: 'Producers', query: ['name', 'studioId', 'page', 'limit'], statuses: ['200', '400', '500'] },
  { path: '/producers/{id}', tag: 'Producers', query: [], statuses: ['200', '400', '404', '500'] },
  {
    path: '/movies',
    tag: 'Movies',
    query: ['title', 'year', 'winner', 'producerId', 'studioId', 'page', 'limit'],
    statuses: ['200', '400', '500'],
  },
  { path: '/movies/{id}', tag: 'Movies', query: [], statuses: ['200', '400', '404', '500'] },
  { path: '/studios', tag: 'Studios', query: ['name', 'producerId', 'page', 'limit'], statuses: ['200', '400', '500'] },
  { path: '/studios/{id}', tag: 'Studios', query: [], statuses: ['200', '400', '404', '500'] },
];

const PARAMETER_TYPES: Record<string, string> = {
  id: 'integer',
  name: 'string',
  title: 'string',
  year: 'integer',
  winner: 'boolean',
  producerId: 'integer',
  studioId: 'integer',
  page: 'integer',
  limit: 'integer',
};

describe('cenário 54: o OpenAPI cumpre o contrato', () => {
  it('descreve exatamente as rotas do contrato', () => {
    expect(Object.keys(spec.paths).sort()).toEqual(CONTRACT.map((route) => route.path).sort());
    for (const item of Object.values<any>(spec.paths)) expect(Object.keys(item)).toEqual(['get']);
  });

  it('tem dados gerais e uma tag descrita por domínio', () => {
    for (const topic of ['Origem dos dados', 'Somente leitura', 'Paginação', 'Erros']) {
      expect(spec.info.description).toContain(topic);
    }
    expect(spec.tags.map((tag: any) => tag.name).sort()).toEqual(['Movies', 'Producers', 'Studios']);
    for (const tag of spec.tags) expect(tag.description).toBeTruthy();
  });

  it.each(['MovieList', 'ProducerList', 'StudioList'])('a descrição geral cita o envelope de %s', (name) => {
    const fields = Object.keys(spec.components.schemas[name].properties);

    expect(spec.info.description).toContain(`\`{ ${fields.join(', ')} }\``);
  });

  it.each(CONTRACT)('$path: operação, parâmetros e respostas',({ path, tag, query, statuses }) => {
    const operation = spec.paths[path].get;
    expect(operation.tags).toEqual([tag]);
    expect(operation.summary).toBeTruthy();
    expect(operation.description).toBeTruthy();

    const parameters: any[] = operation.parameters ?? [];
    const expectedNames = path.includes('{id}') ? ['id'] : query;
    expect(parameters.map((parameter) => parameter.name)).toEqual(expectedNames);
    for (const parameter of parameters) {
      expect(parameter.required).toBe(parameter.in === 'path');
      expect(parameter.schema.type).toBe(PARAMETER_TYPES[parameter.name]);
      expect(parameter.description ?? parameter.schema.description).toBeTruthy();
      expect(parameter.schema.example).toBeDefined();
    }

    expect(Object.keys(operation.responses)).toEqual(statuses);
    for (const response of Object.values<any>(operation.responses)) {
      const content = response.content['application/json'];
      expect(response.description).toBeTruthy();
      expect(content.schema.$ref).toBeTruthy();
      expect(content.example).toBeTruthy();
    }
  });

  it('documenta padrões, limites, busca e filtros', () => {
    const parameter = (name: string) => {
      const found = spec.paths['/movies'].get.parameters.find((item: any) => item.name === name);
      return { ...found.schema, description: found.description ?? found.schema.description };
    };

    expect(parameter('page')).toMatchObject({ default: 1, minimum: 1 });
    expect(parameter('limit')).toMatchObject({ default: 20, minimum: 1, maximum: 100 });
    expect(parameter('title').description).toContain('ignora maiúsculas, acentos');
    for (const name of ['title', 'year', 'winner', 'producerId', 'studioId']) {
      expect(parameter(name).description).toContain('usando E');
    }
  });

  it('tem schemas nomeados, com descrição em cada campo', () => {
    const schemas: Record<string, any> = spec.components.schemas;
    expect(Object.keys(schemas).sort()).toEqual(
      ['Error', 'Interval', 'Movie', 'MovieList', 'Producer', 'ProducerIntervals', 'ProducerList', 'Reference', 'Studio', 'StudioList'],
    );
    for (const [name, schema] of Object.entries(schemas)) {
      expect(schema.description, name).toBeTruthy();
      for (const [field, property] of Object.entries<any>(schema.properties)) {
        expect(property.description, `${name}.${field}`).toBeTruthy();
      }
    }
  });
});
