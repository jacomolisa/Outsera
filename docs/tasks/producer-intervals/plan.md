# Plano: producer-intervals

## Objetivo

API REST que carrega `docs/challenge/Movielist.csv` em um SQLite em memória ao iniciar e expõe o produtor com maior e o com menor intervalo entre dois prêmios consecutivos (`min` e `max`). A avaliação usa outros CSVs, então nada pode depender dos dados atuais.

## Stack

Definida no Discovery, com comparação das alternativas, medições e débito técnico: [`docs/discovery/stack.md`](../../discovery/stack.md).

Resumo: Node >= 24, TypeScript, Hono, SQLite em memória via `node:sqlite` e Drizzle ORM com adaptador próprio.

## Modelo de dados

```
movie(id, year, title, winner)
producer(id, name UNIQUE)
studio(id, name UNIQUE)
movie_producer(movie_id, producer_id)   -- N:N, PK composta
movie_studio(movie_id, studio_id)       -- N:N, PK composta
```

Colunas, tipos, restrições, índices e diagrama: [`docs/database-schema.md`](../../database-schema.md).

`studio` e `movie_studio` não são usados pelo endpoint. Foram incluídos de propósito para demonstrar modelagem relacional e ficam fora do caminho crítico (ver "Escopo").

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
- D12: **Arquitetura:** camada HTTP em `src/api/` com `index.ts` agrupador e uma pasta por recurso (módulo), infraestrutura em `src/libs/`, carga em `src/seed/`. O parser do CSV roda no startup e os JSON de dados prontos servem só como `expected.json` dos testes. Detalhes em [`docs/architecture.md`](../../architecture.md).

## Escopo

- **Dentro:** carga do CSV, endpoint de intervalos, Swagger, testes de integração, README.
- **Fora do exigido, mas incluído por decisão (D4):** tabelas `studio` e `movie_studio`. Se o prazo apertar, são o primeiro corte e não bloqueiam nada.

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

- Divergência entre o schema TypeScript e o DDL (`CREATE TABLE`). Mitigação: um único lugar define o DDL e um teste de integração exercita as relações.
- O avaliador pode usar um Node mais antigo. Mitigação: `engines`, e o README destaca o requisito.
- Drizzle 0.x e adaptador próprio para `node:sqlite`: riscos e plano de saída em [`docs/discovery/stack.md`](../../discovery/stack.md).

## Decisões em aberto

Portão de início: nenhuma subtask pode virar `doing` até esta seção estar vazia.

Nenhuma.
