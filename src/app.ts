import { createApi } from './api/index.js';
import { readCsvPath } from './config.js';
import { ddl } from './database/ddl.js';
import { openDatabase, type Database } from './libs/database/sqlite-adapter.js';
import { loadMovies } from './seed/load.service.js';
import { readMovielist } from './seed/movielist.service.js';

export interface AppOptions {
  /** Tem precedência sobre a variável CSV_PATH. */
  csvPath?: string;
  /** Banco vazio, aberto pelo adaptador. Sem ele, um banco em memória é criado. */
  database?: Database;
}

/** Cria a aplicação já com o CSV carregado. Falha se a carga falhar. */
export async function createApp({ csvPath = readCsvPath(), database = openDatabase() }: AppOptions = {}) {
  database.exec(ddl);
  await loadMovies(database.db, await readMovielist(csvPath));

  return createApi(database.db);
}
