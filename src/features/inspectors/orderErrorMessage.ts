import {
  NETWORK_MESSAGE,
  SERVER_MESSAGE,
  TOO_MANY_ATTEMPTS_MESSAGE,
} from '../../api/commonMessages';
import { ApiError, hasCode } from '../../api/errors';
import { listingsErrorMessage } from '../listings/listingsErrorMessage';

const ORDER_MESSAGES = {
  slotTaken: 'Esse horário acabou de ser ocupado. Escolha outro.',
  duplicate:
    'Você já tem um pedido em andamento com este avaliador para este carro.',
  inspectorUnavailable: 'Este avaliador não está disponível. Escolha outro.',
  invalidSchedule:
    'Esse horário não está mais disponível para pedido. Escolha outro.',
  forbidden: 'Você não pode pedir avaliação deste anúncio.',
  listingGone: 'Este anúncio não está mais disponível.',
  transactionConflict: 'Não foi possível enviar agora. Tente de novo.',
  emailNotVerified:
    'Confirme o seu e-mail para pedir a avaliação. Veja o aviso no topo da página.',
  dailyLimit:
    'Você chegou ao limite de pedidos de avaliação em 24 horas. Os cancelados também contam. Tente de novo mais tarde.',
  generic: 'Não foi possível enviar o pedido. Tente de novo.',
} as const;

const SLOTS_GENERIC = 'Não foi possível carregar os horários. Tente de novo.';

/**
 * Mensagem do erro do POST /appointments, perto do botão de enviar. Decide
 * pelo code (hasCode), nunca pelo texto do back; code desconhecido cai no
 * status HTTP. O que não é ApiError (rede caindo) vira a falta de conexão.
 */
export function orderErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return NETWORK_MESSAGE;
  // Lido antes: o hasCode é type guard e, no ramo falso, o TypeScript
  // estreita o error para never.
  const { status } = error;
  if (hasCode(error, 'SLOT_UNAVAILABLE')) return ORDER_MESSAGES.slotTaken;
  if (hasCode(error, 'APPOINTMENT_DUPLICATE')) return ORDER_MESSAGES.duplicate;
  if (
    hasCode(error, 'INSPECTOR_UNAVAILABLE') ||
    hasCode(error, 'INSPECTOR_ADDRESS_MISSING') ||
    hasCode(error, 'INSPECTOR_NOT_FOUND') ||
    hasCode(error, 'PRICE_BELOW_MINIMUM') ||
    hasCode(error, 'INSPECTOR_NOT_VERIFIED')
  ) {
    return ORDER_MESSAGES.inspectorUnavailable;
  }
  if (hasCode(error, 'INVALID_SCHEDULE')) return ORDER_MESSAGES.invalidSchedule;
  if (hasCode(error, 'FORBIDDEN')) return ORDER_MESSAGES.forbidden;
  if (hasCode(error, 'LISTING_NOT_FOUND')) return ORDER_MESSAGES.listingGone;
  if (hasCode(error, 'TRANSACTION_CONFLICT')) {
    return ORDER_MESSAGES.transactionConflict;
  }
  if (hasCode(error, 'EMAIL_NOT_VERIFIED')) {
    return ORDER_MESSAGES.emailNotVerified;
  }
  // Antes do status: o limite da conta também vem com 429.
  if (hasCode(error, 'APPOINTMENT_DAILY_LIMIT')) {
    return ORDER_MESSAGES.dailyLimit;
  }
  if (hasCode(error, 'TOO_MANY_REQUESTS')) return TOO_MANY_ATTEMPTS_MESSAGE;
  if (hasCode(error, 'INTERNAL_ERROR')) return SERVER_MESSAGE;
  // Code desconhecido (ou outro code que a tela não trata): pelo status.
  if (status >= 500) return SERVER_MESSAGE;
  if (status === 429) return TOO_MANY_ATTEMPTS_MESSAGE;
  return ORDER_MESSAGES.generic;
}

/**
 * Mensagem do erro dos horários livres, e se "Tentar de novo" adianta: um
 * 404 ou 409 (avaliador que sumiu, sem preço ou sem endereço) não se resolve
 * tentando de novo.
 */
export function slotsErrorMessage(error: unknown): {
  message: string;
  retry: boolean;
} {
  if (error instanceof ApiError) {
    const { status } = error;
    if (status === 404 || status === 409) {
      return { message: ORDER_MESSAGES.inspectorUnavailable, retry: false };
    }
  }
  return { message: listingsErrorMessage(error, SLOTS_GENERIC), retry: true };
}
