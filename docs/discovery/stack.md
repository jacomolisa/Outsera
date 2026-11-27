# Discovery: stack

Estudo das alternativas de stack e registro do porquê de cada escolha. Os outros documentos só apontam para este arquivo.

## Decisão

| Item | Escolha |
|---|---|
| Runtime | Node.js >= 24 (LTS "Krypton"), imposto via `engines` |
| Linguagem | TypeScript (obrigatório) |
| Framework HTTP | Hono (`@hono/node-server`) |
| Banco | SQLite embarcado em memória, via `node:sqlite` (sem módulo nativo) |
| Acesso a dados | Drizzle ORM + driver `sqlite-proxy` + adaptador próprio para `node:sqlite` |
| Documentação da API | OpenAPI/Swagger (`@hono/zod-openapi` + `@hono/swagger-ui`) |
| Modelo | 5 tabelas: `movie`, `producer`, `studio`, `movie_producer`, `movie_studio` |
| Testes | Somente integração, subindo a aplicação |

| # | Decisão | Motivo |
|---|---|---|
| D1 | Hono em vez de Fastify | Mostrar conhecimento além do padrão de mercado. A diferença de esforço é pequena |
| D2 | `node:sqlite` com Node >= 24 | Sem dependência nativa, atende a "nenhuma instalação externa". Node 24 é LTS e tem a API necessária (`setReturnArrays`) |
| D3 | TypeScript obrigatório | Requisito do usuário |
| D4 | 5 tabelas, com `studio` e `movie_studio` | Demonstrar modelagem, mesmo fora do escopo exigido |
| D5 | Drizzle ORM com `sqlite-proxy` e adaptador próprio | Ver "Débito técnico assumido" |
| D6 | TypeORM descartado | Sem driver para `node:sqlite`. Os decorators exigem `emitDecoratorMetadata`, que o esbuild (tsx/vitest) não emite |

## Ferramentas do projeto

| Item | Escolha |
|---|---|
| Gerenciador de pacotes | npm, com o `package-lock.json` no git |
| Módulos | ESM (`"type": "module"`) |
| TypeScript | Modo `strict` |
| Desenvolvimento | `tsx` |
| Produção | `tsc` compila, e o `node` executa o resultado |
| Scripts | `dev`, `build`, `start`, `test` e `typecheck` |
| Versões | `drizzle-orm` com versão exata |

## Método

Os candidatos foram avaliados em spikes descartáveis, fora do repositório, em Node 24.21 e com os mesmos dados. A restrição do enunciado (requisito 4.3) é um **SGBD embarcado em memória**. Isso descarta `Map` ou arrays (não são SGBD), Redis ou Memcached (serviços externos) e bancos de documentos abandonados (LokiJS, NeDB).

## Framework HTTP

| | Fastify | **Hono (escolhido)** |
|---|---|---|
| Papel | Padrão de mercado em Node | Alternativa moderna e leve |
| OpenAPI | `@fastify/swagger` | `@hono/zod-openapi` + `@hono/swagger-ui` |
| Teste de integração | `app.inject()` | `app.request()` |

Esforço equivalente. Escolhido o Hono para mostrar conhecimento além do padrão (D1).

## Banco e acesso a dados

| Opção | Testada | Resultado | Motivo de descarte ou escolha |
|---|---|---|---|
| **Drizzle + `node:sqlite` (`sqlite-proxy`)** | sim | OK. Seed completo do CSV em ~213 ms. `min` e `max` iguais a um cálculo independente | **Escolhida** |
| Drizzle + PGlite (Postgres em WASM) | sim | OK, com driver oficial e sem adaptador próprio | Startup de ~4 s por instância. É Postgres, enquanto o enunciado cita SQLite como exemplo. **Plano B** |
| Kysely + `node:sqlite` | sim | OK, `LAG` retorna objetos. Wrapper de ~12 linhas que deduz `reader` por `columns()` | Sem schema e relações declarados no código. Não mostra modelagem como o Drizzle |
| TypeORM + PGlite (`typeorm-pglite`) | sim | Funciona só com `EntitySchema` | Pacote comunitário de um único mantenedor. Verboso. `LAG` continua SQL cru |
| TypeORM + `node:sqlite` | não | Inviável | Sem driver para `node:sqlite`. Decorators incompatíveis com esbuild |
| Drizzle + `better-sqlite3` | não | Suporte oficial | Binário nativo. É o plano de saída do adaptador |
| Drizzle + `sql.js` (SQLite em WASM) | sim | OK, com driver oficial e sem adaptador próprio. Seed completo em ~365 ms (WASM carrega em ~25 ms). `min` e `max` iguais ao cálculo independente. Transação exige callback **síncrono** (`.run()`/`.get()`): com `async` o commit acontece antes e o rollback não reverte | Mais lento que o `node:sqlite` (~216 a 282 ms) e mais restritivo nas transações, mas sem débito de adaptador nem API experimental. **Plano B principal (preterido pelo usuário em favor do `node:sqlite`, pela velocidade)** |

## Achados que influenciaram a decisão

- O `drizzle-orm` 0.45.4 **não possui driver para `node:sqlite`**. Só o `sqlite-proxy` permite usá-lo.
- O `db.all(sql\`...\`)` devolve **arrays**, não objetos, porque o `sqlite-proxy` exige linhas como arrays e o SQL cru não tem mapa de colunas. O query builder (`$with` + `select({...})`) devolve **objetos** pelos nomes das colunas. Validado, e evita mapeamento manual.
- O `node:sqlite` abriu em 0,4 ms. O PGlite levou de 3,4 a 4,5 s para iniciar, o que pesaria nos testes que sobem a aplicação várias vezes.
- Resultado conferido contra um cálculo independente em Python sobre o CSV completo: `min` = Joel Silver (1990→1991, 1) e `max` = Matthew Vaughn (2002→2015, 13). A regra de split era a mesma nas duas pontas. Isso valida o SQL, mas não a regra de nomes ambíguos.

## Por que o Drizzle + `node:sqlite` venceu

1. Startup instantâneo, bom para testes de integração.
2. Schema e relações declarados em TypeScript, o que atende ao objetivo de demonstrar modelagem.
3. `LAG` tipado, com objetos, sem mapeamento manual.
4. Nenhum binário nativo.
5. O débito (adaptador próprio e API experimental) é pequeno, isolável e tem plano de saída.

## Débito técnico assumido: adaptador `node:sqlite` para o Drizzle

**Situação.** O `drizzle-orm` (0.45.4) não possui driver para `node:sqlite`. Os drivers de SQLite disponíveis são `better-sqlite3`, `libsql`, `bun-sqlite`, `d1`, entre outros. A única forma de usar `node:sqlite` com o Drizzle é o driver genérico `sqlite-proxy`, que recebe uma função nossa para executar o SQL.

**Decisão.** Escrever esse adaptador (cerca de 8 linhas) e manter o `node:sqlite`, em vez de usar `better-sqlite3`.

**Por quê.**
- Elimina o binário nativo, o que simplifica a instalação no Windows e atende ao requisito de nenhuma instalação externa.
- Usa o que a plataforma já traz, o que reduz dependências.
- A viabilidade foi validada em spike antes de decidir.

**Riscos e débito assumidos.**
- O adaptador é código nosso e não tem suporte oficial. Se o contrato do `sqlite-proxy` mudar, ele pode quebrar. Mitigação: fixar a versão exata do `drizzle-orm`.
- O `node:sqlite` ainda é marcado como experimental, e a API pode mudar. Mitigação: `engines >= 24` e documentação no README.
- `setReturnArrays` exige Node 24. O Node 22 não foi testado.
- Consultas via `db.all(sql\`...\`)` retornam arrays. Mitigação validada: usar o query builder com `$with`, que retorna objetos. Não usar SQL cru para o resultado.
- O banco é síncrono e de conexão única, então o `async` do proxy é só formalidade. Aceitável para um banco em memória e um processo.

**Plano de saída.** Se o adaptador causar problema, trocar para `drizzle-orm/better-sqlite3`. O schema e as consultas permanecem. Só o ponto de criação do `db` muda. Por isso o adaptador fica isolado em um único módulo.

## Validado e não validado

**Validado nos spikes (Node 24.21):** schema com PK composta e FKs, `insert().returning()`, `onConflictDoNothing()`, consulta relacional N:N, CTE com `LAG` (SQL cru e `$with`), transação com rollback e seed do CSV completo nas 5 tabelas (~213 ms).

**Não validado (fica para os testes de integração):** empates reais, produtor com 3 ou mais vitórias no SQL, CSV vazio ou malformado, uso de memória, outros sistemas operacionais e Node 22.
