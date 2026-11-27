# Plano: ajustes antes da entrega

## Objetivo

Resolver os pontos de uma avaliação do projeto contra o enunciado, antes da entrega.

## Abordagem

- Incluir `nextPage` na descrição geral do OpenAPI, em `src/api/openapi.ts`, e fazer o cenário 54 conferir o envelope das listas. O texto está desatualizado em relação a `docs/api-contract.md`.
- Atualizar `docs/AI-USAGE.md`.
- Fazer o commit e levar a branch para a `main` com avanço direto (fast-forward), mantendo um commit por task.
- Sem mudança no banco.

## Decisões tomadas

1. **Variações de CSV:** o cabeçalho, o número de colunas, as aspas e a separação de nomes continuam como em `docs/domain-rules.md`.
2. **CI, Dockerfile e lint:** fora, porque o enunciado não os pede.
3. **Registro de prompts** (escolha do usuário): sem lista de prompts.
4. **Ajustes feitos pelo agente:** o usuário informou que revisou e aceita.
5. **Publicação** (escolha do usuário): não publicar agora. Continua pendente na T11 de `producer-intervals`, assim como o `git clone` no README.

## Decisões em aberto

Nenhuma.

## Riscos e casos de borda

- O teste do envelope deve partir dos campos dos schemas das listas, para um campo novo não ficar de fora da descrição.
