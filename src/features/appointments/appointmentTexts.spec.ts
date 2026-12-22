import { buyerAppointment, type Appointment } from '../../test/api';
import {
  placeLine,
  priceLine,
  STATUS_BADGES,
  statusLine,
} from './appointmentTexts';

const NOW = Date.parse('2026-06-15T12:00:00.000Z');
const PAST = '2026-06-01T12:00:00.000Z';
const FUTURE = '2030-01-17T12:00:00.000Z';
const AREA = { neighborhood: 'Centro', city: 'Boituva', state: 'SP' } as const;

/** Troca o fuso da máquina (a variável TZ) até o fim do teste. */
function setMachineTimeZone(timeZone: string) {
  onTestFinished(() => {
    vi.unstubAllEnvs();
  });
  vi.stubEnv('TZ', timeZone);
}

function line(overrides: Partial<Appointment>) {
  return statusLine(buyerAppointment(overrides), NOW);
}

describe('STATUS_BADGES', () => {
  it.each([
    ['AWAITING_SELLER', 'Aguardando o vendedor', 'warning'],
    ['REQUESTED', 'Aguardando o avaliador', 'warning'],
    ['ACCEPTED', 'Confirmado', 'verified'],
    ['AWAITING_PAYMENT', 'Aguardando pagamento', 'warning'],
    ['PAID', 'Pago', 'verified'],
    ['REPORT_SUBMITTED', 'Laudo enviado', 'neutral'],
    ['DISPUTED', 'Em disputa', 'warning'],
    ['COMPLETED', 'Concluído', 'neutral'],
    ['DECLINED', 'Recusado', 'neutral'],
    ['CANCELLED', 'Cancelado', 'neutral'],
    ['EXPIRED', 'Expirado', 'neutral'],
    ['UNKNOWN', 'Situação não reconhecida', 'neutral'],
  ] as const)('%s: "%s", tom %s', (status, label, tone) => {
    expect(STATUS_BADGES[status]).toEqual({ label, tone });
  });
});

describe('statusLine', () => {
  describe.each([
    ['AWAITING_SELLER', 'vendedor'],
    ['REQUESTED', 'avaliador'],
  ] as const)('%s', (status, who) => {
    it('com o prazo no futuro, diz até quando responder', () => {
      expect(line({ status, expiresAt: FUTURE })).toBe(
        `O ${who} tem até 17/01 às 09:00 para responder.`,
      );
    });

    it('sem expiresAt, só diz que aguarda a resposta', () => {
      expect(line({ status, expiresAt: null })).toBe(
        `Aguardando a resposta do ${who}.`,
      );
    });

    it('com o prazo vencido, diz quando acabou', () => {
      expect(line({ status, expiresAt: PAST })).toBe(
        'O prazo para resposta acabou em 01/06 às 09:00.',
      );
    });

    it('com o prazo vencendo exatamente agora, já acabou', () => {
      expect(line({ status, expiresAt: new Date(NOW).toISOString() })).toBe(
        'O prazo para resposta acabou em 15/06 às 09:00.',
      );
    });
  });

  it('mostra o prazo em Brasília, e não no fuso da máquina', () => {
    setMachineTimeZone('Asia/Tokyo');

    // Em UTC já é dia 18; em Brasília ainda é 17.
    expect(line({ expiresAt: '2030-01-18T02:30:00.000Z' })).toBe(
      'O vendedor tem até 17/01 às 23:30 para responder.',
    );
  });

  it('ACCEPTED por acontecer: pagamento direto no dia', () => {
    expect(line({ status: 'ACCEPTED', endsAt: FUTURE })).toBe(
      'Pedido confirmado. Pague direto ao avaliador no dia.',
    );
  });

  it('ACCEPTED com o fim já passado: o horário passou', () => {
    expect(line({ status: 'ACCEPTED', endsAt: PAST })).toBe(
      'O horário da avaliação já passou.',
    );
  });

  it('ACCEPTED que termina exatamente agora: o horário passou', () => {
    expect(
      line({ status: 'ACCEPTED', endsAt: new Date(NOW).toISOString() }),
    ).toBe('O horário da avaliação já passou.');
  });

  it.each([
    ['DECLINED', 'SELLER', 'O vendedor recusou o pedido.'],
    ['DECLINED', 'INSPECTOR', 'O avaliador recusou o pedido.'],
    ['DECLINED', 'SYSTEM', 'O pedido foi recusado.'],
    ['DECLINED', null, 'O pedido foi recusado.'],
    ['CANCELLED', 'BUYER', 'Você cancelou o pedido.'],
    ['CANCELLED', 'SELLER', 'O vendedor cancelou o pedido.'],
    ['CANCELLED', 'INSPECTOR', 'O avaliador cancelou o pedido.'],
    ['CANCELLED', 'SYSTEM', 'O pedido foi cancelado.'],
    // Ator que o front não conhece; o cast é só no teste.
    ['CANCELLED', 'ADMIN' as never, 'O pedido foi cancelado.'],
    ['EXPIRED', 'SYSTEM', 'O prazo para resposta acabou.'],
  ] as const)('%s encerrado por %s: "%s"', (status, endedBy, expected) => {
    expect(line({ status, endedBy })).toBe(expected);
  });

  it.each([
    'AWAITING_PAYMENT',
    'PAID',
    'REPORT_SUBMITTED',
    'DISPUTED',
    'ON_HOLD' as never,
  ] as const)('%s não tem linha', (status) => {
    expect(line({ status })).toBeNull();
  });

  it('COMPLETED: avaliação concluída, com o laudo disponível', () => {
    expect(line({ status: 'COMPLETED' })).toBe(
      'Avaliação concluída. O laudo já está disponível.',
    );
  });
});

describe('placeLine', () => {
  function place(overrides: Partial<Appointment>) {
    return placeLine(
      buyerAppointment({ meetingArea: AREA, endsAt: FUTURE, ...overrides }),
      NOW,
    );
  }

  it.each(['ACCEPTED', 'PAID', 'COMPLETED'] as const)(
    'com meetingAddress, mostra o endereço em %s',
    (status) => {
      expect(place({ status, meetingAddress: 'Rua A, 10' })).toBe(
        'Local: Rua A, 10',
      );
    },
  );

  it('sem meetingAddress e em Próximos, mostra o bairro', () => {
    expect(place({ status: 'REQUESTED' })).toBe(
      'Bairro da avaliação: Centro, Boituva - SP',
    );
  });

  it('sem meetingAddress e já terminado, não tem linha', () => {
    expect(place({ status: 'REQUESTED', endsAt: PAST })).toBeNull();
  });

  it('sem meetingAddress e encerrado, não tem linha', () => {
    expect(place({ status: 'CANCELLED' })).toBeNull();
  });

  it('sem meetingAddress nem meetingArea, não tem linha', () => {
    expect(place({ status: 'REQUESTED', meetingArea: null })).toBeNull();
  });
});

describe('priceLine', () => {
  it('mostra o valor ao avaliador', () => {
    expect(priceLine(buyerAppointment({ priceCents: 12000 }))).toBe(
      'R$\u00a0120 ao avaliador',
    );
  });

  it('em COMPLETED, diz que foi pago', () => {
    expect(
      priceLine(buyerAppointment({ status: 'COMPLETED', priceCents: 12050 })),
    ).toBe('R$\u00a0120,50, pago ao avaliador');
  });
});
