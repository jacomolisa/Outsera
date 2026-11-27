# Arquitetura do backend

Visão da arquitetura da API de intervalos de prêmios. A stack e as alternativas estão em [`docs/discovery/stack.md`](discovery/stack.md). Documentos relacionados: [`domain-rules.md`](domain-rules.md) (regras de negócio), [`api-contract.md`](api-contract.md) (endpoints e configuração), [`database-schema.md`](database-schema.md) (tabelas) e [`test-scenarios.md`](test-scenarios.md) (testes).

## Princípios

- **Camadas simples, sem over-engineering.** O problema é pequeno (CSV com ~200 linhas). Cada módulo existe porque tem uma função clara.
- **Sem estado global.** A aplicação é criada por uma fábrica, e cada teste sobe a sua própria instância com o seu próprio CSV.
- **Nada fixo para os dados atuais.** A avaliação roda com outros CSVs, então o caminho do CSV é configurável e o cálculo não assume nada sobre os dados.
- **Débito isolado.** O adaptador do `node:sqlite` fica em um único módulo, para a troca por `better-sqlite3` mexer em um só lugar.

## Estrutura de pastas

```
src/
  server.ts                  # entrypoint: checa o Node, lê config, chama createApp, listen
  app.ts                     # await createApp({ csvPath, database }) (testes usam app.request())
  config.ts                  # PORT, CSV_PATH (padrão: docs/challenge/Movielist.csv)
  libs/                      # utilitários genéricos: sem regra de negócio, sem domínio e sem HTTP
    database/
      sqlite-adapter.ts      # ÚNICO módulo que conhece o node:sqlite: abre o banco e liga ao Drizzle
    csv/
      parse.ts               # texto -> linhas e colunas, com o número de cada linha
    text/
      normalize.ts           # funções de texto: colapsar espaços e normalizar para busca
  database/                  # definição do banco desta aplicação
    schema.ts                # tabelas Drizzle
    ddl.ts                   # CREATE TABLE (única fonte do DDL)
  seed/                      # carga do CSV, com as regras de entrada
    movielist.service.ts     # lê o arquivo, usa libs/csv e aplica as regras -> MovieRecord[]
    load.service.ts          # MovieRecord[] -> banco, em transação
  shared/                    # comum às rotas: erro, hook de validação, parâmetros, paginação, busca e { id, name }
  api/                       # raiz da camada HTTP: onde as rotas começam
    index.ts                 # agrupador: monta cada módulo com app.route('/<recurso>', ...)
    openapi.ts               # /openapi.json e Swagger UI (/docs), agregando os módulos
    producers/               # módulo (feature): tudo de /producers junto
      producers.routes.ts    # GET /intervals, GET / e GET /:id (OpenAPI), nesta ordem
      producers.schemas.ts   # schemas Zod (validação e OpenAPI)
      producers.service.ts   # lista, filtros e detalhe
      intervals.service.ts   # consulta com LAG + escolha de min/max e empates
    movies/                  # movies.routes.ts, movies.schemas.ts, movies.service.ts
    studios/                 # studios.routes.ts, studios.schemas.ts, studios.service.ts
test/
  fixtures/
    <cenario>/movielist.csv    # CSV do cenário
    <cenario>/expected.json    # resultado esperado, escrito à mão
  intervals.test.ts          # os demais testes seguem o mesmo padrão, um arquivo por domínio
```

## `libs/` e serviços

- **`libs/`** é uma biblioteca de utilitários. Uma função só entra ali se fizer sentido em outro projeto: não conhece filmes, produtores, colunas do CSV nem rotas.
- **Regra de negócio fica em serviço**, que usa `libs/` como ferramenta. Exemplo: `libs/csv` separa o texto em linhas e colunas. Cabeçalho estrito, quantidade de colunas, `year`, `winner` e separação de produtores e estúdios são do `seed/movielist.service.ts`.

| O que | Onde |
|---|---|
| Quebrar linhas (`\n`, `\r\n`), remover BOM, ignorar linhas em branco, separar por um delimitador informado, numerar linhas | `libs/csv` |
| Colapsar espaços, remover acentos, normalizar para busca | `libs/text` |
| Abrir o SQLite, ativar chaves estrangeiras, adaptar ao Drizzle | `libs/database` |
| Ler como UTF-8 e traduzir falhas em mensagens de CSV inválido; regras das colunas | `seed/movielist.service.ts` |
| Tabelas e DDL | `database/` |
| Cálculo, filtros e ordem | serviços de `api/<modulo>/` |

## Dependências entre camadas

```
server -> config, app
app    -> api/index, seed, database, libs
api/index -> api/<modulo> -> shared, database, libs
shared -> libs
seed   -> database, libs
```

- `libs/` não importa nada de fora dela.
- `database/` não importa de `api/`, `seed/` nem `shared/`.
- Módulos de `api/` não importam uns dos outros. O que for comum vai para `shared/`.
- `api/index.ts` só agrupa. Não tem regra de negócio.

## Fluxo

```
CSV --libs/csv--> linhas --movielist.service--> MovieRecord[] --load.service (transação)--> SQLite em memória
                                                                                                    |
GET /producers/intervals --> consulta LAG --> min/max --> JSON
```

1. `await createApp({ csvPath, database })` abre o banco em memória (ou usa o recebido), cria o DDL, lê e carrega o CSV.
2. Só depois da carga a promessa entrega o app. Se o CSV falhar, o processo cai com erro claro, em vez de responder vazio.
3. A rota consulta o banco e devolve o formato do enunciado.

## Decisões de desenho

| Tema | Decisão | Motivo |
|---|---|---|
| Fábrica `createApp` | Assíncrona. Recebe `csvPath` e, opcionalmente, `database`, e entrega o app já carregado | Cada teste usa um CSV diferente. Atende "outros CSVs" |
| Leitura do CSV | Roda no startup. Utilitário genérico em `libs/csv`, regras no serviço de `seed/`, separados da gravação | Aderente ao requisito 2.1 do enunciado. Fácil de testar pela API |
| Dados prontos em JSON | Usados só como `expected.json` nos testes, não como seed | Seed estático ignoraria os outros CSVs da avaliação |
| Cálculo | SQL, com `LAG(year) OVER (PARTITION BY producer ORDER BY year)` | Já validado no spike. Evita ordenar em TypeScript |
| Empates | `MIN` e `MAX` sobre a CTE e filtro por igualdade | Traz todos os produtores empatados |
| `libs/` | Somente utilitários genéricos, sem regra de negócio, domínio ou HTTP | A regra fica visível nos serviços, e o que pode ser trocado (ex.: `better-sqlite3`) fica isolado |
| `api/` | Raiz da camada HTTP, com um `index.ts` agrupador e uma pasta por recurso | Marca onde as rotas começam. Rota nova é módulo novo, e o agrupador só ganha uma linha |
| Módulo por recurso | `api/producers/` tem rotas, schemas e serviço juntos | Uma feature é uma pasta. Remover é apagar a pasta. Sem módulos vazios antes da hora |
| Serviço no módulo | `intervals.service.ts` com a consulta e a regra de min/max | A rota só chama o serviço. Repositório e serviço ficam fundidos, pois o SQL já faz o trabalho |
| Schema do banco | Centralizado em `database/`, fora de `libs/` por ser do domínio | As relações cruzam módulos (`movie_producer`). Separar por módulo geraria import circular |
| Montagem dos módulos | Cada módulo exporta um `Hono`, montado com `app.route()` | Recurso novo não mexe nos outros módulos. Versão (`/v1`) é um `app.route('/v1', api)` |
| Quando dividir | Um módulo só ganha `routes/`, `services/`, `schemas/` se passar de ~5 arquivos | Evita estrutura sem função |
| `seed/` | Aplica as regras de entrada e grava no banco | Concentra a carga e evita regra dentro de `libs/` |
| Relações | Filtros nas listas, sem sub-rotas | Cada formato de resposta fica em um só domínio |
| Rota estática | `/producers/intervals` registrada antes de `/producers/{id}` | Senão `intervals` é tratado como id |
| Filtro booleano | `winner` aceita só os textos `true` e `false` | `z.coerce.boolean` transforma `"false"` em `true` |
| Erro de validação | Hook em cada instância que valida | O erro padrão do `@hono/zod-openapi` não segue `{ "message" }` |
| Paginação de filmes | Paginar os filmes e depois buscar as relações em lote | Um `JOIN` direto quebra `limit` e `total`, e uma consulta por filme é desperdício |
| Falha de banco em teste | O teste passa `database` a `createApp` e fecha a conexão depois da carga | Provoca um `500` real, sem mock e sem o teste importar o `node:sqlite` |
| Contrato | Schema Zod da resposta, usado na rota e no OpenAPI | Uma única fonte para validação e documentação |
| Consulta | Query builder do Drizzle (`$with`), não `db.all(sql)` | O SQL cru devolve arrays, não objetos |

## API e modelo de dados

Endpoints, parâmetros, respostas e requisitos do Swagger em [`api-contract.md`](api-contract.md). Tabelas e índices em [`database-schema.md`](database-schema.md).

## Tratamento de erros

- CSV inexistente, ilegível ou com cabeçalho diferente do esperado: falha no startup com mensagem clara. Todos os casos estão em [`domain-rules.md`](domain-rules.md), "CSV inválido".
- Linhas em branco são ignoradas. BOM é removido.
- Node < 24: checagem de versão no startup com mensagem clara, pois o projeto não suporta versões anteriores (ver [`discovery/stack.md`](discovery/stack.md)). O `server.ts` faz a checagem e só depois carrega a aplicação com `import()` dinâmico. Um `import` estático que chegue ao `node:sqlite` é resolvido antes e poderia falhar sem a mensagem.
- Respostas `404` e `500` no formato `{ "message" }`: definir `app.notFound` e `app.onError`, porque o padrão do Hono é texto puro.

## Estratégia de testes

Somente testes de integração, com `vitest` e `app.request()`, sem abrir porta. Cada cenário tem um CSV e um `expected.json`, e o teste confere a resposta da API contra o esperado.

A matriz completa de cenários, com os resultados esperados calculados à mão, está em [`test-scenarios.md`](test-scenarios.md).

## Limitações conhecidas

- **Nomes ambíguos.** O split é simples (vírgula e a palavra `and`). Um nome como "Sid and Marty Krofft and Jimmy Miller" vira 3 pessoas. A limitação está aceita e deve constar no README.
- **Node >= 24 obrigatório.** O `node:sqlite` ainda é experimental e a API pode mudar.
- **Banco síncrono e de conexão única.** O `async` do `sqlite-proxy` é só formalidade, o que é aceitável para um banco em memória e um processo.
