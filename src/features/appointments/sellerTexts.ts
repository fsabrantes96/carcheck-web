import type { AppointmentStatus, Unknown } from '../../api/enums';
import type { components } from '../../api/schema';
import type { BadgeTone } from './appointmentTexts';

export type SellerAppointment =
  components['schemas']['SellerAppointmentResponseDto'];

const EMPTY: { label: string; tone: BadgeTone } = {
  label: '',
  tone: 'neutral',
};

export const SELLER_BADGES: Record<
  AppointmentStatus | Unknown,
  { label: string; tone: BadgeTone }
> = {
  AWAITING_SELLER: EMPTY,
  REQUESTED: EMPTY,
  ACCEPTED: EMPTY,
  AWAITING_PAYMENT: EMPTY,
  PAID: EMPTY,
  REPORT_SUBMITTED: EMPTY,
  DISPUTED: EMPTY,
  COMPLETED: EMPTY,
  DECLINED: EMPTY,
  CANCELLED: EMPTY,
  EXPIRED: EMPTY,
  UNKNOWN: EMPTY,
};

export function sellerStatusLine(
  appointment: SellerAppointment,
  now: number,
): string | null {
  void appointment;
  void now;
  return '';
}
