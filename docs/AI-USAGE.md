# Uso de IA neste projeto

Registro curado de como a IA foi usada. Não é uma transcrição das conversas.

## Ferramenta

- Claude Code (extensão VS Code), modelo Claude Sonnet 5.5.
- Instruções do agente em `AGENTS.md`. O `CLAUDE.md` apenas o importa.

## Onde estão os registros

| Registro | O que mostra |
|---|---|
| Este documento | Sugestões da IA, o que foi decidido e por quê |
| [`discovery/stack.md`](discovery/stack.md) | Alternativas de stack, testes feitos e motivo das escolhas |
| [`tasks/`](tasks/) | Plano, decisões e andamento das subtasks de cada tarefa. É histórico de execução, não fonte da verdade |
| `git log` | O que entrou em cada commit |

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
| Ampliação: leitura das tabelas | A IA avisou que está fora do requisito 3.1, propôs endpoints por domínio e recomendou fazê-los depois do endpoint exigido | Ampliar, junto com a criação do backend | Escolha do usuário |
| Ampliação: busca por texto | Não ter busca por nome ou título | Busca normalizada, sem diferenciar caixa e acentos | Escolha do usuário |
| Ampliação: campo de busca | A IA testou o SQLite e comparou quatro opções. Recomendou colunas normalizadas, com busca por trecho | Aceito: `title_search` e `name_search` | O `lower()` e o `LIKE` do SQLite não igualaram texto com acento |
| Ampliação: rotas | A IA listou rotas, sub-rotas e filtros possíveis e recomendou só filtros | Sem sub-rotas. As relações viram filtros | Escolha do usuário |
| Swagger | Documentar a API com Swagger, sem critério definido | Documentação completa, com critérios no contrato da API | Pedido do usuário |
| Ampliação: índice de estúdio | Não criar índice, pelo volume de dados | Criar `idx_movie_studio_studio` | Escolha do usuário. Uso do índice conferido com `EXPLAIN QUERY PLAN` |
| Ampliação: paginação e estúdios | Paginar as listas e colapsar espaços nos nomes de estúdio | Aceito | Listas podem crescer com outros CSVs, e nomes iguais não devem se duplicar |
| Histórico das tasks | Seguir a regra que tratava `docs/tasks/` como temporária. A IA alertou que ela não poderia ser apagada se servisse de registro | A pasta fica no repositório como histórico, sem ser fonte da verdade. Substitui o caráter temporário definido antes | Neste desafio, as tasks fazem parte do registro de uso de IA |
| Revisão: plano antes do setup | A pedido do usuário, a IA achou um impasse entre subtasks, a ampliação travando a rota exigida e definições faltando (setup, testes e casos de entrada), cada uma com recomendação | Recomendações aceitas | O avaliador usa outros CSVs, e os testes precisam de comportamento definido antes de serem escritos |
| Paginação: próxima página | O usuário pediu a informação nas listas. A IA apontou que uma URL conflita com "sem HATEOAS" e recomendou o número da página | `nextPage` com o número da próxima página, ou `null` | Escolha do usuário. Mantém o contrato sem links |
| Arquitetura: `libs/` | Parser com as regras de entrada em `libs/csv`. A IA apontou a contradição com "`libs/` sem regra de negócio" | `libs/` só com utilitários, e as regras em serviço que usa a lib. A IA aplicou o mesmo critério ao schema e ao DDL, que foram para `src/database/` | Correção do usuário |
| Avaliação final: documentação | A pedido do usuário, a IA avaliou o projeto contra o enunciado e achou a descrição geral do Swagger sem o `nextPage` | Texto corrigido, e o cenário 54 passou a conferir o envelope das listas. O teste falhou antes da correção | O teste anterior só conferia se os temas apareciam na descrição |
| Avaliação final: registro de IA | Incluir uma lista curta de prompts | Sem lista de prompts | Escolha do usuário |

## Implementação

O usuário pediu que o agente analisasse o plano e executasse as tarefas até o final. O agente implementou as subtasks T1 a T10 e T12, T13 e T15 a T17, com um commit por task, em uma branch separada da `main`. A publicação (T11) ficou para o usuário autorizar.

Os ajustes abaixo foram feitos pelo agente durante a implementação, sem consulta prévia. Nenhum muda uma regra de negócio. Depois, o usuário informou que os revisou e aceita.

| Tema | O que foi feito | Motivo |
|---|---|---|
| Finais de linha das fixtures | `.gitattributes` impede a conversão em `test/fixtures/` | O git estava convertendo finais de linha, e há cenários que testam BOM, CRLF e Latin-1 |
| `HEAD` | Registrado no contrato como exceção ao `404`, com o cenário 36 | Verificado no código do Hono: é atendido pela rota `GET`. O plano previa esse registro |
| Swagger UI | Versão da `swagger-ui-dist` fixada, e aviso no README sobre a internet | A interface vem de uma CDN e, sem versão, mudaria sozinha |
| Carga | `INSERT` em lotes, com os ids calculados em memória | Ids previsíveis, conforme as regras, e menos idas ao banco |
| Documentação dos parâmetros | Tipo declarado à mão nos schemas que usam `preprocess` | A conversão aceita só dígitos, mas esconde o tipo do gerador do OpenAPI. O cenário 54 confere o resultado |

## Validação do resultado

- **Testes de integração:** 199 testes passando. A instalação limpa com `npm ci` foi conferida antes da inclusão de `nextPage`, com 180 testes. Todos os cenários da matriz têm teste. Os resultados esperados foram escritos antes da implementação correspondente, a partir das regras.
- **Contrato:** o cenário 54 compara o OpenAPI gerado com as rotas, os parâmetros e os status do contrato.
- **Volume:** um script temporário, fora do repositório, gerou CSVs de 206, 10 mil e 100 mil linhas. Nos três, `min` e `max` bateram com um cálculo independente em memória. Com 100 mil linhas, a carga levou cerca de 7 s e o endpoint de intervalos, cerca de 0,7 s, na máquina de desenvolvimento.
- **Execução real:** `npm run dev` e `npm run build` com `npm start` responderam por HTTP. Porta ocupada e CSV inexistente encerraram o processo com código 1 e mensagem clara.
- **Swagger UI:** o agente conferiu o HTML e o `openapi.json`. A abertura em um navegador foi feita pelo usuário.
- **Linux, em Docker:** a pedido do usuário, o agente testou o commit com `nextPage` a partir de uma cópia só dos arquivos versionados. Em `node:24-slim` (Node 24.22.3), passaram `npm ci`, a checagem de tipos, os 196 testes e o build. A aplicação compilada respondeu por HTTP, e um CSV inexistente a encerrou com código 1. Em `node:22-slim`, `npm start` recusou a versão com mensagem clara e código 1. O `npm run dev` mostrou a mesma mensagem, mas o modo de observação continuou aberto.
- **Não conferido:** a execução em macOS.

Antes da implementação foi conferido:

- **CSV do desafio:** um script temporário, fora do repositório, recalculou 206 filmes, 42 vencedores, 4 produtores com 2 vitórias ou mais e 4 intervalos. `min` e `max` bateram com `domain-rules.md`.
- **Separação de nomes:** quatro variações de split foram comparadas. Duas geraram 5 nomes iniciados por `and`, sem alterar `min` e `max`. A expressão de referência foi testada em casos de borda.
- **Cenários 19 a 23:** resultados escritos à mão e depois conferidos por script independente.
