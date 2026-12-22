import { APPOINTMENT_STATUSES, knownOr } from '../../api/enums';
import type { components } from '../../api/schema';

type Schemas = components['schemas'];
export type AnyAppointment = Schemas['AppointmentResponseDto'];
export type InspectorAppointment = Schemas['InspectorAppointmentResponseDto'];

/** O que a tela e a entrada "Enviar laudo" fazem com um agendamento. */
export type ReportAccess =
  | { kind: 'form'; appointment: InspectorAppointment }
  | { kind: 'too-early'; startsAt: string }
  | { kind: 'not-inspector' }
  | { kind: 'sent' }
  | { kind: 'unavailable' };

/**
 * Decide se o laudo pode ser enviado. É o único lugar que compara o horário:
 * a tela e a entrada nos cartões usam esta função. `now` é o dataUpdatedAt da
 * consulta. O que vale é a ação COMPLETE_WITH_REPORT, nunca o status; o status
 * só distingue "já enviado" de "não pode receber laudo". Um startsAt que não
 * é data não bloqueia: o back confere o horário de novo.
 */
export function reportAccess(
  appointment: AnyAppointment,
  now: number,
): ReportAccess {
  if (appointment.myRole !== 'INSPECTOR') return { kind: 'not-inspector' };
  if (!appointment.availableActions.includes('COMPLETE_WITH_REPORT')) {
    return appointment.status === 'COMPLETED'
      ? { kind: 'sent' }
      : { kind: 'unavailable' };
  }
  if (Date.parse(appointment.startsAt) > now) {
    return { kind: 'too-early', startsAt: appointment.startsAt };
  }
  return { kind: 'form', appointment };
}

/**
 * O cartão mostra a entrada "Ver laudo"? É a única entrada que sai do status, e
 * não do availableActions: o contrato não tem uma ação de "ler laudo", e
 * COMPLETED só é alcançado pelo envio do laudo.
 */
export function canViewReport(
  appointment: Pick<AnyAppointment, 'status'>,
): boolean {
  return knownOr(appointment.status, APPOINTMENT_STATUSES) === 'COMPLETED';
}

/** O cartão mostra a entrada "Enviar laudo" (link ou botão desabilitado)? */
export function hasReportEntry(access: ReportAccess): boolean {
  return access.kind === 'form' || access.kind === 'too-early';
}
