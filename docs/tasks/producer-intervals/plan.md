# Plano: producer-intervals

## Objetivo

API REST que carrega `docs/challenge/Movielist.csv` em um SQLite em memória ao iniciar e expõe o produtor com maior e o com menor intervalo entre dois prêmios consecutivos (`min` e `max`). A avaliação usa outros CSVs, então nada pode depender dos dados atuais.

## Stack

Definida no Discovery, com comparação das alternativas, medições e débito técnico: [`docs/discovery/stack.md`](../../discovery/stack.md).

Resumo: Node >= 24, TypeScript, Hono, SQLite em memória via `node:sqlite` e Drizzle ORM com adaptador próprio.

## Modelo de dados

Cinco tabelas: `movie`, `producer`, `studio`, `movie_producer` e `movie_studio`. Colunas, tipos, restrições, índices e diagrama: [`docs/database-schema.md`](../../database-schema.md).

`studio` e `movie_studio` não entram no cálculo dos intervalos. Foram incluídos para demonstrar modelagem relacional e são usados pelos endpoints de leitura.

## Abordagem

1. Ler o CSV (`;` como separador), normalizar e persistir filmes, produtores, estúdios e as tabelas de junção em uma transação.
2. Calcular os intervalos por produtor sobre `movie.winner = 1`, com `LAG(year) OVER (PARTITION BY producer ORDER BY year)`.
3. Escolher o menor e o maior intervalo e devolver **todos** os empatados em `min` e `max`.
4. Expor `GET /producers/intervals` com o formato do enunciado.

## Decisões tomadas

- Stack (D1 a D6, incluindo o débito técnico do adaptador `node:sqlite`): ver [`docs/discovery/stack.md`](../../discovery/stack.md).
- D4: 5 tabelas, com `studio` e `movie_studio`, para demonstrar modelagem mesmo fora do escopo exigido.
- D16: **Cabeçalho estrito**, na ordem do enunciado. Qualquer diferença nas colunas derruba o startup.
- D17: **Testes junto de cada subtask**, com as fixtures antes do parser. T2 e T3 são verificadas por checagem de tipos e script temporário (ver `tasks.md`).
- D7: **Nomes ambíguos.** Split simples por `,` e pela palavra `and`, como no `AGENTS.md`. "Sid and Marty Krofft and Jimmy Miller" vira 3 pessoas. A limitação será documentada no README.
- D8: **Cálculo do intervalo em SQL**, com `LAG(year) OVER (PARTITION BY producer ORDER BY year)`, validado no spike.
- D9: **Runner de testes: `vitest`.** Só testes de integração, com `app.request()`.
- D10: **CSV configurável por variável de ambiente** (`CSV_PATH`, com o CSV do desafio como padrão). `createApp` também aceita `csvPath` como parâmetro, para os testes carregarem fixtures diferentes sem mexer no ambiente.
- D11: **Um commit por task**, com mensagem em português.
- D13: **Regras de domínio fechadas** em [`docs/domain-rules.md`](../../domain-rules.md): ordem das listas (`previousWin`, `followingWin`, `producer`), mesmo produtor com dois intervalos empatados aparece duas vezes, mesmo ano gera intervalo 0, e CSV malformado falha no startup. CSV vazio ou só com cabeçalho dá listas vazias.
- D14: **Contrato e configuração** em [`docs/api-contract.md`](../../api-contract.md): `PORT` padrão `3000`, erros no formato `{ "message": ... }`, `404` também para método não suportado.
- D15: **Cenários de teste** com resultados calculados à mão em [`docs/test-scenarios.md`](../../test-scenarios.md).
- D12: **Arquitetura:** camada HTTP em `src/api/` com `index.ts` agrupador e uma pasta por recurso (módulo), utilitários em `src/libs/`, carga em `src/seed/` (revisado por D19). O parser do CSV roda no startup e os JSON de dados prontos servem só como `expected.json` dos testes. Detalhes em [`docs/architecture.md`](../../architecture.md).

- D19: **`libs/` é só de utilitários.** Regra de negócio fica em serviço, que usa as libs. `libs/csv` separa linhas e colunas, e `seed/movielist.service.ts` aplica as regras. Pelo mesmo critério, `schema.ts` e `ddl.ts` ficam em `src/database/`.
- D20: **Ferramentas do setup:** ver "Ferramentas do projeto" em [`stack.md`](../../discovery/stack.md).
- D21: **Definições para os testes:** ids, trechos das mensagens, número da linha, `createApp` assíncrono e injeção de `database` para o `500`.
- D22: **Casos de entrada** (codificação, `year`, linhas em branco, aspas, parâmetros e configuração): em [`domain-rules.md`](../../domain-rules.md) e [`api-contract.md`](../../api-contract.md).
- D23: **Ordem das tarefas:** a rota exigida fica pronta, testada e no Swagger antes da ampliação.

## Ampliação: leitura de filmes, produtores e estúdios

Feita junto com o backend. Endpoints, filtros e Swagger em [`docs/api-contract.md`](../../api-contract.md), busca e ordem em [`docs/domain-rules.md`](../../domain-rules.md), colunas e índice em [`docs/database-schema.md`](../../database-schema.md).

- E1: desenvolvida junto, na mesma tarefa, depois da rota exigida (D23).
- E2: sem sub-rotas. As relações são filtros das listas.
- E3: paginação com `page` e `limit` (padrão 20, máximo 100).
- E4: busca por trecho, normalizada, com `title_search` e `name_search` preenchidas na carga.
- E5: índice `idx_movie_studio_studio`. Em Node 24.21, a busca por `studio_id` passou de `SCAN` para `SEARCH`.
- E6: nomes de estúdio com espaços repetidos colapsados.
- D18: Swagger completo, conforme o contrato. Cada rota é documentada na própria subtask.

## Escopo

- **Dentro:** carga do CSV, endpoint de intervalos, leitura de filmes, produtores e estúdios, Swagger, testes de integração, README.
- **Fora do exigido, mas incluído por decisão (D4, E1):** tabelas `studio` e `movie_studio` e os endpoints de leitura. Se o prazo apertar, o corte começa pelos endpoints de leitura (T12 e T15 a T17). `studio` não pode mais ser cortado sozinho, pois aparece na API.

## Casos de borda

- CSV sem vencedores: `min` e `max` vazios (`[]`), com status 200.
- Produtor com uma única vitória: não gera intervalo.
- Produtor com 3 ou mais vitórias: só intervalos adjacentes.
- Empates em `min` e/ou `max`: todos os produtores empatados entram.
- Duas vitórias do mesmo produtor no mesmo ano: intervalo 0, que vira o `min`.
- Mesmo produtor repetido na mesma linha: a PK composta e `onConflictDoNothing` evitam duplicar.
- Espaços extras e separadores `,` e ` and `.
- Valores de `winner` além de `yes` (vazio, caixa diferente): só `yes` conta, ignorando caixa.
- CSV com BOM, linhas em branco ou colunas faltando.

## Riscos

- A ampliação aumenta o código avaliado e não pode atrasar o endpoint exigido.
- Divergência entre o schema TypeScript e o DDL (`CREATE TABLE`). Mitigação: um único lugar define o DDL e um teste de integração exercita as relações.
- O avaliador pode usar um Node mais antigo. Mitigação: `engines`, e o README destaca o requisito.
- Drizzle 0.x e adaptador próprio para `node:sqlite`: riscos e plano de saída em [`docs/discovery/stack.md`](../../discovery/stack.md).

## A verificar na implementação

Não testado. Cada item tem uma subtask responsável.

- `HEAD` (T5): **verificado.** O Hono o atende pela rota `GET`. Registrado no contrato como exceção ao `404`, com o cenário 36.
- Swagger sem internet (T6): **verificado.** O `@hono/swagger-ui` carrega a interface da CDN jsdelivr. A versão da `swagger-ui-dist` foi fixada. Avisar no README (T8).

## Decisões em aberto

Portão de início: nenhuma subtask pode virar `doing` até esta seção estar vazia.

Nenhuma.
