import {
  NETWORK_MESSAGE,
  SERVER_MESSAGE,
  TOO_MANY_ATTEMPTS_MESSAGE,
} from '../../api/commonMessages';
import { ApiError, hasCode } from '../../api/errors';

const VALIDATION_MESSAGE = 'Confira os dados do anúncio e tente de novo.';
const GENERIC_MESSAGE = 'Não foi possível publicar o anúncio. Tente de novo.';
const EMAIL_NOT_VERIFIED_MESSAGE =
  'Confirme o seu e-mail para publicar o anúncio. Veja o aviso no topo da página.';

/**
 * Mensagem do envio de um anúncio: pelo code e, num code desconhecido, pelo
 * status. O que não é ApiError é falta de conexão. A lista errors[] do back
 * não aparece. `generic` é a frase do que falhou; o padrão é a de publicar.
 */
export function createListingErrorMessage(
  error: unknown,
  generic = GENERIC_MESSAGE,
): string {
  if (!(error instanceof ApiError)) return NETWORK_MESSAGE;
  // Lido antes: o hasCode é type guard e estreita o error no ramo falso.
  const { status } = error;
  if (hasCode(error, 'VALIDATION_FAILED')) return VALIDATION_MESSAGE;
  if (hasCode(error, 'EMAIL_NOT_VERIFIED')) return EMAIL_NOT_VERIFIED_MESSAGE;
  if (hasCode(error, 'TOO_MANY_REQUESTS')) return TOO_MANY_ATTEMPTS_MESSAGE;
  if (hasCode(error, 'INTERNAL_ERROR')) return SERVER_MESSAGE;
  if (status >= 500) return SERVER_MESSAGE;
  if (status === 429) return TOO_MANY_ATTEMPTS_MESSAGE;
  if (status === 400) return VALIDATION_MESSAGE;
  return generic;
}
