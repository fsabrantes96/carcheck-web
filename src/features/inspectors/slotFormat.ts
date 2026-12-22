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

// Nomes próprios, e não os do Intl: não dependem dos dados de ICU do
// navegador. O índice é o dia da semana, com domingo em 0.
export const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const EN_WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

interface Parts {
  year: string;
  month: string;
  day: string;
  hour: string;
  minute: string;
  weekday: string;
}

const formatters = new Map<string, Intl.DateTimeFormat>();

/** Formatador do fuso, ou null se o nome não for um fuso válido. */
function formatterFor(timeZone: string): Intl.DateTimeFormat | null {
  const cached = formatters.get(timeZone);
  if (cached) return cached;
  try {
    // en-US só para ter partes previsíveis; os textos saem dos nossos nomes.
    // hourCycle h23: a meia-noite é 00, e não 24.
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      weekday: 'short',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    });
    formatters.set(timeZone, formatter);
    return formatter;
  } catch {
    return null;
  }
}

/** Partes da data no fuso dado; lança RangeError com uma data inválida. */
function partsOf(formatter: Intl.DateTimeFormat, iso: string): Parts {
  const parts: Record<string, string> = {};
  for (const part of formatter.formatToParts(new Date(iso))) {
    parts[part.type] = part.value;
  }
  return parts as unknown as Parts;
}

/**
 * Partes da data no fuso dado, ou null se o fuso ou a data não forem
 * válidos.
 */
export function zonedParts(iso: string, timeZone: string): Parts | null {
  const formatter = formatterFor(timeZone);
  if (!formatter) return null;
  try {
    return partsOf(formatter, iso);
  } catch {
    return null;
  }
}

function weekdayName(parts: Parts): string {
  return WEEKDAYS[EN_WEEKDAYS.indexOf(parts.weekday)] ?? '';
}

function dayLabel(parts: Parts): string {
  return `${weekdayName(parts)} ${Number(parts.day)}`;
}

function timeLabel(parts: Parts): string {
  return `${parts.hour}:${parts.minute}`;
}

/**
 * Agrupa os horários por dia no fuso da grade (nunca no do navegador).
 * Devolve null quando o fuso não é válido, ou um horário não é uma data.
 */
export function groupSlotsByDay(
  slots: readonly Slot[],
  timeZone: string,
): DayGroup[] | null {
  const formatter = formatterFor(timeZone);
  if (!formatter) return null;
  try {
    const groups = new Map<string, DayGroup>();
    for (const slot of slots) {
      const parts = partsOf(formatter, slot.startsAt);
      const key = `${parts.year}-${parts.month}-${parts.day}`;
      let group = groups.get(key);
      if (!group) {
        group = { key, label: dayLabel(parts), slots: [] };
        groups.set(key, group);
      }
      group.slots.push({ startsAt: slot.startsAt, label: timeLabel(parts) });
    }
    return [...groups.values()];
  } catch {
    return null;
  }
}

/** "Ter 16 · 14:00", no fuso da grade; texto vazio se não der para formatar. */
export function formatSlotWhen(startsAt: string, timeZone: string): string {
  const formatter = formatterFor(timeZone);
  if (!formatter) return '';
  try {
    const parts = partsOf(formatter, startsAt);
    return `${dayLabel(parts)} · ${timeLabel(parts)}`;
  } catch {
    return '';
  }
}

/**
 * "Seg 21/12 · 08:00", para listas que passam de um mês; texto vazio se não
 * der para formatar.
 */
export function formatSlotWhenWithMonth(
  startsAt: string,
  timeZone: string,
): string {
  const formatter = formatterFor(timeZone);
  if (!formatter) return '';
  try {
    const parts = partsOf(formatter, startsAt);
    return `${weekdayName(parts)} ${parts.day}/${parts.month} · ${timeLabel(parts)}`;
  } catch {
    return '';
  }
}

/**
 * "dd/mm/aaaa às hh:mm", no fuso dado; texto vazio se não der para formatar.
 */
export function formatDateTimeWithYear(iso: string, timeZone: string): string {
  const formatter = formatterFor(timeZone);
  if (!formatter) return '';
  try {
    const parts = partsOf(formatter, iso);
    return `${parts.day}/${parts.month}/${parts.year} às ${timeLabel(parts)}`;
  } catch {
    return '';
  }
}

/** "dd/mm às hh:mm", no fuso da grade; texto vazio se não der para formatar. */
export function formatDeadline(iso: string, timeZone: string): string {
  const formatter = formatterFor(timeZone);
  if (!formatter) return '';
  try {
    const parts = partsOf(formatter, iso);
    return `${parts.day}/${parts.month} às ${timeLabel(parts)}`;
  } catch {
    return '';
  }
}
