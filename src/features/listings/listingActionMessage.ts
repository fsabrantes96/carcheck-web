import { hasCode } from '../../api/errors';
import { appointmentsErrorMessage } from '../appointments/appointmentsErrorMessage';
import { listingButtons, type ListingAction } from './listingActions';
import { LISTING_NOT_FOUND_MESSAGE } from './updateListingErrorMessage';

/** O que fazer com um erro da ação: buscar a lista de novo, ou a mensagem. */
export type ListingFailure =
  { refresh: true } | { refresh: false; message: string };

const GENERIC: Record<ListingAction, string> = {
  pause: 'Não foi possível pausar o anúncio. Tente de novo.',
  activate: 'Não foi possível reativar o anúncio. Tente de novo.',
  markSold: 'Não foi possível marcar o anúncio como vendido. Tente de novo.',
  archive: 'Não foi possível excluir o anúncio. Tente de novo.',
};

const SUCCESS: Record<ListingAction, string> = {
  pause: 'Anúncio pausado.',
  activate: 'Anúncio reativado.',
  markSold: 'Anúncio marcado como vendido.',
  archive: 'Anúncio excluído.',
};

const PAID_MESSAGE =
  'Este anúncio tem uma avaliação paga em andamento. Não é possível pausar, vender ou excluir agora.';
const CONFLICT_MESSAGE =
  'Não foi possível concluir agora. Tente de novo em instantes.';

/** No cartão, quando a busca da lista, depois do erro, também falhou. */
export const LIST_REFRESH_FAILED_MESSAGE =
  'Não foi possível atualizar a lista. Tente de novo.';

/** O aviso do topo, quando o anúncio saiu da lista depois do erro. */
export const LISTING_GONE_MESSAGE = 'Não encontramos este anúncio.';

/**
 * Decide pelo code, nunca pelo texto do back. Os codes que dizem que a lista
 * envelheceu pedem a busca antes da mensagem; os outros têm a mensagem já
 * conhecida, e o resto cai nas comuns (rede, 429, 500) ou na frase da ação.
 */
export function listingActionFailure(
  error: unknown,
  action: ListingAction,
): ListingFailure {
  if (
    hasCode(error, 'INVALID_STATE') ||
    hasCode(error, 'STATE_CHANGED') ||
    hasCode(error, 'LISTING_NOT_FOUND')
  ) {
    return { refresh: true };
  }
  if (hasCode(error, 'FORBIDDEN')) {
    return { refresh: false, message: LISTING_NOT_FOUND_MESSAGE };
  }
  if (hasCode(error, 'LISTING_HAS_PAID_APPOINTMENT')) {
    return { refresh: false, message: PAID_MESSAGE };
  }
  if (hasCode(error, 'TRANSACTION_CONFLICT')) {
    return { refresh: false, message: CONFLICT_MESSAGE };
  }
  return {
    refresh: false,
    message: appointmentsErrorMessage(error, GENERIC[action]),
  };
}

/**
 * Mensagem depois de buscar a lista de novo. O anúncio não tem
 * availableActions: "ainda disponível" é a tabela de botões do status novo.
 */
export function refreshedListingMessage(
  listed: { status: unknown } | undefined,
  action: ListingAction,
): string {
  if (listed === undefined) return LISTING_GONE_MESSAGE;
  return listingButtons(listed.status).includes(action)
    ? 'Este anúncio mudou. A lista foi atualizada; confira e tente de novo.'
    : 'Este anúncio mudou e esta ação não está mais disponível.';
}

/** O aviso de sucesso de cada ação. */
export function listingSuccessMessage(action: ListingAction): string {
  return SUCCESS[action];
}
