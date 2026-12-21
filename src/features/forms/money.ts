// Só dígitos, com ou sem o ponto de milhar no lugar certo, e até 2 centavos.
const PRICE_PATTERN = /^(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?$/;

const NUMBER = new Intl.NumberFormat('pt-BR');

/**
 * O texto digitado em reais, em centavos, ou null se o formato não vale. Reais
 * e centavos são convertidos como inteiros, sem erro de arredondamento. Não
 * confere mínimo nem teto: cada formulário tem os seus.
 */
export function parseReaisToCents(text: string): number | null {
  const match = PRICE_PATTERN.exec(text.trim());
  if (!match) return null;
  const [, reais = '', cents = ''] = match;
  return Number(reais.replaceAll('.', '')) * 100 + Number(cents.padEnd(2, '0'));
}

/** "98.900" ou "98.900,50", o texto de um campo de preço já preenchido. */
export function priceInputText(priceCents: number): string {
  const reais = NUMBER.format(Math.floor(priceCents / 100));
  const cents = priceCents % 100;
  return cents === 0 ? reais : `${reais},${String(cents).padStart(2, '0')}`;
}
