import { ApiError, hasCode } from '../../api/errors';

const LISTINGS_MESSAGES = {
  tooManyRequests: 'Muitas buscas seguidas. Aguarde um minuto e tente de novo.',
  server: 'O servidor está com problemas. Tente de novo em instantes.',
  network:
    'Sem conexão com o servidor. Verifique sua internet e tente de novo.',
  generic: 'Não foi possível carregar os anúncios. Tente de novo.',
} as const;

/**
 * Mensagem da lista para um erro qualquer. Decide pelo code (hasCode),
 * nunca pelo texto do back; code desconhecido cai no status HTTP. O que não
 * é ApiError (rede caindo, requisição cancelada) vira a mensagem de falta de
 * conexão. `generic` é a mensagem do que sobra, para cada tela dizer o que
 * não carregou.
 */
export function listingsErrorMessage(
  error: unknown,
  generic: string = LISTINGS_MESSAGES.generic,
): string {
  if (!(error instanceof ApiError)) return LISTINGS_MESSAGES.network;
  // Lido antes: o hasCode é type guard e, no ramo falso, o TypeScript
  // estreita o error para never.
  const { status } = error;
  if (hasCode(error, 'TOO_MANY_REQUESTS')) {
    return LISTINGS_MESSAGES.tooManyRequests;
  }
  if (hasCode(error, 'INTERNAL_ERROR')) return LISTINGS_MESSAGES.server;
  // Code desconhecido (ou outro code que a tela não trata): pelo status.
  if (status >= 500) return LISTINGS_MESSAGES.server;
  if (status === 429) return LISTINGS_MESSAGES.tooManyRequests;
  return generic;
}
