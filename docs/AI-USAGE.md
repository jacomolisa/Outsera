# Uso de IA neste projeto

Registro curado de como a IA foi usada. Não é uma transcrição das conversas.

## Ferramenta

- Claude Code (extensão VS Code), modelo Claude Sonnet 5.5.
- Instruções do agente em `AGENTS.md`. O `CLAUDE.md` apenas o importa.

## Fluxo de trabalho

1. Análise do enunciado e esclarecimento dos requisitos.
2. Definição de como registrar o uso de IA (este documento).
3. Planejamento em `docs/tasks/<slug>/` (`plan.md` + `tasks.md`).
4. Implementação.
5. Testes de integração e validação manual dos resultados contra o CSV.
6. Revisão final.

## Decisões e correções

Registre aqui onde houve discordância, correção ou escolha própria.

| Etapa | Sugestão da IA | O que foi decidido | Motivo |
|---|---|---|---|
| Registro de IA | Combinar documento curado, commits e config do agente | `AI-USAGE.md` + `AGENTS.md`/`CLAUDE.md`, sem transcrição bruta | Transcrição é ruidosa e pode expor dados pessoais |
| Documentação | Enxuta: sem `docs/tasks/` nem skills, só `AI-USAGE.md` | Manter `docs/tasks/<slug>/` com `plan.md` e `tasks.md` | Mostra o uso do harness, que o desafio avalia |
| Controle de tarefas | Coluna "Onda" para paralelismo | Renomeada para "Etapa" | Termo mais natural para quem usa |
| Guardrails | Só definition of done | Portão de início (sem decisão em aberto nem bloqueante) e checagem de aderência como aviso | Evita implementar com requisito indefinido e evita desvio de escopo |
| Skills e changelog | Descartar (overengineering) | Fora do projeto | Histórico já está no `git log` |
| Commits | Um commit por task | Um commit por task, com mensagem em português | Histórico legível, com cada task verificável |
| Arquitetura: seed | Gerar JSON de seed já formatado, sem parser em runtime (ideia do usuário) | A IA avisou que conflita com o requisito 2.1 e com os "outros CSVs" da avaliação. Mantido o parser no startup. O JSON serve só como `expected.json` dos testes | Seed estático ignoraria os CSVs da avaliação |
| Arquitetura: pastas | Camadas (`api/routes`, `services`, `schemas`) | Módulos por recurso em `src/api/`, com `index.ts` agrupador, e infraestrutura em `src/libs/` | Rota nova vira pasta nova, sem espalhar arquivos. A IA apresentou 4 opções e o usuário escolheu |
| Base de conhecimento | Documentar só stack, arquitetura e schema | A IA apontou a lacuna (comportamento esperado indefinido: ordem das listas, empate do mesmo produtor, CSV malformado) e criou `domain-rules.md`, `api-contract.md` e `test-scenarios.md` com resultados calculados à mão e conferidos por script independente | O avaliador usa outros CSVs, então o comportamento precisa estar fechado antes de codar |
| Documentação temporária | Referenciar `plan.md` nos documentos permanentes | O usuário corrigiu: `docs/tasks/` é temporário e não é fonte da verdade. Referências removidas e regra registrada no `AGENTS.md` | Decisões duradouras vivem em `docs/` |
| Guardrail de schema | Aviso de aderência apenas | Regra bloqueante: tarefa que conflite com `docs/database-schema.md` para, e mudança de banco exige subtask de atualização do documento | Pedido do usuário, para não desenvolver fora do pré-definido |
| Nomes ambíguos | Split simples, documentando a limitação | Split simples por `,` e ` and ` | Alinhado ao `AGENTS.md` |
| Testes: runner | `node:test`, para ter menos dependências | `vitest` | Escolha do usuário |
| CSV configurável | Parâmetro de `createApp` e variável de ambiente | Variável de ambiente `CSV_PATH`, mantendo o parâmetro para os testes | Escolha do usuário. O parâmetro evita mexer no ambiente nos testes |
| Stack: linguagem | Java + Spring Boot + H2 | Node + TypeScript | A vaga é para Node. A sugestão inicial da IA ignorou isso |
| Stack: framework | Fastify (padrão de mercado) | Hono | Mostrar conhecimento além do padrão |
| Stack: acesso a dados | TypeORM como opção | Descartado: sem driver para `node:sqlite` e decorators incompatíveis com esbuild | Verificado nos peer dependencies e no pacote publicado |
| Stack: Drizzle | Apresentado como viável, sem teste | Spike em sandbox antes de decidir, e a IA corrigiu a premissa de que existia driver oficial | O pacote 0.45.4 não tem driver `node:sqlite`. Só o `sqlite-proxy` com adaptador próprio funciona |
| Stack: banco | Avaliar PGlite, Kysely e TypeORM sem testar | Spikes comparativos com os mesmos dados. Escolhido Drizzle + `node:sqlite`. `sql.js` e PGlite ficam como plano B | Medido: PGlite ~4 s de startup contra instantâneo. Kysely não declara relações |
| Débito técnico | Usar `better-sqlite3` (caminho sem adaptador) | Manter `node:sqlite` com adaptador próprio, assumindo o risco | Evita binário nativo. Plano de saída e riscos em `docs/discovery/stack.md` |
| Revisão: separação de nomes | Regra anterior (vírgula e ` and `) não tratava `, and` | Revisão da IA antes de codar. Regra reescrita, com expressão de referência e cenário 19 | O CSV tem esse formato, e o resultado do CSV atual não revelaria o erro |
| Revisão: cabeçalho | Estrito ou mapeado por nome | Estrito, escolha do usuário | O enunciado fornece um formato único |
| Revisão: ordem das tarefas | Testes concentrados no fim (T7) | Fixtures antes do parser e testes junto de cada subtask | O plano anterior conflitava com a regra de só marcar `done` após verificação |

## Prompts relevantes

Prompts da revisão pré-implementação. As decisões das etapas anteriores estão na tabela acima.

| Prompt | Efeito |
|---|---|
| "analise este projeto" | A IA revisou documentos e CSV e apontou a falha do `, and`, o conflito na ordem das tarefas, regras sem cenário de teste e pendências do repositório e deste registro |
| "resolvas estes pontos" | A IA perguntou sobre cabeçalho, commit e repositório remoto e depois corrigiu os documentos |

## Validação do resultado

Ainda não há implementação. Até aqui foi conferido:

- **CSV do desafio:** um script temporário, fora do repositório, recalculou 206 filmes, 42 vencedores, 4 produtores com 2 vitórias ou mais e 4 intervalos. `min` e `max` bateram com `domain-rules.md`.
- **Separação de nomes:** quatro variações de split foram comparadas. Duas geraram 5 nomes iniciados por `and`, sem alterar `min` e `max`. A expressão de referência foi testada em casos de borda.
- **Cenários 19 a 23:** resultados escritos à mão e depois conferidos por script independente.
