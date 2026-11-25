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

## Registro de uso de IA

O uso de IA é avaliado. Ao tomar uma decisão relevante ou corrigir uma sugestão do agente, registre em `docs/AI-USAGE.md`.
