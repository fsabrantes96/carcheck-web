import { sellerAppointment, type SellerAppointment } from '../../test/api';
import { STATUS_BADGES } from './appointmentTexts';
import { SELLER_BADGES, sellerStatusLine } from './sellerTexts';

const NOW = Date.parse('2030-01-01T00:00:00.000Z');
const FUTURE = '2030-01-17T12:00:00.000Z';
const PAST = '2029-12-31T12:00:00.000Z';
const ENDED = {
  startsAt: '2029-12-20T17:00:00.000Z',
  endsAt: '2029-12-20T18:00:00.000Z',
};

describe('SELLER_BADGES', () => {
  it.each([
    ['AWAITING_SELLER', 'Aguardando você', 'warning'],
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
  ] as const)('%s: "%s", tom %s', (status, label, tone) => {
    expect(SELLER_BADGES[status]).toEqual({ label, tone });
  });

  it('no estado desconhecido, usa o mesmo selo do comprador', () => {
    expect(SELLER_BADGES.UNKNOWN).toEqual(STATUS_BADGES.UNKNOWN);
  });
});

describe('sellerStatusLine', () => {
  const cases: [string, Partial<SellerAppointment>, string | null][] = [
    [
      'AWAITING_SELLER com prazo no futuro',
      { status: 'AWAITING_SELLER', expiresAt: FUTURE },
      'Você tem até 17/01 às 09:00 para aprovar ou recusar.',
    ],
    [
      'AWAITING_SELLER com prazo vencido',
      { status: 'AWAITING_SELLER', expiresAt: PAST },
      'O prazo para resposta acabou em 31/12 às 09:00.',
    ],
    [
      'AWAITING_SELLER sem prazo',
      { status: 'AWAITING_SELLER', expiresAt: null },
      'Aguardando a sua resposta.',
    ],
    [
      'REQUESTED com prazo no futuro',
      { status: 'REQUESTED', expiresAt: FUTURE },
      'O avaliador tem até 17/01 às 09:00 para responder.',
    ],
    [
      'REQUESTED com prazo vencido',
      { status: 'REQUESTED', expiresAt: PAST },
      'O prazo para resposta acabou em 31/12 às 09:00.',
    ],
    [
      'REQUESTED sem prazo',
      { status: 'REQUESTED', expiresAt: null },
      'Aguardando a resposta do avaliador.',
    ],
    [
      'ACCEPTED por vir',
      { status: 'ACCEPTED', meetingAddress: 'Rua A, 10' },
      'Avaliação confirmada. Leve o carro ao endereço abaixo no dia e horário marcados e acompanhe a avaliação.',
    ],
    [
      'ACCEPTED com o horário passado',
      { status: 'ACCEPTED', ...ENDED },
      'O horário da avaliação já passou.',
    ],
    ['AWAITING_PAYMENT', { status: 'AWAITING_PAYMENT' }, null],
    ['PAID', { status: 'PAID' }, null],
    ['REPORT_SUBMITTED', { status: 'REPORT_SUBMITTED' }, null],
    ['DISPUTED', { status: 'DISPUTED' }, null],
    [
      'COMPLETED',
      { status: 'COMPLETED' },
      'Avaliação concluída. O laudo já está disponível.',
    ],
    [
      'DECLINED pelo vendedor',
      { status: 'DECLINED', endedBy: 'SELLER' },
      'Você recusou o pedido.',
    ],
    [
      'DECLINED pelo avaliador',
      { status: 'DECLINED', endedBy: 'INSPECTOR' },
      'O avaliador recusou o pedido.',
    ],
    [
      'DECLINED sem endedBy',
      { status: 'DECLINED', endedBy: null },
      'O pedido foi recusado.',
    ],
    [
      'DECLINED com endedBy desconhecido',
      // O tipo gerado é fechado; o cast é só no teste.
      { status: 'DECLINED', endedBy: 'ADMIN' as never },
      'O pedido foi recusado.',
    ],
    [
      'CANCELLED pelo vendedor',
      { status: 'CANCELLED', endedBy: 'SELLER' },
      'Você cancelou a avaliação.',
    ],
    [
      'CANCELLED pelo comprador',
      { status: 'CANCELLED', endedBy: 'BUYER' },
      'O comprador cancelou o pedido.',
    ],
    [
      'CANCELLED pelo avaliador',
      { status: 'CANCELLED', endedBy: 'INSPECTOR' },
      'O avaliador cancelou o pedido.',
    ],
    [
      'CANCELLED sem endedBy',
      { status: 'CANCELLED', endedBy: null },
      'O pedido foi cancelado.',
    ],
    [
      'EXPIRED',
      { status: 'EXPIRED', endedBy: 'SYSTEM' },
      'O prazo para resposta acabou.',
    ],
    ['status desconhecido', { status: 'ON_HOLD' as never }, null],
  ];

  it.each(cases)('%s', (_, overrides, line) => {
    expect(sellerStatusLine(sellerAppointment(overrides), NOW)).toBe(line);
  });

  it('ACCEPTED com a avaliação em andamento ainda não diz que passou', () => {
    const running = sellerAppointment({
      status: 'ACCEPTED',
      startsAt: '2029-12-31T23:30:00.000Z',
      endsAt: '2030-01-01T00:30:00.000Z',
      meetingAddress: 'Rua A, 10',
    });

    expect(sellerStatusLine(running, NOW)).toBe(
      'Avaliação confirmada. Leve o carro ao endereço abaixo no dia e horário marcados e acompanhe a avaliação.',
    );
  });

  it('ACCEPTED por vir sem meetingAddress não aponta um endereço abaixo', () => {
    const noAddress = sellerAppointment({
      status: 'ACCEPTED',
      meetingAddress: null,
    });

    expect(sellerStatusLine(noAddress, NOW)).toBe(
      'Avaliação confirmada. Leve o carro no dia e horário marcados e acompanhe a avaliação.',
    );
  });
});
