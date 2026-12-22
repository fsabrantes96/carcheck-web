import type { InspectorAppointment } from '../appointments/inspectorTexts';

/** A entrada "Enviar laudo" de um cartão (provisório). */
export function ReportEntry({
  appointment,
  now,
}: {
  appointment: InspectorAppointment;
  now: number;
}) {
  void appointment;
  void now;
  return null;
}
