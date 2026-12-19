import {
  APPOINTMENT_STATUSES,
  knownOr,
  type AppointmentStatus,
  type Unknown,
} from '../../api/enums';
import type { components } from '../../api/schema';

export type BuyerAppointment =
  components['schemas']['BuyerAppointmentResponseDto'];

/**
 * Se o pedido ainda está em aberto em cada estado; um estado novo no contrato
 * não compila sem entrada.
 */
const IS_OPEN: Record<AppointmentStatus | Unknown, boolean> = {
  AWAITING_SELLER: true,
  REQUESTED: true,
  ACCEPTED: true,
  AWAITING_PAYMENT: true,
  PAID: true,
  REPORT_SUBMITTED: false,
  DISPUTED: false,
  COMPLETED: false,
  DECLINED: false,
  CANCELLED: false,
  EXPIRED: false,
  UNKNOWN: false,
};

/** O que a separação lê de um pedido, de qualquer papel. */
export type Schedulable = Pick<
  BuyerAppointment,
  'status' | 'startsAt' | 'endsAt'
>;

/** Em aberto e ainda sem terminar em `now` (milissegundos). */
export function isUpcoming(appointment: Schedulable, now: number): boolean {
  const status = knownOr(appointment.status, APPOINTMENT_STATUSES);
  return IS_OPEN[status] && Date.parse(appointment.endsAt) > now;
}

/**
 * Separa os pedidos em Próximos (do mais cedo ao mais tarde) e Anteriores
 * (todo o resto, do mais tarde ao mais cedo).
 */
export function splitAppointments<T extends Schedulable>(
  items: readonly T[],
  now: number,
): { upcoming: T[]; past: T[] } {
  const upcoming: T[] = [];
  const past: T[] = [];
  for (const item of items) {
    (isUpcoming(item, now) ? upcoming : past).push(item);
  }
  const byStart = (a: T, b: T) =>
    Date.parse(a.startsAt) - Date.parse(b.startsAt);
  upcoming.sort(byStart);
  past.sort((a, b) => byStart(b, a));
  return { upcoming, past };
}
