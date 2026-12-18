import type { AppointmentStatus, Unknown } from '../../api/enums';
import type { BuyerAppointment } from './splitAppointments';

export type BadgeTone = 'warning' | 'verified' | 'neutral';

const EMPTY_BADGE = { label: '', tone: 'neutral' } as const;

/** Versão provisória. */
export const STATUS_BADGES: Record<
  AppointmentStatus | Unknown,
  { label: string; tone: BadgeTone }
> = {
  AWAITING_SELLER: EMPTY_BADGE,
  REQUESTED: EMPTY_BADGE,
  ACCEPTED: EMPTY_BADGE,
  AWAITING_PAYMENT: EMPTY_BADGE,
  PAID: EMPTY_BADGE,
  REPORT_SUBMITTED: EMPTY_BADGE,
  DISPUTED: EMPTY_BADGE,
  COMPLETED: EMPTY_BADGE,
  DECLINED: EMPTY_BADGE,
  CANCELLED: EMPTY_BADGE,
  EXPIRED: EMPTY_BADGE,
  UNKNOWN: EMPTY_BADGE,
};

/** Versão provisória. */
export function statusLine(
  appointment: BuyerAppointment,
  now: number,
): string | null {
  void appointment;
  void now;
  return '';
}

/** Versão provisória. */
export function placeLine(
  appointment: BuyerAppointment,
  now: number,
): string | null {
  void appointment;
  void now;
  return '';
}

/** Versão provisória. */
export function priceLine(appointment: BuyerAppointment): string {
  void appointment;
  return '';
}
