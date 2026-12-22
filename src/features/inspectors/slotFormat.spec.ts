// @vitest-environment node
import {
  formatDateTimeWithYear,
  formatDeadline,
  formatSlotWhen,
  formatSlotWhenWithMonth,
  groupSlotsByDay,
} from './slotFormat';

const SAO_PAULO = 'America/Sao_Paulo';
const TOKYO = 'Asia/Tokyo';

/** Slot de uma hora a partir de um início em ISO UTC. */
function slot(startsAt: string) {
  const end = new Date(new Date(startsAt).getTime() + 3_600_000);
  return { startsAt, endsAt: end.toISOString() };
}

/** Troca o fuso da máquina (a variável TZ) até o fim do teste. */
function setMachineTimeZone(timeZone: string) {
  onTestFinished(() => {
    vi.unstubAllEnvs();
  });
  vi.stubEnv('TZ', timeZone);
}

describe('groupSlotsByDay', () => {
  it('agrupa os horários por dia, com o rótulo do dia e o da hora no fuso da grade', () => {
    const slots = [
      slot('2030-01-15T17:00:00.000Z'),
      slot('2030-01-15T18:00:00.000Z'),
      slot('2030-01-16T12:00:00.000Z'),
    ];

    expect(groupSlotsByDay(slots, SAO_PAULO)).toEqual([
      {
        key: '2030-01-15',
        label: 'Ter 15',
        slots: [
          { startsAt: '2030-01-15T17:00:00.000Z', label: '14:00' },
          { startsAt: '2030-01-15T18:00:00.000Z', label: '15:00' },
        ],
      },
      {
        key: '2030-01-16',
        label: 'Qua 16',
        slots: [{ startsAt: '2030-01-16T12:00:00.000Z', label: '09:00' }],
      },
    ]);
  });

  it('conta o dia no fuso da resposta: o mesmo instante cai em dias diferentes', () => {
    const slots = [slot('2030-01-11T01:00:00.000Z')];

    expect(groupSlotsByDay(slots, SAO_PAULO)).toEqual([
      {
        key: '2030-01-10',
        label: 'Qui 10',
        slots: [{ startsAt: '2030-01-11T01:00:00.000Z', label: '22:00' }],
      },
    ]);
    expect(groupSlotsByDay(slots, TOKYO)).toEqual([
      {
        key: '2030-01-11',
        label: 'Sex 11',
        slots: [{ startsAt: '2030-01-11T01:00:00.000Z', label: '10:00' }],
      },
    ]);
  });

  it('mostra os minutos do horário', () => {
    const [day] = groupSlotsByDay(
      [slot('2030-01-15T17:30:00.000Z')],
      SAO_PAULO,
    )!;

    expect(day?.slots[0]?.label).toBe('14:30');
  });

  it('mostra a meia-noite como 00:00, e não 24:00', () => {
    const [day] = groupSlotsByDay(
      [slot('2030-01-15T03:00:00.000Z')],
      SAO_PAULO,
    )!;

    expect(day?.key).toBe('2030-01-15');
    expect(day?.slots[0]?.label).toBe('00:00');
  });

  it('não muda com o fuso da máquina', () => {
    const slots = [
      slot('2030-01-11T01:00:00.000Z'),
      slot('2030-01-15T17:00:00.000Z'),
    ];
    const expected = [
      {
        key: '2030-01-10',
        label: 'Qui 10',
        slots: [{ startsAt: '2030-01-11T01:00:00.000Z', label: '22:00' }],
      },
      {
        key: '2030-01-15',
        label: 'Ter 15',
        slots: [{ startsAt: '2030-01-15T17:00:00.000Z', label: '14:00' }],
      },
    ];

    // Confere que a troca de fuso da máquina vale neste processo: 12:00 UTC
    // são 02:00 do dia seguinte em Kiritimati (UTC+14).
    setMachineTimeZone('Pacific/Kiritimati');
    expect(new Date('2030-01-15T12:00:00.000Z').getHours()).toBe(2);
    expect(groupSlotsByDay(slots, SAO_PAULO)).toEqual(expected);

    setMachineTimeZone('America/Los_Angeles');
    expect(new Date('2030-01-15T12:00:00.000Z').getHours()).toBe(4);
    expect(groupSlotsByDay(slots, SAO_PAULO)).toEqual(expected);
  });

  it('devolve null quando o fuso da resposta não é válido', () => {
    expect(
      groupSlotsByDay([slot('2030-01-15T17:00:00.000Z')], 'Marte/Olimpo'),
    ).toBeNull();
  });
});

describe('formatSlotWhen', () => {
  it('formata o dia e a hora no fuso da grade', () => {
    expect(formatSlotWhen('2030-01-15T17:00:00.000Z', SAO_PAULO)).toBe(
      'Ter 15 · 14:00',
    );
  });

  it('usa o fuso da resposta, e não o da máquina', () => {
    setMachineTimeZone('Pacific/Kiritimati');

    expect(formatSlotWhen('2030-01-15T17:00:00.000Z', TOKYO)).toBe(
      'Qua 16 · 02:00',
    );
  });
});

describe('formatDeadline', () => {
  it('formata dia, mês e hora no fuso da grade', () => {
    expect(formatDeadline('2030-01-17T12:00:00.000Z', SAO_PAULO)).toBe(
      '17/01 às 09:00',
    );
  });

  it('completa com zero o dia, o mês e a hora', () => {
    expect(formatDeadline('2030-02-03T11:05:00.000Z', SAO_PAULO)).toBe(
      '03/02 às 08:05',
    );
  });

  it('usa o fuso da resposta, e não o da máquina', () => {
    setMachineTimeZone('America/Los_Angeles');

    expect(formatDeadline('2030-01-17T12:00:00.000Z', TOKYO)).toBe(
      '17/01 às 21:00',
    );
  });
});

describe('formatDateTimeWithYear', () => {
  it('dá dia/mês/ano e hora no fuso dado', () => {
    expect(formatDateTimeWithYear('2030-01-15T17:00:00.000Z', SAO_PAULO)).toBe(
      '15/01/2030 às 14:00',
    );
  });

  it('completa com zero o dia, o mês e a hora', () => {
    expect(formatDateTimeWithYear('2030-02-03T11:05:00.000Z', SAO_PAULO)).toBe(
      '03/02/2030 às 08:05',
    );
  });

  it('conta o ano no fuso dado, e não no da máquina', () => {
    setMachineTimeZone(TOKYO);

    expect(formatDateTimeWithYear('2031-01-01T02:00:00.000Z', SAO_PAULO)).toBe(
      '31/12/2030 às 23:00',
    );
  });

  it('devolve texto vazio com fuso inválido', () => {
    expect(
      formatDateTimeWithYear('2030-01-05T12:00:00.000Z', 'Marte/Base'),
    ).toBe('');
  });

  it('devolve texto vazio com data inválida', () => {
    expect(formatDateTimeWithYear('ontem', SAO_PAULO)).toBe('');
  });
});

describe('formatSlotWhenWithMonth', () => {
  it('dá o dia da semana, dia/mês e hora no fuso dado, e não no da máquina', () => {
    setMachineTimeZone(TOKYO);

    // Em UTC já é dia 22; em Brasília ainda é segunda, 21.
    expect(formatSlotWhenWithMonth('2026-12-22T02:30:00.000Z', SAO_PAULO)).toBe(
      'Seg 21/12 · 23:30',
    );
  });

  it('escreve o dia e o mês com dois dígitos', () => {
    expect(formatSlotWhenWithMonth('2030-01-05T12:00:00.000Z', SAO_PAULO)).toBe(
      'Sáb 05/01 · 09:00',
    );
  });

  it('devolve texto vazio com fuso ou data inválidos', () => {
    expect(
      formatSlotWhenWithMonth('2030-01-05T12:00:00.000Z', 'Marte/Base'),
    ).toBe('');
    expect(formatSlotWhenWithMonth('ontem', SAO_PAULO)).toBe('');
  });
});
