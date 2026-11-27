// Único módulo que conhece o node:sqlite. Para trocar de driver, mexa só aqui.
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { drizzle, type SqliteRemoteDatabase } from 'drizzle-orm/sqlite-proxy';

export type Db = SqliteRemoteDatabase;

export interface Database {
  db: Db;
  /** Executa um script SQL sem parâmetros, como o DDL. */
  exec(script: string): void;
  close(): void;
}

export function openDatabase(): Database {
  const connection = new DatabaseSync(':memory:');
  connection.exec('PRAGMA foreign_keys = ON');

  const db = drizzle(async (sql, params, method) => {
    const statement = connection.prepare(sql);
    const values = params as SQLInputValue[];

    if (method === 'run') {
      statement.run(...values);
      return { rows: [] };
    }

    // O sqlite-proxy espera cada linha como um array, na ordem das colunas.
    statement.setReturnArrays(true);
    if (method === 'get') {
      // Sem resultado, o Drizzle espera `undefined`, embora o tipo declare um array.
      return { rows: statement.get(...values) as unknown as unknown[] };
    }
    return { rows: statement.all(...values) };
  });

  return {
    db,
    exec: (script) => connection.exec(script),
    close: () => connection.close(),
  };
}
