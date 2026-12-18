import {
  NETWORK_MESSAGE,
  SERVER_MESSAGE,
  TOO_MANY_ATTEMPTS_MESSAGE,
} from '../../api/commonMessages';
import { ApiError, hasCode } from '../../api/errors';

const GENERIC_MESSAGE =
  'Não foi possível carregar seus agendamentos. Tente de novo.';

/**
 * Mensagem para um erro da lista de agendamentos: pelo code e, num code
 * desconhecido, pelo status. O que não é ApiError é falta de conexão.
 */
export function appointmentsErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return NETWORK_MESSAGE;
  // Lido antes: o hasCode é type guard e estreita o error no ramo falso.
  const { status } = error;
  if (hasCode(error, 'TOO_MANY_REQUESTS')) return TOO_MANY_ATTEMPTS_MESSAGE;
  if (hasCode(error, 'INTERNAL_ERROR')) return SERVER_MESSAGE;
  if (status >= 500) return SERVER_MESSAGE;
  if (status === 429) return TOO_MANY_ATTEMPTS_MESSAGE;
  return GENERIC_MESSAGE;
}
