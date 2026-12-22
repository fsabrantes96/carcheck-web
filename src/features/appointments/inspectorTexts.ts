import {
  APPOINTMENT_ACTORS,
  APPOINTMENT_STATUSES,
  knownOr,
  type AppointmentStatus,
  type Unknown,
} from '../../api/enums';
import type { components } from '../../api/schema';
import { formatPrice } from '../listings/format';
import {
  COMPLETED_LINE,
  deadlineLine,
  PRICE_KINDS,
  STATUS_BADGES,
  type BadgeTone,
} from './appointmentTexts';

export type InspectorAppointment =
  components['schemas']['InspectorAppointmentResponseDto'];

/**
 * Selo de cada estado para o avaliador; um estado novo no contrato não compila
 * sem entrada. O desconhecido é o mesmo do comprador.
 */
export const INSPECTOR_BADGES: Record<
  AppointmentStatus | Unknown,
  { label: string; tone: BadgeTone }
> = {
  AWAITING_SELLER: { label: 'Aguardando o vendedor', tone: 'warning' },
  REQUESTED: { label: 'Aguardando você', tone: 'warning' },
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

/**
 * Se o avaliador vê "Cancelar avaliação". Quando dá para recusar, o cancelar
 * some: cancelar ali diria ao comprador que o avaliador cancelou um pedido que
 * ele nem aceitou.
 */
export function inspectorCanCancel({
  availableActions,
}: Pick<InspectorAppointment, 'availableActions'>): boolean {
  return (
    !availableActions.includes('DECLINE') && availableActions.includes('CANCEL')
  );
}

/** Avaliação confirmada cujo horário terminou; a agenda usa a mesma frase. */
export const ENDED_LINE = 'O horário da avaliação já passou.';

type InspectorLine = (
  appointment: InspectorAppointment,
  now: number,
) => string | null;

const NO_LINE: InspectorLine = () => null;

/** A situação em cada estado; um estado novo não compila sem entrada. */
const INSPECTOR_LINES: Record<AppointmentStatus | Unknown, InspectorLine> = {
  AWAITING_SELLER: ({ expiresAt }, now) =>
    deadlineLine(
      expiresAt,
      now,
      (deadline) =>
        `O vendedor tem até ${deadline} para responder. Depois, o pedido chega para você.`,
      'Aguardando a resposta do vendedor.',
    ),
  REQUESTED: ({ expiresAt }, now) =>
    deadlineLine(
      expiresAt,
      now,
      (deadline) => `Você tem até ${deadline} para responder.`,
      'Aguardando a sua resposta.',
    ),
  ACCEPTED: ({ endsAt }, now) =>
    Date.parse(endsAt) <= now
      ? ENDED_LINE
      : 'Avaliação confirmada. O comprador e o vendedor levam o carro ao seu endereço no dia e horário marcados.',
  AWAITING_PAYMENT: NO_LINE,
  PAID: NO_LINE,
  REPORT_SUBMITTED: NO_LINE,
  DISPUTED: NO_LINE,
  COMPLETED: () => COMPLETED_LINE,
  DECLINED: ({ endedBy }) => {
    const actor = knownOr(endedBy, APPOINTMENT_ACTORS);
    if (actor === 'INSPECTOR') return 'Você recusou o pedido.';
    if (actor === 'SELLER') return 'O vendedor recusou o pedido.';
    return 'O pedido foi recusado.';
  },
  CANCELLED: ({ endedBy }) => {
    const actor = knownOr(endedBy, APPOINTMENT_ACTORS);
    if (actor === 'INSPECTOR') return 'Você cancelou a avaliação.';
    if (actor === 'BUYER') return 'O comprador cancelou o pedido.';
    if (actor === 'SELLER') return 'O vendedor cancelou a avaliação.';
    return 'O pedido foi cancelado.';
  },
  EXPIRED: () => 'O prazo para resposta acabou.',
  UNKNOWN: NO_LINE,
};

/** A situação do pedido em uma frase, ou null quando o estado não tem uma. */
export function inspectorStatusLine(
  appointment: InspectorAppointment,
  now: number,
): string | null {
  const status = knownOr(appointment.status, APPOINTMENT_STATUSES);
  return INSPECTOR_LINES[status](appointment, now);
}

/**
 * O valor que o comprador paga ao avaliador, ou null quando o pedido foi
 * encerrado sem avaliação. A comissão e o repasse não são mostrados.
 */
export function inspectorPriceLine(
  appointment: InspectorAppointment,
): string | null {
  const kind = PRICE_KINDS[knownOr(appointment.status, APPOINTMENT_STATUSES)];
  if (kind === 'none') return null;
  const price = formatPrice(appointment.priceCents);
  return kind === 'paid'
    ? `${price}, pago pelo comprador`
    : `${price}, pago pelo comprador no dia`;
}
