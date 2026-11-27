# Schema do banco de dados

Documentação das tabelas do SQLite em memória. A definição no código fica em `src/database/schema.ts` (Drizzle) e o DDL em `src/database/ddl.ts`. Este documento é a referência: se o schema mudar, atualize os três.

Contexto: [`docs/architecture.md`](architecture.md) (onde cada arquivo fica) e [`docs/discovery/stack.md`](discovery/stack.md) (por que SQLite e Drizzle).

## Diagrama

```mermaid
erDiagram
    movie ||--o{ movie_producer : "tem"
    producer ||--o{ movie_producer : "participa"
    movie ||--o{ movie_studio : "tem"
    studio ||--o{ movie_studio : "participa"

    movie {
        integer id PK
        integer year
        text title
        text title_search
        integer winner
    }
    producer {
        integer id PK
        text name UK
        text name_search
    }
    studio {
        integer id PK
        text name UK
        text name_search
    }
    movie_producer {
        integer movie_id PK, FK
        integer producer_id PK, FK
    }
    movie_studio {
        integer movie_id PK, FK
        integer studio_id PK, FK
    }
```

Relações: filme e produtor são N:N, assim como filme e estúdio. Cada N:N usa uma tabela de junção com chave primária composta.

## Tabelas

### `movie`

Uma linha por linha do CSV.

| Coluna | Tipo | Restrições | Origem no CSV |
|---|---|---|---|
| `id` | INTEGER | PK, autoincremento | gerado |
| `year` | INTEGER | NOT NULL | coluna `year` |
| `title` | TEXT | NOT NULL | coluna `title` |
| `title_search` | TEXT | NOT NULL | `title` normalizado (ver "Colunas de busca") |
| `winner` | INTEGER | NOT NULL, DEFAULT 0, CHECK (`winner` IN (0, 1)) | coluna `winner`: `yes` (sem diferenciar caixa) vira 1. Vazio ou qualquer outro valor vira 0 |

Sem restrição de unicidade: o mesmo título pode aparecer em anos diferentes, e duas linhas iguais no CSV são dois registros.

### `producer`

| Coluna | Tipo | Restrições | Origem no CSV |
|---|---|---|---|
| `id` | INTEGER | PK, autoincremento | gerado |
| `name` | TEXT | NOT NULL, UNIQUE | coluna `producers`, separada conforme "Separação de produtores" em [`domain-rules.md`](domain-rules.md) |
| `name_search` | TEXT | NOT NULL | `name` normalizado |

A unicidade diferencia maiúsculas de minúsculas. Nomes escritos de forma diferente são produtores diferentes (limitação aceita, ver "Separação de produtores" em [`domain-rules.md`](domain-rules.md)).

### `studio`

| Coluna | Tipo | Restrições | Origem no CSV |
|---|---|---|---|
| `id` | INTEGER | PK, autoincremento | gerado |
| `name` | TEXT | NOT NULL, UNIQUE | coluna `studios`, separada por `,`, com espaços das pontas removidos e repetidos colapsados |
| `name_search` | TEXT | NOT NULL | `name` normalizado |

Fora do exigido pelo desafio, incluída por decisão de modelagem (D4 em [`stack.md`](discovery/stack.md)). É usada pelos endpoints de filmes, produtores e estúdios, e não pelo de intervalos.

### `movie_producer`

| Coluna | Tipo | Restrições |
|---|---|---|
| `movie_id` | INTEGER | NOT NULL, FK para `movie(id)` |
| `producer_id` | INTEGER | NOT NULL, FK para `producer(id)` |

PK composta (`movie_id`, `producer_id`). A chave composta impede o mesmo produtor duas vezes no mesmo filme. A inserção usa `onConflictDoNothing()`, então "A, A" na mesma linha não duplica.

### `movie_studio`

| Coluna | Tipo | Restrições |
|---|---|---|
| `movie_id` | INTEGER | NOT NULL, FK para `movie(id)` |
| `studio_id` | INTEGER | NOT NULL, FK para `studio(id)` |

PK composta (`movie_id`, `studio_id`). Fora do exigido, pelo mesmo motivo de `studio`.

## Índices

| Índice | Tabela | Colunas | Motivo |
|---|---|---|---|
| PK (implícito) | `movie_producer` | `movie_id`, `producer_id` | Busca dos produtores de um filme |
| `idx_movie_producer_producer` | `movie_producer` | `producer_id` | Busca dos filmes de um produtor, usada no `PARTITION BY` do cálculo de intervalos |
| PK (implícito) | `movie_studio` | `movie_id`, `studio_id` | Busca dos estúdios de um filme |
| `idx_movie_studio_studio` | `movie_studio` | `studio_id` | Busca dos filmes de um estúdio (filtro `studioId`) |
| `idx_movie_winner_year` | `movie` | `winner`, `year` | Filtro `winner = 1` e ordenação por ano |

Com ~200 linhas os índices não mudam o tempo de resposta. Ficam para que a consulta continue correta e rápida com CSVs maiores.

## Geração dos ids

Os ids começam em 1 e são atribuídos na carga, conforme "Ids" em [`domain-rules.md`](domain-rules.md).

## Colunas de busca

`movie.title_search`, `producer.name_search` e `studio.name_search` são preenchidas na carga, com a normalização de "Busca normalizada" em [`domain-rules.md`](domain-rules.md). São internas e não aparecem nas respostas.

- Sem `UNIQUE`: nomes diferentes podem ter o mesmo texto normalizado.
- A consulta usa `instr(coluna, termo) > 0`, em que `%` e `_` não têm significado especial.
- Sem índice: a busca por trecho percorre a tabela mesmo com índice.
- A normalização fica em TypeScript porque o `lower()` e o `LIKE` do SQLite, como testado, só ignoram caixa em ASCII e não ignoram acentos.

## Integridade

- As chaves estrangeiras precisam estar ativas na conexão. O adaptador do `node:sqlite` deve garantir isso (`PRAGMA foreign_keys = ON`).
- Não há `ON DELETE CASCADE`: a aplicação só insere dados, nunca remove.
- A carga inteira roda em uma transação. Se qualquer linha falhar, nada é gravado e a aplicação não sobe.
- Não há migrações. O banco nasce vazio a cada execução, e o DDL é executado no startup.

## Consulta de intervalos

O endpoint usa só `movie`, `producer` e `movie_producer`, filtrando `movie.winner = 1`. Para cada produtor, `LAG(year)` ordenado por ano dá a vitória anterior, e a diferença é o intervalo. O `studio` e o `movie_studio` não participam.

## Exemplo

Linha do CSV:

```
1986;Under the Cherry Moon;Warner Bros.;Bob Cavallo, Joe Ruffalo and Steve Fargnoli;yes
```

Resultado no banco:

| Tabela | Linhas |
|---|---|
| `movie` | 1 (`year` 1986, `winner` 1) |
| `studio` | `Warner Bros.` |
| `producer` | `Bob Cavallo`, `Joe Ruffalo`, `Steve Fargnoli` |
| `movie_studio` | 1 |
| `movie_producer` | 3 |
