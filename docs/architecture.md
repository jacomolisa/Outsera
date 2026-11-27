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
  server.ts                  # entrypoint: lê config, chama createApp, listen
  app.ts                     # createApp({ csvPath }) -> Hono (testes usam app.request())
  config.ts                  # PORT, CSV_PATH (padrão: docs/challenge/Movielist.csv)
  libs/                      # infraestrutura, sem regra de negócio e sem HTTP
    database/
      sqlite-adapter.ts      # ÚNICO módulo que conhece o node:sqlite
      schema.ts              # tabelas Drizzle
      ddl.ts                 # CREATE TABLE (única fonte do DDL)
    csv/
      parse.ts               # CSV -> MovieRecord[] (puro: BOM, ';', winner, split de nomes)
  seed/
    load.ts                  # MovieRecord[] -> banco, em transação (une libs/csv e libs/database)
  shared/                    # erros e middlewares comuns (criar só quando houver o primeiro uso)
  api/                       # raiz da camada HTTP: onde as rotas começam
    index.ts                 # agrupador: monta cada módulo com app.route('/<recurso>', ...)
    openapi.ts               # /openapi.json e Swagger UI (/docs), agregando os módulos
    producers/               # módulo (feature): tudo de /producers junto
      producers.routes.ts    # exporta um Hono com GET /intervals (OpenAPI)
      producers.schemas.ts   # schemas Zod da resposta (rota e OpenAPI)
      intervals.service.ts   # consulta com LAG + escolha de min/max e empates
    movies/                  # futuro: GET /movies, GET /movies/:id
    studios/                 # futuro
test/
  fixtures/
    <cenario>/movielist.csv    # CSV do cenário
    <cenario>/expected.json    # resultado esperado, escrito à mão
  intervals.test.ts
```

## Dependências entre camadas

```
server -> app -> api/index -> api/<modulo> -> libs/database
                  app -> seed -> libs/csv, libs/database
```

- `libs/` não importa de `api/` nem de `seed/`.
- Módulos de `api/` não importam uns dos outros. O que for comum vai para `shared/`.
- `api/index.ts` só agrupa. Não tem regra de negócio.

## Fluxo

```
CSV --parse--> MovieRecord[] --load (transação)--> SQLite em memória
                                                        |
GET /producers/intervals --> consulta LAG --> min/max --> JSON
```

1. `createApp({ csvPath })` abre o banco em memória, cria o DDL, lê e carrega o CSV.
2. Só depois da carga a fábrica retorna o app. Se o CSV falhar, o processo cai com erro claro, em vez de responder vazio.
3. A rota consulta o banco e devolve o formato do enunciado.

## Decisões de desenho

| Tema | Decisão | Motivo |
|---|---|---|
| Fábrica `createApp` | Recebe `csvPath` e devolve o app já carregado | Cada teste usa um CSV diferente. Atende "outros CSVs" |
| Parser | Roda no startup, é puro e separado da carga | Aderente ao requisito 2.1 do enunciado. Fácil de testar pela API |
| Dados prontos em JSON | Usados só como `expected.json` nos testes, não como seed | Seed estático ignoraria os outros CSVs da avaliação |
| Cálculo | SQL, com `LAG(year) OVER (PARTITION BY producer ORDER BY year)` | Já validado no spike. Evita ordenar em TypeScript |
| Empates | `MIN` e `MAX` sobre a CTE e filtro por igualdade | Traz todos os produtores empatados |
| `libs/` | Infraestrutura genérica (`database`, `csv`), sem regra de negócio e sem HTTP | Isola o que pode ser trocado (ex.: `better-sqlite3`) e deixa claro o que é infraestrutura |
| `api/` | Raiz da camada HTTP, com um `index.ts` agrupador e uma pasta por recurso | Marca onde as rotas começam. Rota nova é módulo novo, e o agrupador só ganha uma linha |
| Módulo por recurso | `api/producers/` tem rotas, schemas e serviço juntos | Uma feature é uma pasta. Remover é apagar a pasta. Sem módulos vazios antes da hora |
| Serviço no módulo | `intervals.service.ts` com a consulta e a regra de min/max | A rota só chama o serviço. Repositório e serviço ficam fundidos, pois o SQL já faz o trabalho |
| Schema do banco | Centralizado em `libs/database` | As relações cruzam módulos (`movie_producer`). Separar por módulo geraria import circular |
| Subrotas | Cada módulo exporta um `Hono`, montado com `app.route()` | Recurso novo ou rota aninhada não mexe nos outros módulos. Versão (`/v1`) é um `app.route('/v1', api)` |
| Quando dividir | Um módulo só ganha `routes/`, `services/`, `schemas/` se passar de ~5 arquivos | Evita estrutura sem função |
| `seed/` | Liga `libs/csv` a `libs/database` | Evita que uma lib dependa da outra |
| Contrato | Schema Zod da resposta, usado na rota e no OpenAPI | Uma única fonte para validação e documentação |
| Consulta | Query builder do Drizzle (`$with`), não `db.all(sql)` | O SQL cru devolve arrays, não objetos |

## API

| Verbo | URL | Resposta |
|---|---|---|
| GET | `/producers/intervals` | `200` com `{ min: [], max: [] }`. Listas vazias quando não há vencedores |
| GET | `/docs` | Swagger UI |
| GET | `/openapi.json` | Especificação OpenAPI |
| qualquer | rota inexistente | `404` |

REST nível 2 de Richardson: verbos e status codes corretos, recursos em URLs, sem HATEOAS.

## Modelo de dados

```
movie(id, year, title, winner)
producer(id, name UNIQUE)
studio(id, name UNIQUE)
movie_producer(movie_id, producer_id)   -- N:N, PK composta
movie_studio(movie_id, studio_id)       -- N:N, PK composta
```

`studio` e `movie_studio` não são usados pelo endpoint. São o primeiro corte se o prazo apertar.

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
