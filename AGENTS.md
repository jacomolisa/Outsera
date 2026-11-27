# AGENTS.md

Instruções para agentes de IA que trabalham neste repositório.

## Objetivo

API RESTful que lê `docs/challenge/Movielist.csv` (Golden Raspberry Awards, categoria Pior Filme) e expõe o produtor com maior e o com menor intervalo entre dois prêmios consecutivos. Por decisão, também expõe a leitura de filmes, produtores e estúdios (fora do exigido; o endpoint de intervalos tem prioridade). Enunciado completo: `docs/challenge/Avaliacao Outsera - Back-End.md`.

## Stack

Definida no Discovery. Alternativas, medições, motivos e débito técnico em `docs/discovery/stack.md`.

- Runtime: Node.js >= 24 (LTS), via `engines`. TypeScript obrigatório.
- Framework HTTP: Hono.
- Banco: SQLite embarcado em memória, via `node:sqlite` (sem módulo nativo). Nenhuma instalação externa.
- Acesso a dados: Drizzle ORM com o driver `sqlite-proxy` e um adaptador próprio para `node:sqlite`. O adaptador é débito técnico assumido e deve ficar isolado em um único módulo. Plano de saída: `better-sqlite3`.
- Modelo: 5 tabelas (`movie`, `producer`, `studio`, `movie_producer`, `movie_studio`). `studio` e `movie_studio` estão fora do exigido, por decisão. Colunas, restrições e índices em `docs/database-schema.md`: atualize-o junto com `schema.ts` e `ddl.ts`.
- Consultas: use o query builder do Drizzle (`$with`) em vez de `db.all(sql\`...\`)`. O SQL cru devolve arrays, não objetos.
- Fixar a versão exata do `drizzle-orm` (0.x).

## Arquitetura

Estrutura de pastas, camadas, regras de dependência e decisões de desenho em `docs/architecture.md`. Resumo: camada HTTP em `src/api/` (um `index.ts` agrupador e uma pasta por recurso), tabelas em `src/database/`, carga e regras do CSV em `src/seed/`. `src/libs/` é só de utilitários genéricos: regra de negócio fica em serviço, que usa as libs. Siga esse documento ao criar arquivos e atualize-o se a estrutura mudar.

## Documentação de referência

Fontes da verdade, permanentes, em `docs/`:

| Arquivo | Conteúdo |
|---|---|
| `docs/domain-rules.md` | Regras de negócio, entrada do CSV, cálculo, ordem e empates |
| `docs/api-contract.md` | Endpoints, respostas, erros e configuração (`CSV_PATH`, `PORT`) |
| `docs/database-schema.md` | Tabelas, restrições e índices |
| `docs/architecture.md` | Estrutura de pastas, camadas e decisões de desenho |
| `docs/test-scenarios.md` | Matriz de testes com os resultados esperados |
| `docs/discovery/stack.md` | Stack, alternativas e débito técnico |

- `docs/tasks/<slug>/` (`plan.md`, `tasks.md`) conduz o desenvolvimento e **fica no repositório**: neste desafio, faz parte do registro de uso de IA e mostra o que foi planejado e executado. Não apague a pasta, mesmo com a tarefa concluída. Ela não é fonte da verdade: uma decisão que precise durar vai para o documento permanente correspondente, e nenhum documento permanente deve depender dela. A única exceção para apontar para ela é `docs/AI-USAGE.md`, e só para indicar onde está o histórico.
- Se o código divergir de um desses documentos, o documento vence, a não ser que a tarefa seja justamente mudá-lo. Nesse caso, atualize o documento na mesma tarefa (para o banco, ver "Validação do schema").
- Um cenário de teste novo exige uma linha em `docs/test-scenarios.md`.

## Comandos

- Instalar: `npm ci`
- Rodar a aplicação: `npm run dev` (ou `npm run build` e `npm start`)
- Rodar os testes de integração: `npm test`
- Checar os tipos: `npm run typecheck`

## Regras do domínio (críticas)

- O CSV usa `;` como separador. Colunas: `year;title;studios;producers;winner`.
- `winner` vale `yes` para vencedores e fica vazio para os demais. **Só vencedores entram no cálculo.**
- A coluna `producers` pode trazer vários nomes, ex.: `"A, B and C"`. Separe por vírgula e pela palavra `and` isolada, removendo espaços extras. Cuidado com `", and"`, que não pode gerar um nome `and X`. Regra completa em `docs/domain-rules.md`. Um filme com N produtores conta para cada um deles.
- O intervalo é calculado **por produtor**, entre vitórias adjacentes ordenadas por ano. Quem tem 3 vitórias gera 2 intervalos.
- Produtor com uma única vitória não gera intervalo.
- `min` e `max` são listas: em caso de empate, todos os produtores empatados entram.
- A avaliação roda com **outros CSVs**. Nada pode ser fixo para os dados atuais. Considere lista vazia, empates e produtores com mais de duas vitórias.

## Formato da resposta

```json
{
  "min": [{ "producer": "", "interval": 0, "previousWin": 0, "followingWin": 0 }],
  "max": [{ "producer": "", "interval": 0, "previousWin": 0, "followingWin": 0 }]
}
```

## Requisitos não funcionais

- REST nível 2 de Richardson: verbos HTTP e status codes corretos, recursos em URLs. Sem HATEOAS.
- Somente testes de integração. Sem testes unitários. Eles devem subir a aplicação e conferir a resposta contra os dados do CSV.
- Carga do CSV no banco ao iniciar a aplicação.
- Documentar a API com Swagger/OpenAPI, cumprindo a seção "Documentação no Swagger" de `docs/api-contract.md`. Rota sem essa documentação não está pronta.
- README com instruções para rodar o projeto e os testes.

## Convenções

- Código e identificadores em inglês. Documentação em português.
- Mudanças pequenas e focadas. Não adicione dependências sem necessidade.
- Não grave dados pessoais (nome, e-mail, caminhos locais) em arquivos do repositório.

## Fluxo de trabalho (harness)

Todo trabalho não trivial vive em `docs/tasks/<slug>/`, mesmo que seja uma tarefa única. O `<slug>` é curto, em minúsculas e com hífens (ex.: `producer-intervals`).

- Antes de implementar, crie `plan.md` e `tasks.md` na pasta e alinhe com o usuário.
- `plan.md`: objetivo, abordagem, decisões tomadas, riscos e casos de borda.
- `tasks.md`: tabela de subtasks com as colunas `ID | Subtask | Status | Depende de | Etapa | Bloqueante`.
  - `Status`: `todo`, `doing`, `done` ou `blocked` (motivo em nota abaixo da tabela).
  - `Etapa`: número da etapa. Subtasks da mesma etapa podem rodar em paralelo, pois suas dependências já estão concluídas. A etapa N+1 só começa quando as dependências dela estão `done`.
  - `Bloqueante`: `sim` se outras subtasks dependem dela.
- **Portão de início (guardrail):** não inicie a implementação (nenhuma subtask para `doing`) enquanto houver:
  - decisão em aberto no `plan.md` (seção "Decisões em aberto" deve estar vazia, com cada decisão movida para "Decisões tomadas" e o usuário ciente);
  - subtask `blocked`, ou subtask bloqueante (`Bloqueante = sim`) de etapa anterior que não esteja `done`.
  Se surgir uma decisão nova durante o trabalho, pare, registre em "Decisões em aberto", pergunte ao usuário e só retome após a resposta. Não assuma um padrão por conta própria.
- **Checagem de aderência (aviso, não bloqueio):** ao iniciar cada tarefa, compare-a com o enunciado em `docs/challenge/` e as regras deste arquivo. Se ela parecer fora do escopo, desnecessária ou conflitar com o desafio, avise o usuário em uma ou duas linhas antes de seguir, e deixe a decisão com ele. Se estiver aderente, siga sem comentar.
- **Validação do schema (guardrail, bloqueia):** ao iniciar cada tarefa, compare-a com `docs/database-schema.md`. Esse arquivo é a fonte da verdade do banco. Se a tarefa exigir algo que ele não define (tabela, coluna, tipo, restrição, índice ou relação nova ou diferente), **pare**, aponte o conflito ao usuário e não implemente. Só siga com a mudança se a tarefa for de mudança de banco.
  - Uma tarefa de mudança de banco deve ter, no `tasks.md`, uma subtask para atualizar `docs/database-schema.md` (e `schema.ts` e `ddl.ts`). Ela precisa ser criada antes da implementação e depender da subtask que altera o schema, ou ser a primeira a ser feita.
  - Essa subtask só vira `done` quando o documento, `schema.ts` e `ddl.ts` estão consistentes entre si.
  - Se a tarefa não mexe no banco, não há o que atualizar.
- Atualize o `Status` no momento em que ele muda, não no fim.
- Só marque `done` com a verificação feita (teste de integração passando, quando aplicável).
- Decisão relevante ou correção de sugestão do agente também vai para `docs/AI-USAGE.md`.

## Registro de uso de IA

O uso de IA é avaliado. Ao tomar uma decisão relevante ou corrigir uma sugestão do agente, registre em `docs/AI-USAGE.md`. Esse registro é complementado pelo Discovery (`docs/discovery/`), por `docs/tasks/` e pelo histórico do git.
