import type { components } from '../../api/schema';

type Slot = components['schemas']['AvailableSlotDto'];

export interface SlotChoice {
  /** O startsAt exatamente como veio da API. */
  startsAt: string;
  /** "14:00", no fuso da grade. */
  label: string;
}

export interface DayGroup {
  /** aaaa-mm-dd no fuso da grade. */
  key: string;
  /** "Ter 16". */
  label: string;
  slots: SlotChoice[];
}

// Versão provisória: devolve valor errado até a implementação.

/**
 * Agrupa os horários por dia no fuso da grade (nunca no do navegador).
 * Devolve null quando o fuso não é válido.
 */
export function groupSlotsByDay(
  slots: readonly Slot[],
  timeZone: string,
): DayGroup[] | null {
  void slots;
  void timeZone;
  return [];
}

/** "Ter 16 · 14:00", no fuso da grade. */
export function formatSlotWhen(startsAt: string, timeZone: string): string {
  void startsAt;
  void timeZone;
  return '';
}

/** "dd/mm às hh:mm", no fuso da grade. */
export function formatDeadline(iso: string, timeZone: string): string {
  void iso;
  void timeZone;
  return '';
}
