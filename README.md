# API Golden Raspberry Awards: Pior Filme

API RESTful que lê a lista de indicados e vencedores da categoria Pior Filme e informa o produtor com o **maior** e o com o **menor** intervalo entre dois prêmios consecutivos. Também permite consultar filmes, produtores e estúdios.

O CSV é carregado em um banco SQLite em memória quando a aplicação inicia. Não é preciso instalar banco de dados nem outro serviço.

## Requisitos

- **Node.js 24 ou superior** (obrigatório). A aplicação usa o módulo `node:sqlite` e não inicia em versões anteriores.
- npm (vem com o Node.js).

## Como rodar

```bash
npm ci
npm run dev
```

A API fica em `http://localhost:3000`, e a documentação interativa em `http://localhost:3000/docs`.

Para rodar a versão compilada:

```bash
npm run build
npm start
```

Execute os comandos na raiz do projeto: o caminho padrão do CSV é relativo ao diretório de execução.

## Como rodar os testes

```bash
npm test
```

Há somente testes de integração: eles sobem a aplicação com um CSV e conferem as respostas HTTP, sem abrir porta. Parte usa o CSV do desafio, e os demais usam CSVs próprios para empates, produtores com três ou mais vitórias, listas vazias, formatos inválidos, entre outros. Os resultados esperados foram escritos a partir das regras de negócio, e não gerados pela aplicação. A lista de cenários está em [`docs/test-scenarios.md`](docs/test-scenarios.md).

Para a checagem de tipos: `npm run typecheck`.

## Usar outro CSV

| Variável | Padrão | Descrição |
|---|---|---|
| `CSV_PATH` | `docs/challenge/Movielist.csv` | Caminho do CSV carregado na inicialização |
| `PORT` | `3000` | Porta HTTP, de 1 a 65535 |

Bash:

```bash
CSV_PATH=/caminho/outro.csv PORT=8080 npm run dev
```

PowerShell:

```powershell
$env:CSV_PATH = 'C:\caminho\outro.csv'; $env:PORT = '8080'; npm run dev
```

O arquivo deve estar em UTF-8, usar `;` como separador e ter exatamente o cabeçalho `year;title;studios;producers;winner`. Se o arquivo for inválido, a aplicação não inicia e informa o motivo e, quando couber, o número da linha. Todas as regras de leitura estão em [`docs/domain-rules.md`](docs/domain-rules.md).

## Intervalo de prêmios

```bash
curl http://localhost:3000/producers/intervals
```

Resposta com o CSV do desafio:

```json
{
  "min": [{ "producer": "Joel Silver", "interval": 1, "previousWin": 1990, "followingWin": 1991 }],
  "max": [{ "producer": "Matthew Vaughn", "interval": 13, "previousWin": 2002, "followingWin": 2015 }]
}
```

- Só filmes vencedores (`winner` igual a `yes`) entram no cálculo.
- O intervalo é calculado por produtor, entre vitórias consecutivas. Um filme com vários produtores conta para cada um.
- Em caso de empate, todos os intervalos empatados são listados.
- Sem nenhum intervalo calculável, a resposta é `{ "min": [], "max": [] }`.

## Endpoints

| Verbo | URL | Filtros |
|---|---|---|
| GET | `/producers/intervals` | |
| GET | `/producers` | `name`, `studioId` |
| GET | `/producers/{id}` | |
| GET | `/movies` | `title`, `year`, `winner`, `producerId`, `studioId` |
| GET | `/movies/{id}` | |
| GET | `/studios` | `name`, `producerId` |
| GET | `/studios/{id}` | |
| GET | `/docs` | Swagger UI |
| GET | `/openapi.json` | Especificação OpenAPI |

Somente `/producers/intervals` é exigido pelo desafio. Os demais foram incluídos por decisão, para consultar os dados carregados. As listas aceitam `page` e `limit` (padrão 20, máximo 100) e informam em `nextPage` o número da próxima página, ou `null` quando não há. As buscas por `title` e `name` ignoram maiúsculas, acentos e espaços repetidos. Parâmetros, respostas e erros estão em [`docs/api-contract.md`](docs/api-contract.md).

> A página `/docs` carrega a interface do Swagger UI de uma CDN (jsdelivr), então **precisa de acesso à internet**. A API, o `/openapi.json` e os testes funcionam sem internet.

## Limitações conhecidas

- **Nomes de produtores ambíguos.** Os nomes são separados por vírgula e pela palavra `and`. Um nome como `Sid and Marty Krofft and Jimmy Miller` vira três pessoas.
- **Grafias diferentes são produtores diferentes.** A comparação diferencia maiúsculas de minúsculas.
- **Busca por texto.** Letras sem decomposição Unicode, como `ł`, `ø`, `æ` e `ß`, não são convertidas para a versão sem sinal.
- **Método não suportado** em uma rota existente responde `404`, e não `405`.
- **`node:sqlite` experimental.** A API do módulo pode mudar em versões futuras do Node.
- **Adaptador próprio para o banco.** O Drizzle ORM não tem driver para `node:sqlite`, então há um pequeno adaptador, isolado em um único módulo. É um débito técnico assumido, com plano de saída em [`docs/discovery/stack.md`](docs/discovery/stack.md).

## Tecnologias e organização

Node.js 24, TypeScript, Hono, SQLite em memória (`node:sqlite`), Drizzle ORM, Zod com OpenAPI e Vitest.

```
src/
  server.ts   # inicialização
  app.ts      # cria a aplicação e carrega o CSV
  api/        # rotas, uma pasta por recurso
  shared/     # comum às rotas
  database/   # tabelas e DDL
  seed/       # leitura e carga do CSV
  libs/       # utilitários genéricos
test/         # testes de integração e CSVs de cada cenário
docs/         # enunciado, regras, contrato e decisões
```

## Documentação

| Arquivo | Conteúdo |
|---|---|
| [`docs/domain-rules.md`](docs/domain-rules.md) | Regras de negócio e leitura do CSV |
| [`docs/api-contract.md`](docs/api-contract.md) | Endpoints, respostas, erros e configuração |
| [`docs/database-schema.md`](docs/database-schema.md) | Tabelas e índices |
| [`docs/architecture.md`](docs/architecture.md) | Camadas e decisões de desenho |
| [`docs/test-scenarios.md`](docs/test-scenarios.md) | Cenários de teste |
| [`docs/discovery/stack.md`](docs/discovery/stack.md) | Escolha da stack e alternativas |

## Uso de IA

O projeto foi desenvolvido com um agente de IA. O registro do uso está em [`docs/AI-USAGE.md`](docs/AI-USAGE.md), e as instruções dadas ao agente, em [`AGENTS.md`](AGENTS.md).
