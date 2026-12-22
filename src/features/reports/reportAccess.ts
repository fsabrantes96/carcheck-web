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
 * Decide se o laudo pode ser enviado (provisório). `now` é o dataUpdatedAt da
 * consulta.
 */
export function reportAccess(
  appointment: AnyAppointment,
  now: number,
): ReportAccess {
  void appointment;
  void now;
  return { kind: 'unavailable' };
}
