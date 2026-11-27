# Tasks: producer-intervals

| ID | Subtask | Status | Depende de | Etapa | Bloqueante |
|---|---|---|---|---|---|
| T0 | Spike: Drizzle + `sqlite-proxy` + `node:sqlite` (fora do repo) | done | - | 0 | sim |
| T1 | Setup do projeto: TypeScript, Hono, `vitest`, `engines >= 24`, scripts, `.gitignore` | todo | T0 | 1 | sim |
| T10 | Fixtures e `expected.json` de todos os cenários, a partir de `docs/test-scenarios.md` | todo | T1 | 2 | sim |
| T2 | Schema Drizzle + DDL das 5 tabelas e adaptador `node:sqlite` isolado em um módulo | todo | T1 | 2 | sim |
| T3 | Parser do CSV: `;`, BOM, cabeçalho estrito, `winner`, split de produtores e estúdios | todo | T10 | 3 | sim |
| T4 | `createApp` com carga do CSV em transação, `CSV_PATH`, checagem do Node. Testes 13 a 16, 25 e 26 | todo | T2, T3 | 4 | sim |
| T5 | Consulta (`LAG`), rota `GET /producers/intervals`, erros `404` e `500`. Testes 1 a 12, 17 e 19 a 24 | todo | T4 | 5 | sim |
| T6 | OpenAPI/Swagger da rota (`/docs`). Teste 18 | todo | T5 | 6 | sim |
| T7 | Conferência final: matriz completa passando e cada cenário com o seu teste | todo | T6 | 7 | sim |
| T8 | README: requisitos, como rodar, como testar, limitações | todo | T7 | 8 | sim |
| T9 | Atualizar comandos no `AGENTS.md` e fechar `docs/AI-USAGE.md` | todo | T7 | 8 | sim |
| T11 | Publicar o código em um repositório git remoto (requisito 4.5) | todo | T8, T9 | 9 | não |

## Verificação de cada subtask

- Os testes são escritos na mesma subtask da funcionalidade. Os `expected.json` vêm antes, na T10.
- T1: instalação, checagem de tipos e execução do `vitest` sem erro.
- T10: arquivos conferidos contra `docs/test-scenarios.md`, sem usar código da aplicação.
- T2 e T3: ainda não há como testá-las pela aplicação, e o projeto não tem testes unitários. São verificadas por checagem de tipos e um script temporário, fora do repositório. A cobertura de integração vem na T4 e na T5.
- T4 a T6: os testes de integração listados na subtask passam.
- T11: o usuário decide o serviço e a visibilidade. O push só acontece com autorização.

## Notas

- Portão de início: a seção "Decisões em aberto" do `plan.md` está vazia. T1 está liberada para começar.
- T0: validado em Node 24.21 (relações N:N, `LAG`, transação com rollback). Resultado registrado em `docs/discovery/stack.md`.
- T2 e T10 estão na mesma etapa porque não dependem uma da outra.
- O `studio`/`movie_studio` de T2 e T3 é o primeiro corte se o prazo apertar (D4 no `plan.md`).
