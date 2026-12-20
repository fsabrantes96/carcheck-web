import { ApiError, hasCode } from '../../api/errors';
import { createListingErrorMessage } from './createListingErrorMessage';

export const LISTING_NOT_FOUND_MESSAGE = 'Anúncio não encontrado.';

const INVALID_STATE_MESSAGE = 'Este anúncio não pode mais ser editado.';
const GENERIC_MESSAGE = 'Não foi possível salvar o anúncio. Tente de novo.';

/**
 * Mensagem do envio da edição de um anúncio. O anúncio de outro usuário (403)
 * e o que não existe (404) têm a mesma frase, pelo code e, num code
 * desconhecido, pelo status. O resto segue o envio de um anúncio novo.
 */
export function updateListingErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    // Lido antes: o hasCode é type guard e estreita o error no ramo falso.
    const { status } = error;
    if (
      hasCode(error, 'LISTING_NOT_FOUND') ||
      hasCode(error, 'FORBIDDEN') ||
      status === 404 ||
      status === 403
    ) {
      return LISTING_NOT_FOUND_MESSAGE;
    }
    if (hasCode(error, 'INVALID_STATE')) return INVALID_STATE_MESSAGE;
  }
  return createListingErrorMessage(error, GENERIC_MESSAGE);
}
