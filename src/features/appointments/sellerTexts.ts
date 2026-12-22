import {
  APPOINTMENT_ACTORS,
  APPOINTMENT_STATUSES,
  knownOr,
  type AppointmentStatus,
  type Unknown,
} from '../../api/enums';
import type { components } from '../../api/schema';
import {
  answerLine,
  COMPLETED_LINE,
  deadlineLine,
  STATUS_BADGES,
  type BadgeTone,
} from './appointmentTexts';

export type SellerAppointment =
  components['schemas']['SellerAppointmentResponseDto'];

/**
 * Selo de cada estado para o vendedor; um estado novo no contrato não compila
 * sem entrada. O desconhecido é o mesmo do comprador.
 */
export const SELLER_BADGES: Record<
  AppointmentStatus | Unknown,
  { label: string; tone: BadgeTone }
> = {
  AWAITING_SELLER: { label: 'Aguardando você', tone: 'warning' },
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
  UNKNOWN: STATUS_BADGES.UNKNOWN,
};

type SellerLine = (
  appointment: SellerAppointment,
  now: number,
) => string | null;

const NO_LINE: SellerLine = () => null;

/** A situação em cada estado; um estado novo não compila sem entrada. */
const SELLER_LINES: Record<AppointmentStatus | Unknown, SellerLine> = {
  AWAITING_SELLER: ({ expiresAt }, now) =>
    deadlineLine(
      expiresAt,
      now,
      (deadline) => `Você tem até ${deadline} para aprovar ou recusar.`,
      'Aguardando a sua resposta.',
    ),
  REQUESTED: ({ expiresAt }, now) => answerLine('avaliador', expiresAt, now),
  ACCEPTED: ({ endsAt, meetingAddress }, now) => {
    if (Date.parse(endsAt) <= now) return 'O horário da avaliação já passou.';
    // Sem endereço registrado, não há "endereço abaixo" para apontar.
    return meetingAddress === null
      ? 'Avaliação confirmada. Leve o carro no dia e horário marcados e acompanhe a avaliação.'
      : 'Avaliação confirmada. Leve o carro ao endereço abaixo no dia e horário marcados e acompanhe a avaliação.';
  },
  AWAITING_PAYMENT: NO_LINE,
  PAID: NO_LINE,
  REPORT_SUBMITTED: NO_LINE,
  DISPUTED: NO_LINE,
  COMPLETED: () => COMPLETED_LINE,
  DECLINED: ({ endedBy }) => {
    const actor = knownOr(endedBy, APPOINTMENT_ACTORS);
    if (actor === 'SELLER') return 'Você recusou o pedido.';
    if (actor === 'INSPECTOR') return 'O avaliador recusou o pedido.';
    return 'O pedido foi recusado.';
  },
  CANCELLED: ({ endedBy }) => {
    const actor = knownOr(endedBy, APPOINTMENT_ACTORS);
    if (actor === 'SELLER') return 'Você cancelou a avaliação.';
    if (actor === 'BUYER') return 'O comprador cancelou o pedido.';
    if (actor === 'INSPECTOR') return 'O avaliador cancelou o pedido.';
    return 'O pedido foi cancelado.';
  },
  EXPIRED: () => 'O prazo para resposta acabou.',
  UNKNOWN: NO_LINE,
};

/** A situação do pedido em uma frase, ou null quando o estado não tem uma. */
export function sellerStatusLine(
  appointment: SellerAppointment,
  now: number,
): string | null {
  const status = knownOr(appointment.status, APPOINTMENT_STATUSES);
  return SELLER_LINES[status](appointment, now);
}
