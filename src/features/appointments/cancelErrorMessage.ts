import type { BuyerAppointment } from './splitAppointments';

export type CancelFailure =
  { refresh: true } | { refresh: false; message: string };

/** Versão provisória: ainda não decide nada. */
export function cancelFailure(error: unknown): CancelFailure {
  return { refresh: false, message: typeof error };
}

/** Versão provisória: ainda não decide nada. */
export function refreshedCancelMessage(
  appointment: BuyerAppointment | undefined,
): string {
  return typeof appointment;
}
