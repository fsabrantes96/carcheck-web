import type { AppointmentAction } from '../../api/enums';
import { hasCode } from '../../api/errors';
import { appointmentsErrorMessage } from './appointmentsErrorMessage';
import { cancelFailure, type CancelFailure } from './cancelErrorMessage';
import {
  inspectorCanCancel,
  type InspectorAppointment,
} from './inspectorTexts';

export type InspectorAction = 'accept' | 'decline' | 'cancel';

const MESSAGES: Record<
  InspectorAction,
  { needs: AppointmentAction; generic: string; unavailable: string }
> = {
  accept: {
    needs: 'ACCEPT',
    generic: 'Não foi possível aceitar o pedido. Tente de novo.',
    unavailable:
      'Este pedido mudou e não pode mais ser aceito. A lista foi atualizada.',
  },
  decline: {
    needs: 'DECLINE',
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

/** Os codes que só o aceite tem, com mensagem própria. */
function acceptMessage(error: unknown): string | null {
  if (hasCode(error, 'SLOT_UNAVAILABLE')) {
    return 'Você já tem uma avaliação confirmada neste horário.';
  }
  if (hasCode(error, 'INSPECTOR_NOT_VERIFIED')) {
    return 'Seu perfil precisa estar verificado para aceitar pedidos.';
  }
  if (hasCode(error, 'TRANSACTION_CONFLICT')) {
    return 'Não foi possível aceitar agora. Tente de novo em instantes.';
  }
  return null;
}

/**
 * Os codes que envelhecem a lista são os mesmos do cancelamento. Nos outros
 * erros, a mensagem própria do aceite ou a da lista, com a genérica da ação.
 */
export function inspectorActionFailure(
  error: unknown,
  action: InspectorAction,
): CancelFailure {
  const failure = cancelFailure(error);
  if (failure.refresh) return failure;
  const own = action === 'accept' ? acceptMessage(error) : null;
  return {
    refresh: false,
    message: own ?? appointmentsErrorMessage(error, MESSAGES[action].generic),
  };
}

/** Mensagem depois de buscar a lista de novo, pelo que ela diz do pedido. */
export function refreshedInspectorMessage(
  appointment: InspectorAppointment | undefined,
  action: InspectorAction,
): string {
  if (appointment === undefined) {
    return 'Não encontramos este pedido. A lista foi atualizada.';
  }
  const { needs, unavailable } = MESSAGES[action];
  // No cancelar vale a regra do botão: sem ele, não há o que tentar de novo.
  const available =
    action === 'cancel'
      ? inspectorCanCancel(appointment)
      : appointment.availableActions.includes(needs);
  return available
    ? 'Este pedido mudou. A lista foi atualizada; confira e tente de novo.'
    : unavailable;
}

const SUCCESS_MESSAGES: Record<InspectorAction, string> = {
  accept: 'Pedido aceito. A avaliação está confirmada.',
  decline: 'Pedido recusado.',
  cancel: 'Avaliação cancelada.',
};

/** O aviso de sucesso de cada ação. */
export function inspectorSuccessMessage(action: InspectorAction): string {
  return SUCCESS_MESSAGES[action];
}
