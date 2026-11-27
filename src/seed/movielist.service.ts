// Regras de entrada do CSV. Documentadas em docs/domain-rules.md.
import { readFile } from 'node:fs/promises';
import { parseCsv, type CsvLine } from '../libs/csv/parse.js';
import { collapseSpaces } from '../libs/text/normalize.js';

export interface MovieRecord {
  year: number;
  title: string;
  studios: string[];
  producers: string[];
  winner: boolean;
}

const HEADER = ['year', 'title', 'studios', 'producers', 'winner'];
const STUDIO_SEPARATOR = /,/;
// Vírgula ou a palavra "and" isolada. Cobre ", and" sem gerar um nome "and X".
const PRODUCER_SEPARATOR = /,|(?<=^|[\s,])and(?=$|[\s,])/;

export class CsvError extends Error {
  override name = 'CsvError';
}

export async function readMovielist(path: string): Promise<MovieRecord[]> {
  const [header, ...rows] = parseCsv(await readUtf8(path), ';');
  if (!header) return [];

  assertHeader(header);
  return rows.map(toMovieRecord);
}

async function readUtf8(path: string): Promise<string> {
  let bytes: Buffer;
  try {
    bytes = await readFile(path);
  } catch (cause) {
    throw new CsvError(`não foi possível ler o arquivo CSV: ${path}`, { cause });
  }

  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch (cause) {
    throw new CsvError(`o arquivo CSV não está em UTF-8: ${path}`, { cause });
  }
}

function assertHeader({ cells }: CsvLine): void {
  const matches = cells.length === HEADER.length && HEADER.every((name, i) => cells[i]?.trim() === name);
  if (!matches) {
    throw new CsvError(`cabeçalho inválido no arquivo CSV: esperado "${HEADER.join(';')}"`);
  }
}

function toMovieRecord({ number, cells }: CsvLine): MovieRecord {
  if (cells.length !== HEADER.length) {
    throw new CsvError(`linha ${number}: esperadas ${HEADER.length} colunas, encontradas ${cells.length}`);
  }
  const [year, title, studios, producers, winner] = cells as [string, string, string, string, string];

  return {
    year: toYear(year, number),
    title: title.trim(),
    studios: toNames(studios, STUDIO_SEPARATOR),
    producers: toNames(producers, PRODUCER_SEPARATOR),
    winner: winner.trim().toLowerCase() === 'yes',
  };
}

function toYear(value: string, lineNumber: number): number {
  const text = value.trim();
  const year = Number(text);
  if (!/^[0-9]+$/.test(text) || !Number.isSafeInteger(year)) {
    throw new CsvError(`linha ${lineNumber}: year inválido ("${text}")`);
  }
  return year;
}

/** Nomes sem espaços sobrando, sem vazios e sem repetição, na ordem em que aparecem. */
function toNames(value: string, separator: RegExp): string[] {
  const names = value.split(separator).map(collapseSpaces).filter(Boolean);
  return [...new Set(names)];
}
