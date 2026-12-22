import {
  APPOINTMENT_ACTORS,
  APPOINTMENT_STATUSES,
  knownOr,
  type AppointmentStatus,
  type Unknown,
} from '../../api/enums';
import { formatDeadline } from '../inspectors/slotFormat';
import { formatPrice } from '../listings/format';
import { SCHEDULE_TIME_ZONE } from './scheduleTimeZone';
import {
  isUpcoming,
  type BuyerAppointment,
  type Schedulable,
} from './splitAppointments';

export type BadgeTone = 'warning' | 'verified' | 'neutral';

/** Selo de cada estado; um estado novo no contrato não compila sem entrada. */
export const STATUS_BADGES: Record<
  AppointmentStatus | Unknown,
  { label: string; tone: BadgeTone }
> = {
  AWAITING_SELLER: { label: 'Aguardando o vendedor', tone: 'warning' },
  REQUESTED: { label: 'Aguardando o avaliador', tone: 'warning' },
  ACCEPTED: { label: 'Confirmado', tone: 'verified' },
  AWAITING_PAYMENT: { label: 'Aguardando pagamento', tone: 'warning' },
  PAID: { label: 'Pago', tone: 'verified' },
  REPORT_SUBMITTED: { label: 'Laudo enviado', tone: 'neutral' },
  DISPUTED: { label: 'Em disputa', tone: 'warning' },
  COMPLETED: { label: 'Concluído', tone: 'neutral' },
  DECLINED: { label: 'Recusado', tone: 'neutral' },
  CANCELLED: { label: 'Cancelado', tone: 'neutral' },
  EXPIRED: { label: 'Expirado', tone: 'neutral' },
  UNKNOWN: { label: 'Situação não reconhecida', tone: 'neutral' },
};

/**
 * Linha de um estado com prazo: `pending` enquanto ele corre, o aviso de que
 * acabou depois, e `without` quando não há prazo para mostrar.
 */
export function deadlineLine(
  expiresAt: string | null,
  now: number,
  pending: (deadline: string) => string,
  without: string,
): string {
  const deadline =
    expiresAt === null ? '' : formatDeadline(expiresAt, SCHEDULE_TIME_ZONE);
  if (expiresAt === null || deadline === '') return without;
  return Date.parse(expiresAt) <= now
    ? `O prazo para resposta acabou em ${deadline}.`
    : pending(deadline);
}

/** Linha de quem precisa responder. */
export function answerLine(
  who: 'vendedor' | 'avaliador',
  expiresAt: string | null,
  now: number,
): string {
  return deadlineLine(
    expiresAt,
    now,
    (deadline) => `O ${who} tem até ${deadline} para responder.`,
    `Aguardando a resposta do ${who}.`,
  );
}

/** A situação de COMPLETED, igual nas três abas. */
export const COMPLETED_LINE =
  'Avaliação concluída. O laudo já está disponível.';

/** A situação do pedido em uma frase, ou null quando o estado não tem uma. */
export function statusLine(
  appointment: BuyerAppointment,
  now: number,
): string | null {
  const endedBy = knownOr(appointment.endedBy, APPOINTMENT_ACTORS);
  switch (knownOr(appointment.status, APPOINTMENT_STATUSES)) {
    case 'AWAITING_SELLER':
      return answerLine('vendedor', appointment.expiresAt, now);
    case 'REQUESTED':
      return answerLine('avaliador', appointment.expiresAt, now);
    case 'ACCEPTED':
      return Date.parse(appointment.endsAt) <= now
        ? 'O horário da avaliação já passou.'
        : 'Pedido confirmado. Pague direto ao avaliador no dia.';
    case 'DECLINED':
      if (endedBy === 'SELLER') return 'O vendedor recusou o pedido.';
      if (endedBy === 'INSPECTOR') return 'O avaliador recusou o pedido.';
      return 'O pedido foi recusado.';
    case 'CANCELLED':
      if (endedBy === 'BUYER') return 'Você cancelou o pedido.';
      if (endedBy === 'SELLER') return 'O vendedor cancelou o pedido.';
      if (endedBy === 'INSPECTOR') return 'O avaliador cancelou o pedido.';
      return 'O pedido foi cancelado.';
    case 'EXPIRED':
      return 'O prazo para resposta acabou.';
    case 'COMPLETED':
      return COMPLETED_LINE;
    default:
      return null;
  }
}

/**
 * Onde é a avaliação, pelo que a resposta traz: o endereço, se vier; senão o
 * bairro, só enquanto o pedido está em Próximos.
 */
export function placeLine(
  appointment: Schedulable &
    Pick<BuyerAppointment, 'meetingAddress' | 'meetingArea'>,
  now: number,
): string | null {
  const { meetingAddress, meetingArea } = appointment;
  if (meetingAddress !== null) return `Local: ${meetingAddress}`;
  if (meetingArea === null || !isUpcoming(appointment, now)) return null;
  const { neighborhood, city, state } = meetingArea;
  return `Bairro da avaliação: ${neighborhood}, ${city} - ${state}`;
}

/**
 * O que o valor é em cada estado: nada a pagar, a pagar ou pago. Um estado
 * novo no contrato não compila sem entrada.
 */
export const PRICE_KINDS: Record<
  AppointmentStatus | Unknown,
  'none' | 'due' | 'paid'
> = {
  AWAITING_SELLER: 'due',
  REQUESTED: 'due',
  ACCEPTED: 'due',
  AWAITING_PAYMENT: 'due',
  PAID: 'due',
  REPORT_SUBMITTED: 'due',
  DISPUTED: 'due',
  COMPLETED: 'paid',
  DECLINED: 'none',
  CANCELLED: 'none',
  EXPIRED: 'none',
  UNKNOWN: 'due',
};

/**
 * O valor pago direto ao avaliador, ou null quando o pedido foi encerrado sem
 * avaliação e não há o que pagar.
 */
export function priceLine(appointment: BuyerAppointment): string | null {
  const kind = PRICE_KINDS[knownOr(appointment.status, APPOINTMENT_STATUSES)];
  if (kind === 'none') return null;
  const price = formatPrice(appointment.priceCents);
  return kind === 'paid'
    ? `${price}, pago ao avaliador`
    : `${price} ao avaliador`;
}
