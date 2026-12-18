import { hasCode } from '../../api/errors';
import { appointmentsErrorMessage } from './appointmentsErrorMessage';
import type { BuyerAppointment } from './splitAppointments';

const GENERIC_MESSAGE = 'Não foi possível cancelar o pedido. Tente de novo.';

/**
 * O que fazer com um erro do cancelamento: ou a lista está velha e precisa
 * ser buscada de novo antes da mensagem, ou a mensagem já é conhecida.
 */
export type CancelFailure =
  { refresh: true } | { refresh: false; message: string };

/**
 * Decide pelo code, nunca pelo texto do back. Fora dos codes que envelhecem a
 * lista, valem as mensagens de rede, 429 e 500 da lista, com outra genérica.
 */
export function cancelFailure(error: unknown): CancelFailure {
  if (
    hasCode(error, 'INVALID_STATE') ||
    hasCode(error, 'APPOINTMENT_EXPIRED') ||
    hasCode(error, 'STATE_CHANGED') ||
    hasCode(error, 'APPOINTMENT_NOT_FOUND')
  ) {
    return { refresh: true };
  }
  return {
    refresh: false,
    message: appointmentsErrorMessage(error, GENERIC_MESSAGE),
  };
}

/**
 * Mensagem depois de buscar a lista de novo, pelo que ela diz do pedido:
 * ainda cancelável, sem CANCEL, ou fora dela.
 */
export function refreshedCancelMessage(
  appointment: BuyerAppointment | undefined,
): string {
  if (appointment === undefined) {
    return 'Não encontramos este pedido. A lista foi atualizada.';
  }
  return appointment.availableActions.includes('CANCEL')
    ? 'Este pedido mudou. A lista foi atualizada; confira e tente de novo.'
    : 'Este pedido mudou e não pode mais ser cancelado. A lista foi atualizada.';
}
