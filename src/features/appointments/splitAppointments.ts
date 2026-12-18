import type { components } from '../../api/schema';

export type BuyerAppointment =
  components['schemas']['BuyerAppointmentResponseDto'];

/** Versão provisória. */
export function splitAppointments(
  items: readonly BuyerAppointment[],
  now: number,
): { upcoming: BuyerAppointment[]; past: BuyerAppointment[] } {
  void items;
  void now;
  return { upcoming: [], past: [] };
}
