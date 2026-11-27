# Tasks: producer-intervals

| ID | Subtask | Status | Depende de | Etapa | Bloqueante |
|---|---|---|---|---|---|
| T0 | Spike: Drizzle + `sqlite-proxy` + `node:sqlite` (fora do repo) | done | - | 0 | sim |
| T1 | Setup do projeto conforme "Ferramentas do projeto" em `stack.md`: Hono, `vitest`, `engines >= 24`, scripts, `.gitignore` | done | T0 | 1 | sim |
| T10 | Fixtures e `expected.json` dos cenários de `docs/test-scenarios.md` | done | T1 | 2 | sim |
| T2 | Banco: adaptador em `libs/database`, schema e DDL das 5 tabelas em `database/` (com colunas de busca e índices) e `libs/text` | done | T1 | 2 | sim |
| T13 | Banco: conferir `docs/database-schema.md`, `schema.ts` e `ddl.ts` consistentes entre si | done | T2 | 3 | sim |
| T3 | `libs/csv` (genérico) e `seed/movielist.service.ts` (regras de entrada e mensagens de erro) | done | T2, T10 | 3 | sim |
| T4 | `createApp` assíncrono, `seed/load.service.ts` em transação com colunas de busca e ids, configuração, checagem do Node. Testes 13 a 16, 25 a 28, 31, 32 e 34 | done | T3, T13 | 4 | sim |
| T5 | Consulta (`LAG`), rota `GET /producers/intervals` documentada, erros `404` e `500`, verificação do `HEAD`. Testes 1 a 12, 17, 19 a 24, 29, 30, 33, 35 e 36 | done | T4 | 5 | sim |
| T6 | Swagger da rota exigida: `/openapi.json`, `/docs`, dados gerais, tag e verificação do uso de CDN. Teste 18 | done | T5 | 6 | sim |
| T12 | Cenários de filmes, produtores, estúdios, busca, parâmetros e Swagger: linhas em `docs/test-scenarios.md`, fixtures e `expected.json` à mão | done | T6 | 7 | sim |
| T15 | `shared/` (erro, hook de validação, paginação, id, `{ id, name }`) e domínio movies: lista, filtros, detalhe, documentação e testes | done | T12 | 8 | sim |
| T16 | Domínio producers: lista, filtros, detalhe, ordem das rotas, documentação e testes | done | T15 | 9 | sim |
| T17 | Domínio studios: lista, filtros, detalhe, documentação e testes | done | T15 | 9 | sim |
| T7 | Conferência final: matriz completa passando, cada cenário com o seu teste e OpenAPI igual ao contrato | done | T16, T17 | 10 | sim |
| T8 | README: requisitos, como rodar, como testar, limitações | done | T7 | 11 | sim |
| T9 | Atualizar comandos no `AGENTS.md` e fechar `docs/AI-USAGE.md` | done | T7 | 11 | sim |
| T11 | Publicar o código em um repositório git remoto (requisito 4.5) | blocked | T8, T9 | 12 | não |

## Verificação de cada subtask

- Os testes são escritos na mesma subtask da funcionalidade. Os `expected.json` vêm antes: na T10 para a rota exigida e na T12 para a ampliação.
- T1: instalação, checagem de tipos e execução do `vitest` sem erro.
- T10 e T12: arquivos conferidos contra os documentos permanentes, sem usar código da aplicação.
- T2 e T3: ainda não há como testá-las pela aplicação, e o projeto não tem testes unitários. São verificadas por checagem de tipos e um script temporário, fora do repositório. A cobertura de integração vem na T4 e na T5.
- T4 a T6 e T15 a T17: os testes de integração da subtask passam.
- T13: comparação do documento com os dois arquivos.
- T5 e T15 a T17: rota só vira `done` com a documentação exigida no contrato. Na T5, ela é conferida no Swagger durante a T6.
- T11: o usuário decide o serviço e a visibilidade. O push só acontece com autorização.

## Notas

- Portão de início: a seção "Decisões em aberto" do `plan.md` está vazia. T1 está liberada para começar.
- T11 está `blocked`: aguarda o usuário escolher o serviço e a visibilidade do repositório e autorizar o push. Ainda não há remote configurado.
- T0: validado em Node 24.21 (relações N:N, `LAG`, transação com rollback). Resultado registrado em `docs/discovery/stack.md`.
- T2 e T10 estão na mesma etapa porque não dependem uma da outra.
- Até a T6, o endpoint exigido fica pronto, testado e no Swagger. A ampliação começa na T12.
- T16 e T17 podem rodar em paralelo. As duas registram uma linha em `api/index.ts`, como a T15.
- Se o prazo apertar, o corte é de T12 e T15 a T17, e a T7 passa a depender só da T6.
- A antiga T14 (base comum) foi incorporada à T15.
