import {
  NETWORK_MESSAGE,
  SERVER_MESSAGE,
  TOO_MANY_ATTEMPTS_MESSAGE,
} from '../../api/commonMessages';
import { ApiError, hasCode } from '../../api/errors';

/**
 * Mensagem das telas da conta para um erro sem tratamento próprio: rede,
 * limite de requisições, servidor ou a genérica da ação. Decide pelo code e,
 * num code desconhecido, pelo status.
 */
export function accountErrorMessage(error: unknown, generic: string): string {
  if (!(error instanceof ApiError)) return NETWORK_MESSAGE;
  // Lido antes: o hasCode é type guard e estreita o error no ramo falso.
  const { status } = error;
  if (hasCode(error, 'TOO_MANY_REQUESTS')) return TOO_MANY_ATTEMPTS_MESSAGE;
  if (hasCode(error, 'INTERNAL_ERROR')) return SERVER_MESSAGE;
  if (status >= 500) return SERVER_MESSAGE;
  if (status === 429) return TOO_MANY_ATTEMPTS_MESSAGE;
  return generic;
}
