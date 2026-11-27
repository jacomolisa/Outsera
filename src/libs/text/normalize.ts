/** Troca cada sequência de espaços por um só e remove os das pontas. */
export function collapseSpaces(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

/** Remove acentos, caixa e espaços repetidos, para comparar textos em buscas. */
export function normalizeForSearch(text: string): string {
  return collapseSpaces(text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase());
}
