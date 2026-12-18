import type { CancelFailure } from './cancelErrorMessage';
import type { SellerAppointment } from './sellerTexts';

export type SellerAction = 'accept' | 'decline' | 'cancel';

export function sellerActionFailure(
  error: unknown,
  action: SellerAction,
): CancelFailure {
  void error;
  void action;
  return { refresh: false, message: '' };
}

export function refreshedSellerMessage(
  appointment: SellerAppointment | undefined,
  action: SellerAction,
): string {
  void appointment;
  void action;
  return '';
}
