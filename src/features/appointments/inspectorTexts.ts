import type { AppointmentStatus, Unknown } from '../../api/enums';
import type { components } from '../../api/schema';
import type { BadgeTone } from './appointmentTexts';

export type InspectorAppointment =
  components['schemas']['InspectorAppointmentResponseDto'];

// Versão provisória, para os testes falharem por asserção.
export const INSPECTOR_BADGES = {} as Record<
  AppointmentStatus | Unknown,
  { label: string; tone: BadgeTone }
>;

export function inspectorStatusLine(
  appointment: InspectorAppointment,
  now: number,
): string | null {
  void appointment;
  void now;
  return '';
}

export function inspectorPriceLine(
  appointment: InspectorAppointment,
): string | null {
  void appointment;
  return '';
}
