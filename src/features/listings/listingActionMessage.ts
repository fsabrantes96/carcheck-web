import type { ListingAction } from './listingActions';

/** O que fazer com um erro da ação: buscar a lista de novo, ou a mensagem. */
export type ListingFailure =
  { refresh: true } | { refresh: false; message: string };

export function listingActionFailure(
  error: unknown,
  action: ListingAction,
): ListingFailure {
  return error === action ? { refresh: true } : { refresh: false, message: '' };
}

/** Mensagem depois de buscar a lista de novo, pelo anúncio que ela traz. */
export function refreshedListingMessage(
  listed: { status: unknown } | undefined,
  action: ListingAction,
): string {
  return listed === undefined || action === undefined ? '' : '';
}

/** O aviso de sucesso de cada ação. */
export function listingSuccessMessage(action: ListingAction): string {
  return action === undefined ? '' : '';
}
