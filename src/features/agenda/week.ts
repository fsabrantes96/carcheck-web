/**
 * A semana da agenda, em funções puras. Um dia é uma chave aaaa-mm-dd; o
 * fuso entra só ao passar de um instante para um dia e de volta. A semana sai
 * do dia inicial, sem depender de como ele foi escolhido.
 */
import { WEEKDAYS, zonedParts } from '../inspectors/slotFormat';

export interface Day {
  /** aaaa-mm-dd. */
  key: string;
  /** "Seg 21/12". */
  label: string;
}

const DAY_MS = 86_400_000;
const WEEK_DAYS = 7;

/**
 * Último início aceito: com um depois dele, o startsBefore passaria de 2099,
 * o último ano que o contrato aceita.
 */
const LAST_START = '2099-12-24';

/** A meia-noite UTC da chave; NaN quando não é uma data. */
function utcOfKey(key: string): number {
  return Date.parse(`${key}T00:00:00Z`);
}

function isDayKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const ms = utcOfKey(value);
  // O Date aceita 30/02 e o empurra para março: a volta tem que ser igual.
  return !Number.isNaN(ms) && new Date(ms).toISOString().startsWith(value);
}

/** O dia do instante no fuso; texto vazio se não der para calcular. */
export function dayKeyOf(iso: string, timeZone: string): string {
  const parts = zonedParts(iso, timeZone);
  return parts ? `${parts.year}-${parts.month}-${parts.day}` : '';
}

/** O início da semana pedido na URL, ou hoje quando ele não serve. */
export function startDayKey(param: string | null, today: string): string {
  if (param === null || !isDayKey(param)) return today;
  return param < today || param > LAST_START ? today : param;
}

export function addDays(key: string, days: number): string {
  return new Date(utcOfKey(key) + days * DAY_MS).toISOString().slice(0, 10);
}

/** O início da semana anterior, sem passar de hoje; null na semana de hoje. */
export function previousStart(start: string, today: string): string | null {
  if (start <= today) return null;
  const previous = addDays(start, -WEEK_DAYS);
  return previous < today ? today : previous;
}

/** O início da semana seguinte, ou null quando ela passaria do limite. */
export function nextStart(start: string): string | null {
  const next = addDays(start, WEEK_DAYS);
  return next > LAST_START ? null : next;
}

/** "21/12". */
export function shortDate(key: string): string {
  return `${key.slice(8)}/${key.slice(5, 7)}`;
}

/** Os 7 dias a partir do inicial. */
export function weekDays(start: string): Day[] {
  return Array.from({ length: WEEK_DAYS }, (_, index) => {
    const key = addDays(start, index);
    const weekday = WEEKDAYS[new Date(utcOfKey(key)).getUTCDay()] ?? '';
    return { key, label: `${weekday} ${shortDate(key)}` };
  });
}

/** Quanto o relógio do fuso está à frente do UTC no instante `ms`. */
function offsetAt(ms: number, timeZone: string): number {
  const parts = zonedParts(new Date(ms).toISOString(), timeZone);
  if (!parts) return 0;
  const wallClock = Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    Number(parts.hour),
    Number(parts.minute),
  );
  return wallClock - ms;
}

/**
 * O primeiro instante do dia no fuso. Tenta a meia-noite com o deslocamento
 * de antes e o de depois dela (o horário de verão pode mudar no dia) e fica
 * com o mais cedo que cai no dia pedido.
 */
export function startOfDay(key: string, timeZone: string): Date {
  const midnight = utcOfKey(key);
  const candidates = [midnight - DAY_MS, midnight + DAY_MS].map(
    (sample) => midnight - offsetAt(sample, timeZone),
  );
  const inDay = candidates.filter(
    (ms) => dayKeyOf(new Date(ms).toISOString(), timeZone) === key,
  );
  return new Date(Math.min(...(inDay.length > 0 ? inDay : candidates)));
}

/** Os dias com os itens que começam em cada um, na ordem recebida. */
export function groupByDay<T extends { startsAt: string }>(
  items: readonly T[],
  days: readonly Day[],
  timeZone: string,
): (Day & { items: T[] })[] {
  return days.map((day) => ({
    ...day,
    items: items.filter(
      (item) => dayKeyOf(item.startsAt, timeZone) === day.key,
    ),
  }));
}

/** "08:00–09:00" no fuso; texto vazio se não der para formatar. */
export function formatTimeRange(
  startsAt: string,
  endsAt: string,
  timeZone: string,
): string {
  const start = zonedParts(startsAt, timeZone);
  const end = zonedParts(endsAt, timeZone);
  if (!start || !end) return '';
  return `${start.hour}:${start.minute}–${end.hour}:${end.minute}`;
}
