import {
  NETWORK_MESSAGE,
  SERVER_MESSAGE,
  TOO_MANY_ATTEMPTS_MESSAGE,
} from '../../api/commonMessages';
import { ApiError, hasCode } from '../../api/errors';

export const PROFILE_EXISTS_MESSAGE = 'Você já tem perfil de avaliador.';
export const PROFILE_NOT_FOUND_MESSAGE =
  'Não encontramos seu perfil de avaliador.';

const CONFLICT_MESSAGE =
  'Não foi possível salvar agora. Tente de novo em instantes.';
const VALIDATION_MESSAGE = 'Confira os campos e tente de novo.';
const GENERIC_MESSAGE = 'Não foi possível salvar o perfil. Tente de novo.';
// O front não conhece o mínimo: é configuração do back, fora do contrato.
const PRICE_TOO_LOW_MESSAGE =
  'O preço está abaixo do mínimo aceito aqui no site.';
const EMAIL_NOT_VERIFIED_MESSAGE =
  'Confirme o seu e-mail para criar o perfil. Veja o aviso no topo da página.';

/**
 * Mensagem do envio do perfil de avaliador, pelo code. O que não é ApiError é
 * falta de conexão.
 */
export function inspectorProfileErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return NETWORK_MESSAGE;
  // Lido antes: o hasCode é type guard e estreita o error no ramo falso.
  const { status } = error;
  if (hasCode(error, 'PRICE_BELOW_MINIMUM')) return PRICE_TOO_LOW_MESSAGE;
  if (hasCode(error, 'INSPECTOR_PROFILE_EXISTS')) return PROFILE_EXISTS_MESSAGE;
  if (
    hasCode(error, 'INSPECTOR_PROFILE_NOT_FOUND') ||
    hasCode(error, 'FORBIDDEN')
  ) {
    return PROFILE_NOT_FOUND_MESSAGE;
  }
  if (hasCode(error, 'EMAIL_NOT_VERIFIED')) return EMAIL_NOT_VERIFIED_MESSAGE;
  if (hasCode(error, 'TRANSACTION_CONFLICT')) return CONFLICT_MESSAGE;
  if (
    hasCode(error, 'VALIDATION_FAILED') ||
    hasCode(error, 'INVALID_BODY') ||
    hasCode(error, 'BAD_REQUEST')
  ) {
    return VALIDATION_MESSAGE;
  }
  if (hasCode(error, 'TOO_MANY_REQUESTS') || status === 429) {
    return TOO_MANY_ATTEMPTS_MESSAGE;
  }
  if (hasCode(error, 'INTERNAL_ERROR') || status >= 500) return SERVER_MESSAGE;
  return GENERIC_MESSAGE;
}
