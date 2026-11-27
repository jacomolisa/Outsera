# Contrato da API

Fonte da verdade dos endpoints, respostas e configuração. O OpenAPI gerado pela aplicação (`/openapi.json`) deve refletir este documento. As regras de cálculo estão em [`domain-rules.md`](domain-rules.md).

Nível 2 de Richardson: recursos em URLs, verbos HTTP e status codes corretos, sem HATEOAS. Todas as respostas são `application/json`, exceto o Swagger UI.

## Endpoints

| Domínio | Verbo | URL | Descrição | Parâmetros de consulta | Status |
|---|---|---|---|---|---|
| producers | GET | `/producers/intervals` | Produtores com o menor e o maior intervalo entre vitórias (exigido pelo desafio) | nenhum | `200`, `500` |
| producers | GET | `/producers` | Lista de produtores | `name`, `studioId`, `page`, `limit` | `200`, `400`, `500` |
| producers | GET | `/producers/{id}` | Um produtor | nenhum | `200`, `400`, `404`, `500` |
| movies | GET | `/movies` | Lista de filmes | `title`, `year`, `winner`, `producerId`, `studioId`, `page`, `limit` | `200`, `400`, `500` |
| movies | GET | `/movies/{id}` | Um filme | nenhum | `200`, `400`, `404`, `500` |
| studios | GET | `/studios` | Lista de estúdios | `name`, `producerId`, `page`, `limit` | `200`, `400`, `500` |
| studios | GET | `/studios/{id}` | Um estúdio | nenhum | `200`, `400`, `404`, `500` |
| docs | GET | `/docs` | Swagger UI | nenhum | `200` (HTML) |
| docs | GET | `/openapi.json` | Especificação OpenAPI | nenhum | `200` |

Sem autenticação. Somente leitura: a base não muda depois do startup. Não há sub-rotas de relação (como `/producers/{id}/movies`): as relações são filtros das listas. Só `/producers/intervals` é exigido pelo enunciado.

### `GET /producers/intervals`

Resposta `200`:

```json
{
  "min": [
    { "producer": "Joel Silver", "interval": 1, "previousWin": 1990, "followingWin": 1991 }
  ],
  "max": [
    { "producer": "Matthew Vaughn", "interval": 13, "previousWin": 2002, "followingWin": 2015 }
  ]
}
```

| Campo | Tipo | Observação |
|---|---|---|
| `min` | array | Todos os intervalos de menor valor. Pode ser vazio |
| `max` | array | Todos os intervalos de maior valor. Pode ser vazio |
| `min[].producer` | string | |
| `min[].interval` | integer | `>= 0` |
| `min[].previousWin` | integer | Ano |
| `min[].followingWin` | integer | Ano, `>= previousWin` |

`max[]` tem os mesmos campos. Ordem das listas e regras de empate: ver `domain-rules.md`.

Sem nenhum intervalo calculável, a resposta continua sendo `200` com `{ "min": [], "max": [] }`. Não é erro e não é `404`: o recurso existe, só não há dados.

## Filmes, produtores e estúdios

### Representações

Filme, na lista e no detalhe:

```json
{
  "id": 1,
  "year": 1980,
  "title": "Can't Stop the Music",
  "winner": true,
  "producers": [{ "id": 1, "name": "Allan Carr" }],
  "studios": [{ "id": 1, "name": "Associated Film Distribution" }]
}
```

Produtor e estúdio, na lista e no detalhe: `{ "id": 1, "name": "Allan Carr" }`.

Envelope das listas, sem links (sem HATEOAS):

```json
{ "data": [], "page": 1, "limit": 20, "total": 0, "nextPage": null }
```

`total` é a quantidade de itens que atendem aos filtros, antes da paginação. `nextPage` é o número da próxima página (`page + 1`) quando `page * limit` é menor que `total`. Senão, é `null`: na última página, além do fim e com a lista vazia. É um número, e não um link: para buscar a próxima página, o cliente repete a requisição com os mesmos filtros e `limit`. Filme sem produtor ou sem estúdio traz lista vazia. Os ids seguem a carga do CSV e só são estáveis para o mesmo arquivo.

### Parâmetros

Um inteiro, aqui, é escrito só com dígitos (`0` a `9`) e vai até o maior inteiro seguro (9007199254740991). Sinal, ponto, expoente e espaços são inválidos.

| Parâmetro | Onde | Tipo | Regra |
|---|---|---|---|
| `{id}` | detalhes | inteiro >= 1 | |
| `page` | listas | inteiro >= 1 | padrão `1` |
| `limit` | listas | inteiro de 1 a 100 | padrão `20` |
| `title` | `/movies` | texto | trecho do título, busca normalizada |
| `name` | `/producers`, `/studios` | texto | trecho do nome, busca normalizada |
| `year` | `/movies` | inteiro >= 0 | ano exato |
| `winner` | `/movies` | `true` ou `false` | só esses dois textos |
| `producerId` | `/movies`, `/studios` | inteiro >= 1 | filmes do produtor, ou estúdios com ao menos um filme dele |
| `studioId` | `/movies`, `/producers` | inteiro >= 1 | filmes do estúdio, ou produtores com ao menos um filme dele |

- Filtros combinados usam **E**.
- `producerId` em `/studios` e `studioId` em `/producers` consideram todos os filmes, vencedores ou não.
- O filtro não corta a representação: um filme filtrado por `producerId` mantém todos os seus produtores e estúdios.
- A busca normalizada ignora caixa, acentos e espaços repetidos. Regras e ordem das listas em [`domain-rules.md`](domain-rules.md), "Consultas".

### Situações

| Situação | Resposta |
|---|---|
| Parâmetro fora do tipo ou da faixa da tabela acima, como `?year=`, `?page=1.5` ou um número grande demais | `400` |
| Parâmetro conhecido da rota repetido, como `?year=1980&year=1981` | `400` |
| `title` ou `name` vazio depois de normalizado | `400` |
| `{id}` válido, mas inexistente | `404` |
| Filtro sem resultado, inclusive `producerId` ou `studioId` inexistente | `200`, `data` vazio |
| Página além do fim | `200`, `data` vazio, `total` correto, `nextPage` `null` |
| Parâmetro de consulta desconhecido | ignorado |

## Documentação no Swagger

A documentação em `/docs` é um requisito: quem avalia deve conseguir entender e testar a API só por ela. Textos em português, identificadores em inglês.

| Item | Exigência |
|---|---|
| API | Título, versão e descrição geral (origem dos dados, somente leitura, paginação, formato de erro) |
| Agrupamento | Uma tag por domínio (`Producers`, `Movies`, `Studios`), com descrição |
| Operação | `summary` e `description`. A de intervalos explica o cálculo e os empates |
| Parâmetro | Descrição, tipo, restrições, valor padrão (quando houver) e exemplo. `title` e `name` explicam a busca normalizada |
| Filtros | Cada descrição diz como o filtro se combina e, em `producerId` e `studioId`, qual relação ele usa |
| Respostas | Todos os status da tabela "Endpoints", cada um com descrição, schema e exemplo, inclusive os de erro |
| Schemas | Nomeados e reutilizados (filme, produtor, estúdio, referência `{ id, name }`, intervalo, erro e as listas paginadas), com descrição em cada campo |

Rotas, validação e documentação saem dos mesmos schemas Zod.

## Erros

Formato único:

```json
{ "message": "texto legível" }
```

| Status | Quando |
|---|---|
| `400` | Parâmetro de caminho ou de consulta inválido, no mesmo formato de erro |
| `404` | Qualquer rota ou método não registrado, ou id inexistente |
| `500` | Erro inesperado na consulta. A resposta não expõe stack trace |

Exceção: `HEAD` é atendido pela rota `GET` correspondente, com o mesmo status e sem corpo. É o comportamento do Hono, e vale o `404` para rota inexistente.

Limitação aceita: um método não suportado em uma rota existente (ex.: `POST /producers/intervals`) responde `404` e não `405`, que é o padrão do Hono.

As mensagens são em português e contêm o trecho abaixo, que é o conferido pelos testes:

| Caso | Trecho da mensagem |
|---|---|
| `400` | `parâmetro inválido: <nome do parâmetro>` |
| `404` de id inexistente | `recurso não encontrado` |
| `404` de rota ou método | `rota não encontrada` |
| `500` | `erro interno` |

Erro de CSV não é uma resposta HTTP: a aplicação não sobe (ver `domain-rules.md`, "CSV inválido").

## Configuração

Variáveis de ambiente lidas por `src/config.ts`:

| Variável | Padrão | Descrição |
|---|---|---|
| `CSV_PATH` | `docs/challenge/Movielist.csv` | Caminho do CSV carregado no startup. Relativo ao diretório de execução |
| `PORT` | `3000` | Porta HTTP. Só dígitos, de 1 a 65535. Outro valor impede a inicialização, com uma mensagem que contém `PORT inválida` |

Variável vazia conta como ausente, e vale o padrão.

A função `createApp({ csvPath, database })` é assíncrona (`await createApp(...)`). Os dois parâmetros são opcionais:

- `csvPath`: caminho do CSV, para os testes carregarem fixtures diferentes sem alterar o ambiente. Tem precedência sobre a variável.
- `database`: conexão aberta pelo adaptador de `libs/database`. Sem ele, a função abre um banco em memória. Os testes o usam para provocar uma falha de banco.

## Ciclo de vida

1. O processo lê a configuração.
2. Cria o banco em memória, executa o DDL e carrega o CSV.
3. Só depois da carga a aplicação começa a aceitar requisições.
4. Se qualquer passo falhar, o processo termina com código diferente de zero e uma mensagem clara.
