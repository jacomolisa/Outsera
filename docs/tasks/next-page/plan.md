# Plano: informar a próxima página nas listas

## Objetivo

As listas paginadas (`/movies`, `/producers` e `/studios`) passam a informar a próxima página.

## Abordagem

- Novo campo `nextPage` no envelope das listas, ao lado de `data`, `page`, `limit` e `total`.
- Cálculo em um único lugar, em `src/shared/pagination.ts`, a partir de `page`, `limit` e `total`. Não exige consulta nova.
- Atualizar `docs/api-contract.md` e `docs/test-scenarios.md` antes do código.
- Sem mudança no banco. `/producers/intervals` não muda.

## Decisões tomadas

1. **Formato de `nextPage`** (escolha do usuário): número da próxima página, ou `null` quando não houver. A URL foi descartada, porque o contrato diz "sem HATEOAS".

## Decisões em aberto

Nenhuma.

## Riscos e casos de borda

- Última página, mesmo cheia (`total` múltiplo de `limit`): não há próxima.
- Página além do fim: não há próxima.
- Lista vazia: não há próxima.
- Os testes que comparam o envelope inteiro precisam incluir o campo novo.
