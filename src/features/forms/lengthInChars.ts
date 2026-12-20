/**
 * Tamanho em caracteres, com a mesma regra do isLength do validator
 * (validator/lib/isLength.js), que o MinLength e o MaxLength do back usam:
 * par substituto (emoji) conta como 1, e o seletor de variação (U+FE0E ou
 * U+FE0F) depois de um caractere não conta.
 */
export function lengthInChars(value: string): number {
  const variationSelectors = value.match(/[^\uFE0F\uFE0E][\uFE0F\uFE0E]/g);
  const surrogatePairs = value.match(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g);
  return (
    value.length -
    (variationSelectors?.length ?? 0) -
    (surrogatePairs?.length ?? 0)
  );
}
