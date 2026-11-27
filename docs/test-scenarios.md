# Cenários de teste

Matriz dos testes de integração. Cada cenário tem um CSV e um resultado esperado **calculado à mão** a partir de [`domain-rules.md`](domain-rules.md), nunca gerado pelo código da aplicação. Isso evita que o teste e a implementação errem juntos.

Somente testes de integração, com `vitest` e `app.request()`, sem abrir porta. Cada teste cria o seu app com `await createApp({ csvPath })`. A exceção é o cenário 34, que executa o `server.ts` em outro processo.

## Convenção de arquivos

```
test/fixtures/<cenario>/movielist.csv
test/fixtures/<cenario>/expected.json     # resposta esperada, ou { "error": "<trecho da mensagem>" } para falha de startup
```

O trecho da mensagem de cada falha está em [`domain-rules.md`](domain-rules.md), "CSV inválido". Quando o cenário indica a linha, o trecho inclui o número.

O cenário `challenge` usa direto `docs/challenge/Movielist.csv` e tem só o `expected.json`.

Nos exemplos abaixo, `min` e `max` seguem a ordem definida em `domain-rules.md`.

## Matriz

| # | Cenário | O que prova | Resultado esperado |
|---|---|---|---|
| 1 | `challenge` | CSV real do desafio | `min`: Joel Silver 1990→1991 (1). `max`: Matthew Vaughn 2002→2015 (13) |
| 2 | `empty-file` | Arquivo com zero bytes | `200`, `min` e `max` vazios |
| 3 | `header-only` | Só o cabeçalho | `200`, `min` e `max` vazios |
| 4 | `no-winners` | Nenhum `yes` | `200`, `min` e `max` vazios |
| 5 | `single-wins` | Cada produtor com uma vitória | `200`, `min` e `max` vazios |
| 6 | `ties` | Empate em `min` e em `max` | Ver abaixo |
| 7 | `three-wins` | Só intervalos adjacentes | Ver abaixo |
| 8 | `repeated-interval` | Mesmo produtor com dois intervalos empatados | Ver abaixo |
| 9 | `same-year` | Duas vitórias no mesmo ano | Ver abaixo |
| 10 | `multiple-producers` | `,` e ` and ` na mesma linha | Ver abaixo |
| 11 | `nominees-ignored` | Indicações não contam | Ver abaixo |
| 12 | `format-robustness` | BOM, CRLF, linha em branco, `YES`, espaços (inclusive no cabeçalho) | Ver abaixo |
| 13 | `malformed-columns` | Linha com 4 colunas, na linha 2 | Falha no startup: `linha 2: esperadas 5 colunas` |
| 14 | `malformed-year` | `year` igual a `abc`, na linha 2 | Falha no startup: `linha 2: year inválido` |
| 15 | `missing-header-column` | Cabeçalho sem `winner` | Falha no startup: `cabeçalho inválido` |
| 16 | (sem fixture) | `csvPath` inexistente | Falha no startup: `não foi possível ler o arquivo CSV` |
| 17 | (sem fixture) | Rota inexistente e `POST` em `/producers/intervals` | `404` com `message` contendo `rota não encontrada` |
| 18 | (sem fixture) | `GET /openapi.json` e `GET /docs` | `200`, e o OpenAPI descreve `/producers/intervals` |
| 19 | `oxford-comma` | `, and`, `,and` e nomes que contêm `and` | Ver abaixo |
| 20 | `names-dedup-case` | Nome repetido na linha e diferença de caixa | Ver abaixo |
| 21 | `winner-values` | Só `yes` é vencedor | Ver abaixo |
| 22 | `empty-producers` | Vencedor sem produtor | Ver abaixo |
| 23 | `name-order` | Desempate por nome em comparação simples | Ver abaixo |
| 24 | (usa `ties` e `three-wins`) | `CSV_PATH` é lida, e o parâmetro `csvPath` tem precedência | Com `CSV_PATH` em `ties`, `createApp()` responde o esperado de `ties`. Com `csvPath` em `three-wins`, o de `three-wins` |
| 25 | `header-wrong-order` | Cabeçalho com `title;year` trocados | Falha no startup: `cabeçalho inválido` |
| 26 | `header-extra-column` | Cabeçalho e linhas com uma sexta coluna | Falha no startup: `cabeçalho inválido` |
| 27 | `invalid-encoding` | Arquivo em Latin-1, com `é` em um nome | Falha no startup: `o arquivo CSV não está em UTF-8` |
| 28 | `year-empty`, `year-negative`, `year-decimal`, `year-exponent`, `year-unsafe` | `year` vazio, `-1990`, `1990.0`, `1e3` e `9007199254740992`, cada um na linha 2 de um arquivo | Cada um falha no startup: `linha 2: year inválido` |
| 29 | `blank-lines-and-quotes` | Linhas em branco antes do cabeçalho e no meio, `title` vazio e aspas | Ver abaixo |
| 30 | `only-blank-lines` | Arquivo só com linhas em branco e com espaços | `200`, `min` e `max` vazios |
| 31 | `empty-fields-line` | Linha `;;;;` na linha 2 | Falha no startup: `linha 2: year inválido` |
| 32 | `line-number-with-blanks` | Linha 1 em branco, cabeçalho na 2, linha válida na 3, em branco na 4 e linha com 4 colunas na 5 | Falha no startup: `linha 5: esperadas 5 colunas` |
| 33 | (usa `challenge`) | Falha de banco: `database` passado a `createApp` e fechado depois da carga | `500` com `message` contendo `erro interno`, sem stack trace no corpo |
| 34 | (sem fixture) | `server.ts` com `PORT=abc`, `PORT=0` e `PORT=70000` | O processo termina com código diferente de zero: `PORT inválida` |
| 35 | (usa `challenge`) | `CSV_PATH` vazia | Mesmo resultado do cenário 1 |
| 36 | (usa `challenge`) | `HEAD /producers/intervals` é atendido pela rota `GET` | `200`, sem corpo |
| 37 | `catalog` | `GET /movies`: representação, envelope, ordem (`year`, `title`, `id`) e ids da carga | Todos os filmes de `movies`, `page` 1, `limit` 20, `total` 6 |
| 38 | `catalog` | `GET /movies/{id}`, inclusive sem produtor e sem estúdio | O item de `movies` com o id |
| 39 | `catalog` | Filtros de `/movies`, sozinhos e combinados, sem cortar a representação | `movieQueries.filters`. Sem resultado: `200`, `data` vazio |
| 40 | `catalog` | Busca por `title`: caixa, acentos, espaços, `%` e `_` como texto comum | `movieQueries.search` |
| 41 | `catalog` | Paginação: páginas em sequência, `limit` 100, página além do fim e `page` no maior inteiro seguro | Fatias da lista ordenada, relações completas e `total` 6 |
| 42 | `catalog` | `/movies` com parâmetro fora do tipo ou da faixa, ou `title` vazio depois de normalizado | `400` com `parâmetro inválido: <nome>` |
| 43 | `catalog` | Parâmetro conhecido repetido nas três listas, e parâmetro desconhecido | `400` para o repetido. O desconhecido é ignorado |
| 44 | `catalog` | `{id}` inválido e `{id}` inexistente nos três detalhes | `400` com `parâmetro inválido: id` e `404` com `recurso não encontrado` |
| 45 | `catalog` | `GET /producers` e `GET /producers/{id}`: ordem em comparação simples e paginação | `producers` |
| 46 | `catalog` | Filtros `name` e `studioId` de `/producers` | `producerQueries` |
| 47 | `catalog` | `/producers/intervals` não é tratado como id | `200` com `min` e `max` |
| 48 | `catalog` | `/producers` com parâmetro inválido | `400` com `parâmetro inválido: <nome>` |
| 49 | `catalog` | `GET /studios` e `GET /studios/{id}`: nomes com espaços colapsados, ordem e paginação | `studios` |
| 50 | `catalog` | Filtros `name` e `producerId` de `/studios` | `studioQueries` |
| 51 | `catalog` | `/studios` com parâmetro inválido | `400` com `parâmetro inválido: <nome>` |
| 52 | (usa `catalog`) | Falha de banco nas listas e nos detalhes | `500` com `erro interno` |
| 53 | (usa `empty-file`) | Listas com a base vazia | `200`, `data` vazio, `total` 0 e `nextPage` `null` |
| 54 | (sem fixture) | O OpenAPI cumpre "Endpoints" e "Documentação no Swagger" do contrato | Rotas, parâmetros, status, tags, descrições, exemplos e schemas nomeados |
| 55 | `catalog` | `nextPage` nas três listas: página intermediária, última (cheia ou não), única, além do fim e filtro sem resultado | `page + 1` quando há mais itens. Senão, `null` |

Os cenários 2 a 5 usam o mesmo formato de resposta, `{ "min": [], "max": [] }`.

## Cenário `catalog`

Usado pela leitura de filmes, produtores e estúdios (cenários 37 a 52). O CSV reúne: título e ano repetidos, maiúsculas antes de minúsculas e `É` depois de `Z`, nomes que diferem só na caixa, estúdios com espaços repetidos, filme sem produtor, filme sem estúdio, e títulos com acento, `%`, `_` e espaços repetidos no meio.

O `expected.json` deste cenário tem as listas completas, já ordenadas (`movies`, `producers`, `studios`), e as consultas com os ids esperados, na ordem (`movieQueries`, `producerQueries`, `studioQueries`). `total` é a quantidade de ids.

## Cenários calculados

Em todos, `studios` pode ser qualquer texto fixo.

### 6. `ties`

```csv
year;title;studios;producers;winner
1980;Film A;S;P;yes
1985;Film B;S;Q;yes
2000;Film C;S;X;yes
2000;Film D;S;P;yes
2001;Film E;S;X;yes
2005;Film F;S;Q;yes
2010;Film G;S;Y;yes
2011;Film H;S;Y;yes
```

Intervalos: P 20 (1980→2000), Q 20 (1985→2005), X 1 (2000→2001), Y 1 (2010→2011).

```json
{
  "min": [
    { "producer": "X", "interval": 1, "previousWin": 2000, "followingWin": 2001 },
    { "producer": "Y", "interval": 1, "previousWin": 2010, "followingWin": 2011 }
  ],
  "max": [
    { "producer": "P", "interval": 20, "previousWin": 1980, "followingWin": 2000 },
    { "producer": "Q", "interval": 20, "previousWin": 1985, "followingWin": 2005 }
  ]
}
```

### 7. `three-wins`

```csv
year;title;studios;producers;winner
1990;Film A;S;R;yes
1995;Film B;S;R;yes
2005;Film C;S;R;yes
2000;Film D;S;T;yes
2003;Film E;S;T;yes
```

R gera 5 (1990→1995) e 10 (1995→2005). O valor 15 (1990→2005) **não** pode aparecer. T gera 3.

```json
{
  "min": [{ "producer": "T", "interval": 3, "previousWin": 2000, "followingWin": 2003 }],
  "max": [{ "producer": "R", "interval": 10, "previousWin": 1995, "followingWin": 2005 }]
}
```

### 8. `repeated-interval`

```csv
year;title;studios;producers;winner
2000;Film A;S;T;yes
2005;Film B;S;T;yes
2010;Film C;S;T;yes
1990;Film D;S;U;yes
2020;Film E;S;U;yes
```

T gera 5 e 5. U gera 30. T aparece duas vezes em `min`.

```json
{
  "min": [
    { "producer": "T", "interval": 5, "previousWin": 2000, "followingWin": 2005 },
    { "producer": "T", "interval": 5, "previousWin": 2005, "followingWin": 2010 }
  ],
  "max": [{ "producer": "U", "interval": 30, "previousWin": 1990, "followingWin": 2020 }]
}
```

### 9. `same-year`

```csv
year;title;studios;producers;winner
2000;Film A;S;W;yes
2000;Film B;S;W;yes
1990;Film C;S;V;yes
1995;Film D;S;V;yes
```

W gera 0 (2000→2000). V gera 5.

```json
{
  "min": [{ "producer": "W", "interval": 0, "previousWin": 2000, "followingWin": 2000 }],
  "max": [{ "producer": "V", "interval": 5, "previousWin": 1990, "followingWin": 1995 }]
}
```

### 10. `multiple-producers`

```csv
year;title;studios;producers;winner
1990;Film A;S;Ann, Bob and Cid;yes
1992;Film B;S;Bob;yes
1999;Film C;S;Ann and Cid;yes
```

Ann 9 (1990→1999), Bob 2 (1990→1992), Cid 9 (1990→1999). Empate em `max`: mesmo `previousWin` e `followingWin`, então desempata por nome.

```json
{
  "min": [{ "producer": "Bob", "interval": 2, "previousWin": 1990, "followingWin": 1992 }],
  "max": [
    { "producer": "Ann", "interval": 9, "previousWin": 1990, "followingWin": 1999 },
    { "producer": "Cid", "interval": 9, "previousWin": 1990, "followingWin": 1999 }
  ]
}
```

### 11. `nominees-ignored`

```csv
year;title;studios;producers;winner
1990;Film A;S;P;
2000;Film B;S;P;yes
2005;Film C;S;P;
2010;Film D;S;P;yes
```

Só 2000 e 2010 contam. Intervalo 10, e não 5. Como é o único intervalo, aparece em `min` e em `max`.

```json
{
  "min": [{ "producer": "P", "interval": 10, "previousWin": 2000, "followingWin": 2010 }],
  "max": [{ "producer": "P", "interval": 10, "previousWin": 2000, "followingWin": 2010 }]
}
```

### 12. `format-robustness`

Arquivo com BOM, finais de linha `\r\n`, uma linha em branco, `YES` em maiúsculas, `yes` com espaços e nomes com espaços extras (`·` representa um espaço):

```csv
year;·title·;studios;producers;winner·
1990;Film A;S;··Ann··;YES

2000;Film B;S;Ann·and··Bob;·yes·
```

Ann gera 10. Bob tem uma vitória.

```json
{
  "min": [{ "producer": "Ann", "interval": 10, "previousWin": 1990, "followingWin": 2000 }],
  "max": [{ "producer": "Ann", "interval": 10, "previousWin": 1990, "followingWin": 2000 }]
}
```

Ao criar o arquivo, os `·` devem virar espaços reais.

### 19. `oxford-comma`

```csv
year;title;studios;producers;winner
1990;Film A;S;Ann, Bob, and Cid;yes
1993;Film B;S;Cid;yes
2001;Film C;S;Bob,and Ann;yes
2002;Film D;S;Anderson and Andy;yes
2010;Film E;S;Anderson;yes
```

Ann 11 e Bob 11 (1990→2001), Cid 3 (1990→1993), Anderson 8 (2002→2010). Andy tem uma vitória.

```json
{
  "min": [{ "producer": "Cid", "interval": 3, "previousWin": 1990, "followingWin": 1993 }],
  "max": [
    { "producer": "Ann", "interval": 11, "previousWin": 1990, "followingWin": 2001 },
    { "producer": "Bob", "interval": 11, "previousWin": 1990, "followingWin": 2001 }
  ]
}
```

### 20. `names-dedup-case`

```csv
year;title;studios;producers;winner
1990;Film A;S;Ann, Ann;yes
1995;Film B;S;ann;yes
2000;Film C;S;Ann;yes
2004;Film D;S;ann;yes
```

Ann 10 (1990→2000) e ann 9 (1995→2004). A repetição em 1990 não gera intervalo 0.

```json
{
  "min": [{ "producer": "ann", "interval": 9, "previousWin": 1995, "followingWin": 2004 }],
  "max": [{ "producer": "Ann", "interval": 10, "previousWin": 1990, "followingWin": 2000 }]
}
```

### 21. `winner-values`

```csv
year;title;studios;producers;winner
1990;Film A;S;P;yes
1991;Film B;S;P;no
1992;Film C;S;P;true
1993;Film D;S;P;1
1994;Film E;S;P;y
2000;Film F;S;P;Yes
```

Só 1990 e 2000 contam.

```json
{
  "min": [{ "producer": "P", "interval": 10, "previousWin": 1990, "followingWin": 2000 }],
  "max": [{ "producer": "P", "interval": 10, "previousWin": 1990, "followingWin": 2000 }]
}
```

### 22. `empty-producers`

```csv
year;title;studios;producers;winner
1990;Film A;S;;yes
1991;Film B;S; , ;yes
2000;Film C;S;P;yes
2006;Film D;S;P;yes
```

As duas primeiras linhas não geram produtor, nem um produtor de nome vazio.

```json
{
  "min": [{ "producer": "P", "interval": 6, "previousWin": 2000, "followingWin": 2006 }],
  "max": [{ "producer": "P", "interval": 6, "previousWin": 2000, "followingWin": 2006 }]
}
```

### 23. `name-order`

```csv
year;title;studios;producers;winner
1990;Film A;S;ann and Zed;yes
1995;Film B;S;ann and Zed;yes
```

Os dois têm o mesmo intervalo e os mesmos anos. Na comparação simples, maiúsculas vêm antes: `Zed`, depois `ann`.

```json
{
  "min": [
    { "producer": "Zed", "interval": 5, "previousWin": 1990, "followingWin": 1995 },
    { "producer": "ann", "interval": 5, "previousWin": 1990, "followingWin": 1995 }
  ],
  "max": [
    { "producer": "Zed", "interval": 5, "previousWin": 1990, "followingWin": 1995 },
    { "producer": "ann", "interval": 5, "previousWin": 1990, "followingWin": 1995 }
  ]
}
```

### 29. `blank-lines-and-quotes`

A primeira linha é vazia, a segunda tem só espaços (`·` representa um espaço), e há outra linha só com espaços entre os dados:

```csv

···
year;title;studios;producers;winner
1990;;S;P;yes
··
2000;"Film B";S;P;yes
```

P gera 10.

```json
{
  "min": [{ "producer": "P", "interval": 10, "previousWin": 1990, "followingWin": 2000 }],
  "max": [{ "producer": "P", "interval": 10, "previousWin": 1990, "followingWin": 2000 }]
}
```

## Critério de pronto

Todos os cenários passando, com o `expected.json` escrito antes da implementação da regra correspondente. Um cenário novo exige uma linha nesta matriz.
