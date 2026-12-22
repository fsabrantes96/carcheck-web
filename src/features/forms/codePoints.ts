/**
 * Tamanho em code points, como o `Array.from(texto).length` que o back usa
 * nos limites do laudo: o par substituto (emoji) conta como 1, e o seletor de
 * variação (U+FE0F) conta como mais um. Por isso o `lengthInChars`, que
 * desconta os seletores, não serve para o laudo.
 */
export function lengthInCodePoints(value: string): number {
  return Array.from(value).length;
}
