import {
  APPOINTMENT_STATUSES,
  knownOr,
  type AppointmentStatus,
} from '../../api/enums';
import type { components } from '../../api/schema';

export type BuyerAppointment =
  components['schemas']['BuyerAppointmentResponseDto'];

/** Estados em que o pedido ainda está em aberto. */
const OPEN_STATUSES: readonly AppointmentStatus[] = [
  'AWAITING_SELLER',
  'REQUESTED',
  'ACCEPTED',
  'AWAITING_PAYMENT',
  'PAID',
];

/** Em aberto e ainda sem terminar em `now` (milissegundos). */
export function isUpcoming(
  appointment: BuyerAppointment,
  now: number,
): boolean {
  const status = knownOr(appointment.status, APPOINTMENT_STATUSES);
  return (
    status !== 'UNKNOWN' &&
    OPEN_STATUSES.includes(status) &&
    Date.parse(appointment.endsAt) > now
  );
}

/**
 * Separa os pedidos em Próximos (do mais cedo ao mais tarde) e Anteriores
 * (todo o resto, do mais tarde ao mais cedo).
 */
export function splitAppointments(
  items: readonly BuyerAppointment[],
  now: number,
): { upcoming: BuyerAppointment[]; past: BuyerAppointment[] } {
  const upcoming: BuyerAppointment[] = [];
  const past: BuyerAppointment[] = [];
  for (const item of items) {
    (isUpcoming(item, now) ? upcoming : past).push(item);
  }
  const byStart = (a: BuyerAppointment, b: BuyerAppointment) =>
    Date.parse(a.startsAt) - Date.parse(b.startsAt);
  upcoming.sort(byStart);
  past.sort((a, b) => byStart(b, a));
  return { upcoming, past };
}
