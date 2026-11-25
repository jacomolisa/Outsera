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
| Commits | Um commit por task | _a definir_ | |

## Prompts relevantes

_Liste aqui os prompts que mudaram o rumo do projeto._

## Validação do resultado

_Descreva como o resultado foi conferido (cálculo manual, comparação com o CSV, testes)._
