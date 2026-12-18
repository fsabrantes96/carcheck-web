import {
  NETWORK_MESSAGE,
  SERVER_MESSAGE,
  TOO_MANY_ATTEMPTS_MESSAGE,
} from '../../api/commonMessages';
import { ApiError, hasCode } from '../../api/errors';

export const REGISTER_MESSAGES = {
  emailTaken:
    'Este e-mail já tem cadastro. Entre na sua conta ou use outro e-mail.',
  validation: 'Confira os dados informados.',
  tooManyRequests: TOO_MANY_ATTEMPTS_MESSAGE,
  server: SERVER_MESSAGE,
  network: NETWORK_MESSAGE,
  generic: 'Não foi possível criar a conta. Tente de novo.',
} as const;

/**
 * Mensagem da tela de cadastro para um erro qualquer. Decide pelo code
 * (hasCode), nunca pelo texto do back; code desconhecido cai no status
 * HTTP. O que não é ApiError (rede caindo, requisição cancelada) vira a
 * mensagem de falta de conexão.
 */
export function registerErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return REGISTER_MESSAGES.network;
  // Lido antes: o hasCode é type guard e, no ramo falso, o TypeScript
  // estreita o error para never.
  const { status } = error;
  if (hasCode(error, 'EMAIL_ALREADY_REGISTERED')) {
    return REGISTER_MESSAGES.emailTaken;
  }
  if (hasCode(error, 'VALIDATION_FAILED')) return REGISTER_MESSAGES.validation;
  if (hasCode(error, 'TOO_MANY_REQUESTS')) {
    return REGISTER_MESSAGES.tooManyRequests;
  }
  if (hasCode(error, 'INTERNAL_ERROR')) return REGISTER_MESSAGES.server;
  // Code desconhecido (ou outro code que a tela não trata): pelo status. Um
  // 409 com outro code não quer dizer e-mail repetido: mensagem genérica.
  if (status >= 500) return REGISTER_MESSAGES.server;
  if (status === 429) return REGISTER_MESSAGES.tooManyRequests;
  if (status === 400) return REGISTER_MESSAGES.validation;
  return REGISTER_MESSAGES.generic;
}
