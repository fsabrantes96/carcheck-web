import type { AppointmentAction } from '../../api/enums';
import { formatDeadline } from '../inspectors/slotFormat';
import { appointmentsErrorMessage } from './appointmentsErrorMessage';
import { cancelFailure, type CancelFailure } from './cancelErrorMessage';
import { SCHEDULE_TIME_ZONE } from './scheduleTimeZone';
import type { SellerAppointment } from './sellerTexts';

export type SellerAction = 'accept' | 'decline' | 'cancel';

const MESSAGES: Record<
  SellerAction,
  { needs: AppointmentAction; generic: string; unavailable: string }
> = {
  accept: {
    needs: 'SELLER_ACCEPT',
    generic: 'Não foi possível aprovar o pedido. Tente de novo.',
    unavailable:
      'Este pedido mudou e não pode mais ser aprovado. A lista foi atualizada.',
  },
  decline: {
    needs: 'SELLER_DECLINE',
    generic: 'Não foi possível recusar o pedido. Tente de novo.',
    unavailable:
      'Este pedido mudou e não pode mais ser recusado. A lista foi atualizada.',
  },
  cancel: {
    needs: 'CANCEL',
    generic: 'Não foi possível cancelar a avaliação. Tente de novo.',
    unavailable:
      'Esta avaliação mudou e não pode mais ser cancelada. A lista foi atualizada.',
  },
};

/**
 * Os codes que envelhecem a lista são os mesmos do cancelamento; nos outros
 * erros, muda só a frase genérica de cada ação.
 */
export function sellerActionFailure(
  error: unknown,
  action: SellerAction,
): CancelFailure {
  const failure = cancelFailure(error);
  if (failure.refresh) return failure;
  return {
    refresh: false,
    message: appointmentsErrorMessage(error, MESSAGES[action].generic),
  };
}

/** Mensagem depois de buscar a lista de novo, pelo que ela diz do pedido. */
export function refreshedSellerMessage(
  appointment: SellerAppointment | undefined,
  action: SellerAction,
): string {
  if (appointment === undefined) {
    return 'Não encontramos este pedido. A lista foi atualizada.';
  }
  const { needs, unavailable } = MESSAGES[action];
  return appointment.availableActions.includes(needs)
    ? 'Este pedido mudou. A lista foi atualizada; confira e tente de novo.'
    : unavailable;
}

/** O aviso de sucesso; o da aprovação leva o prazo do avaliador, se vier. */
export function sellerSuccessMessage(
  action: SellerAction,
  expiresAt: string | null,
): string {
  if (action === 'decline') return 'Pedido recusado.';
  if (action === 'cancel') return 'Avaliação cancelada.';
  const deadline =
    expiresAt === null ? '' : formatDeadline(expiresAt, SCHEDULE_TIME_ZONE);
  return deadline === ''
    ? 'Pedido aprovado.'
    : `Pedido aprovado. Agora o avaliador tem até ${deadline} para responder.`;
}
