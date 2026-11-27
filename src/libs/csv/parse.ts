export interface CsvLine {
  /** Linha física no texto, a partir de 1, contando as linhas em branco. */
  number: number;
  cells: string[];
}

/**
 * Separa um texto em linhas e colunas. Remove o BOM e ignora linhas em branco.
 * Não trata aspas: elas são texto comum. As células voltam sem alteração.
 */
export function parseCsv(text: string, delimiter: string): CsvLine[] {
  return text
    .replace(/^﻿/, '')
    .split(/\r?\n/)
    .map((content, index) => ({ number: index + 1, content }))
    .filter(({ content }) => content.trim() !== '')
    .map(({ number, content }) => ({ number, cells: content.split(delimiter) }));
}
