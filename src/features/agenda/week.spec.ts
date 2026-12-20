import {
  dayKeyOf,
  formatTimeRange,
  groupByDay,
  previousStart,
  startDayKey,
  startOfDay,
  weekDays,
  type Day,
} from './week';

const TODAY = '2026-12-21';
const SAO_PAULO = 'America/Sao_Paulo';
const NEW_YORK = 'America/New_York';

function startsOfDay(keys: string[], timeZone: string) {
  return keys.map((key) => startOfDay(key, timeZone).toISOString());
}

describe('dia inicial da agenda', () => {
  it('sem o parâmetro, o início é hoje', () => {
    expect(startDayKey(null, TODAY)).toBe(TODAY);
  });

  it('com um valor que não é aaaa-mm-dd, o início é hoje', () => {
    const values = ['', 'amanha', '2026-12-2', '21/12/2026', '2026-12-28T00'];

    expect(values.map((value) => startDayKey(value, TODAY))).toEqual(
      values.map(() => TODAY),
    );
  });

  it('com uma data que não existe, o início é hoje', () => {
    const values = ['2027-02-30', '2027-13-01', '2027-00-10', '2027-01-00'];

    expect(values.map((value) => startDayKey(value, TODAY))).toEqual(
      values.map(() => TODAY),
    );
  });

  it('antes de hoje, o início é hoje', () => {
    expect(startDayKey('2026-12-20', TODAY)).toBe(TODAY);
  });

  it('de hoje em diante, o início é o próprio valor', () => {
    expect(startDayKey(TODAY, TODAY)).toBe(TODAY);
    expect(startDayKey('2027-03-15', TODAY)).toBe('2027-03-15');
  });

  it('depois do limite do contrato, o início é hoje', () => {
    expect(startDayKey('2099-12-24', TODAY)).toBe('2099-12-24');
    expect(startDayKey('2099-12-25', TODAY)).toBe(TODAY);
  });
});

describe('semana', () => {
  it('devolve 7 dias seguidos, virando mês e ano', () => {
    expect(weekDays('2026-12-28').map((day) => day.key)).toEqual([
      '2026-12-28',
      '2026-12-29',
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
      '2027-01-02',
      '2027-01-03',
    ]);
  });

  it('rotula cada dia com o dia da semana e dd/mm', () => {
    expect(weekDays(TODAY).map((day) => day.label)).toEqual([
      'Seg 21/12',
      'Ter 22/12',
      'Qua 23/12',
      'Qui 24/12',
      'Sex 25/12',
      'Sáb 26/12',
      'Dom 27/12',
    ]);
  });

  it('não há semana anterior quando o início é hoje', () => {
    expect(previousStart(TODAY, TODAY)).toBeNull();
  });

  it('a semana anterior volta 7 dias sem passar de hoje', () => {
    expect(previousStart('2027-01-04', TODAY)).toBe('2026-12-28');
    expect(previousStart('2026-12-24', TODAY)).toBe(TODAY);
  });
});

describe('dia e hora no fuso', () => {
  it('o dia de um instante é o do fuso dado, não o de UTC', () => {
    expect(dayKeyOf('2026-12-22T01:30:00.000Z', SAO_PAULO)).toBe('2026-12-21');
  });

  it('em São Paulo, o dia começa às 03:00Z', () => {
    expect(startsOfDay([TODAY], SAO_PAULO)).toEqual([
      '2026-12-21T03:00:00.000Z',
    ]);
  });

  it('em Nova York, o início do dia acompanha o começo do horário de verão', () => {
    expect(startsOfDay(['2026-03-08', '2026-03-09'], NEW_YORK)).toEqual([
      '2026-03-08T05:00:00.000Z',
      '2026-03-09T04:00:00.000Z',
    ]);
  });

  it('em Nova York, o início do dia acompanha o fim do horário de verão', () => {
    expect(startsOfDay(['2026-11-01', '2026-11-02'], NEW_YORK)).toEqual([
      '2026-11-01T04:00:00.000Z',
      '2026-11-02T05:00:00.000Z',
    ]);
  });

  it('quando a meia-noite não existe, o dia começa no primeiro instante dele', () => {
    // Em 04/11/2018, São Paulo pulou de 00:00 para 01:00.
    expect(startsOfDay(['2018-11-04'], SAO_PAULO)).toEqual([
      '2018-11-04T03:00:00.000Z',
    ]);
  });

  it('formata início e fim no fuso da grade', () => {
    expect(
      formatTimeRange(
        '2026-12-21T11:00:00.000Z',
        '2026-12-21T12:00:00.000Z',
        SAO_PAULO,
      ),
    ).toBe('08:00–09:00');
  });
});

describe('avaliações por dia', () => {
  const DAYS: Day[] = [
    { key: '2026-12-21', label: 'Seg 21/12' },
    { key: '2026-12-22', label: 'Ter 22/12' },
    { key: '2026-12-23', label: 'Qua 23/12' },
  ];
  const ids = (items: { id: string; startsAt: string }[]) =>
    groupByDay(items, DAYS, SAO_PAULO).map((day) => [
      day.label,
      day.items.map((item) => item.id),
    ]);

  it('põe cada avaliação no dia do fuso, na ordem recebida, e deixa vazios os dias sem nenhuma', () => {
    expect(
      ids([
        { id: 'a', startsAt: '2026-12-21T11:00:00.000Z' },
        // 22:00 do dia 21 em São Paulo.
        { id: 'b', startsAt: '2026-12-22T01:00:00.000Z' },
        { id: 'c', startsAt: '2026-12-23T12:00:00.000Z' },
      ]),
    ).toEqual([
      ['Seg 21/12', ['a', 'b']],
      ['Ter 22/12', []],
      ['Qua 23/12', ['c']],
    ]);
  });

  it('ignora avaliação fora dos dias pedidos', () => {
    expect(
      ids([
        { id: 'antes', startsAt: '2026-12-21T02:00:00.000Z' },
        { id: 'dentro', startsAt: '2026-12-22T12:00:00.000Z' },
        { id: 'depois', startsAt: '2026-12-24T12:00:00.000Z' },
      ]),
    ).toEqual([
      ['Seg 21/12', []],
      ['Ter 22/12', ['dentro']],
      ['Qua 23/12', []],
    ]);
  });
});
