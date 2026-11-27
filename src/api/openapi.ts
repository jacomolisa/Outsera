// /openapi.json e Swagger UI (/docs). As operações vêm das rotas de cada módulo.
import type { OpenAPIHono } from '@hono/zod-openapi';
import { swaggerUI } from '@hono/swagger-ui';

const SPEC_PATH = '/openapi.json';
// Versão fixa: a interface é carregada de uma CDN e não deve mudar sozinha.
const SWAGGER_UI_VERSION = '5.36.0';

const API_DESCRIPTION = [
  'Indicados e vencedores da categoria Pior Filme do Golden Raspberry Awards.',
  '',
  '**Origem dos dados:** um arquivo CSV carregado em um banco em memória quando a aplicação inicia. Outro arquivo pode ser informado na variável `CSV_PATH`.',
  '',
  '**Somente leitura:** a API não altera os dados e não exige autenticação.',
  '',
  '**Paginação:** as listas aceitam `page` (padrão 1) e `limit` (padrão 20, máximo 100) e respondem `{ data, page, limit, total, nextPage }`. `nextPage` é o número da próxima página, ou `null` quando não há. Uma página além do fim vem vazia.',
  '',
  '**Erros:** toda resposta de erro tem o formato `{ "message": "texto legível" }`. Rota ou método não registrado responde `404`.',
].join('\n');

const TAGS = [
  { name: 'Producers', description: 'Produtores e os intervalos entre os seus prêmios.' },
  { name: 'Movies', description: 'Filmes indicados e vencedores da categoria Pior Filme.' },
  { name: 'Studios', description: 'Estúdios responsáveis pelos filmes.' },
];

export function registerDocs(api: OpenAPIHono): void {
  api.doc(SPEC_PATH, {
    openapi: '3.0.3',
    info: { title: 'Golden Raspberry Awards - Pior Filme', version: '1.0.0', description: API_DESCRIPTION },
    tags: TAGS,
  });
  api.get('/docs', swaggerUI({ url: SPEC_PATH, version: SWAGGER_UI_VERSION, title: 'API - Documentação' }));
}
