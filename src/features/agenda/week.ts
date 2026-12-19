// Versão provisória: toda função devolve um valor errado, para os testes
// falharem por asserção.

export interface Day {
  /** aaaa-mm-dd. */
  key: string;
  /** "Seg 21/12". */
  label: string;
}

export function dayKeyOf(iso: string, timeZone: string): string {
  void iso;
  void timeZone;
  return '';
}

export function startDayKey(param: string | null, today: string): string {
  void param;
  void today;
  return '';
}

export function addDays(key: string, days: number): string {
  void key;
  void days;
  return '';
}

export function previousStart(start: string, today: string): string | null {
  void start;
  void today;
  return '';
}

export function weekDays(start: string): Day[] {
  void start;
  return [];
}

export function startOfDay(key: string, timeZone: string): Date {
  void key;
  void timeZone;
  return new Date(0);
}

export function groupByDay<T extends { startsAt: string }>(
  items: readonly T[],
  days: readonly Day[],
  timeZone: string,
): (Day & { items: T[] })[] {
  void items;
  void days;
  void timeZone;
  return [];
}

export function formatTimeRange(
  startsAt: string,
  endsAt: string,
  timeZone: string,
): string {
  void startsAt;
  void endsAt;
  void timeZone;
  return '';
}
