# AGENTS.md

Instruções para agentes de IA que trabalham neste repositório.

## Objetivo

API RESTful que lê `docs/challenge/Movielist.csv` (Golden Raspberry Awards, categoria Pior Filme) e expõe o produtor com maior e o com menor intervalo entre dois prêmios consecutivos. Enunciado completo: `docs/challenge/Avaliacao Outsera - Back-End.md`.

## Stack

_A definir no planejamento (ver `docs/tasks/`). Atualize esta seção quando decidir._

- Linguagem/framework: TBD
- Banco: embarcado em memória (H2, SQLite ou equivalente). Nenhuma instalação externa.

## Comandos

_Preencher após a implementação:_

- Rodar a aplicação: TBD
- Rodar os testes de integração: TBD

## Regras do domínio (críticas)

- O CSV usa `;` como separador. Colunas: `year;title;studios;producers;winner`.
- `winner` vale `yes` para vencedores e fica vazio para os demais. **Só vencedores entram no cálculo.**
- A coluna `producers` pode trazer vários nomes, ex.: `"A, B and C"`. Separe por vírgula e por ` and `, removendo espaços extras. Um filme com N produtores conta para cada um deles.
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
- Documentar a API com Swagger/OpenAPI.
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
- Atualize o `Status` no momento em que ele muda, não no fim.
- Só marque `done` com a verificação feita (teste de integração passando, quando aplicável).
- Decisão relevante ou correção de sugestão do agente também vai para `docs/AI-USAGE.md`.

## Registro de uso de IA

O uso de IA é avaliado. Ao tomar uma decisão relevante ou corrigir uma sugestão do agente, registre em `docs/AI-USAGE.md`.
