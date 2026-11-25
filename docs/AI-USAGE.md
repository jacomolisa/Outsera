# Uso de IA neste projeto

Registro curado de como a IA foi usada. Não é uma transcrição das conversas.

## Ferramenta

- Claude Code (extensão VS Code), modelo Claude Sonnet 5.5.
- Instruções do agente em `AGENTS.md`. O `CLAUDE.md` apenas o importa.

## Fluxo de trabalho

1. Análise do enunciado e esclarecimento dos requisitos.
2. Definição de como registrar o uso de IA (este documento).
3. Planejamento em `docs/tasks/`.
4. Implementação.
5. Testes de integração e validação manual dos resultados contra o CSV.
6. Revisão final.

## Decisões e correções

Registre aqui onde houve discordância, correção ou escolha própria.

| Etapa | Sugestão da IA | O que foi decidido | Motivo |
|---|---|---|---|
| Registro de IA | Combinar documento curado, commits e config do agente | `AI-USAGE.md` + `AGENTS.md`/`CLAUDE.md`, sem transcrição bruta | Transcrição é ruidosa e pode expor dados pessoais |
| Commits | Um commit por task | _a definir_ | |

## Prompts relevantes

_Liste aqui os prompts que mudaram o rumo do projeto._

## Validação do resultado

_Descreva como o resultado foi conferido (cálculo manual, comparação com o CSV, testes)._
