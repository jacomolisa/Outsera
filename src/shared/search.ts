// Busca por trecho em colunas normalizadas. Regras em docs/domain-rules.md, "Busca normalizada".
import { z } from '@hono/zod-openapi';
import { sql, type SQL } from 'drizzle-orm';
import type { SQLiteColumn } from 'drizzle-orm/sqlite-core';
import { normalizeForSearch } from '../libs/text/normalize.js';

/** Parâmetro de busca. O valor validado já sai normalizado. */
export function searchTerm(subject: string, example: string) {
  return z
    .string()
    .transform(normalizeForSearch)
    .pipe(z.string().min(1))
    .optional()
    .openapi({
      type: 'string',
      description: [
        `Trecho ${subject}, encontrado em qualquer posição. A busca ignora maiúsculas, acentos e espaços repetidos.`,
        '`%` e `_` são texto comum. O termo não pode ficar vazio. Combina com os outros filtros usando E.',
      ].join(' '),
      example,
      param: { required: false },
    });
}

/** Usa `instr` em vez de `LIKE`, para nenhum caractere do termo virar curinga. */
export function contains(column: SQLiteColumn, term: string): SQL {
  return sql`instr(${column}, ${term}) > 0`;
}
