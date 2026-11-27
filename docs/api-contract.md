# Contrato da API

Fonte da verdade dos endpoints, respostas e configuração. O OpenAPI gerado pela aplicação (`/openapi.json`) deve refletir este documento. As regras de cálculo estão em [`domain-rules.md`](domain-rules.md).

Nível 2 de Richardson: recursos em URLs, verbos HTTP e status codes corretos, sem HATEOAS. Todas as respostas são `application/json`, exceto o Swagger UI.

## Endpoints

| Verbo | URL | Descrição | Sucesso |
|---|---|---|---|
| GET | `/producers/intervals` | Produtores com o menor e o maior intervalo entre vitórias | `200` |
| GET | `/docs` | Swagger UI | `200` (HTML) |
| GET | `/openapi.json` | Especificação OpenAPI | `200` |

Sem autenticação, sem paginação, sem parâmetros de consulta.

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

## Erros

Formato único:

```json
{ "message": "texto legível" }
```

| Status | Quando |
|---|---|
| `404` | Qualquer rota ou método não registrado |
| `500` | Erro inesperado na consulta. A resposta não expõe stack trace |

Limitação aceita: um método não suportado em uma rota existente (ex.: `POST /producers/intervals`) responde `404` e não `405`, que é o padrão do Hono.

Erro de CSV não é uma resposta HTTP: a aplicação não sobe (ver `domain-rules.md`, "CSV inválido").

## Configuração

Variáveis de ambiente lidas por `src/config.ts`:

| Variável | Padrão | Descrição |
|---|---|---|
| `CSV_PATH` | `docs/challenge/Movielist.csv` | Caminho do CSV carregado no startup. Relativo ao diretório de execução |
| `PORT` | `3000` | Porta HTTP |

A função `createApp({ csvPath })` também aceita o caminho por parâmetro, para os testes carregarem fixtures diferentes sem alterar o ambiente. O parâmetro tem precedência sobre a variável.

## Ciclo de vida

1. O processo lê a configuração.
2. Cria o banco em memória, executa o DDL e carrega o CSV.
3. Só depois da carga a aplicação começa a aceitar requisições.
4. Se qualquer passo falhar, o processo termina com código diferente de zero e uma mensagem clara.
