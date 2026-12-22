import {
  inspectorAppointment,
  type InspectorAppointment,
} from '../../test/api';
import { formatPrice } from '../listings/format';
import { STATUS_BADGES } from './appointmentTexts';
import {
  INSPECTOR_BADGES,
  inspectorPriceLine,
  inspectorStatusLine,
} from './inspectorTexts';

const NOW = Date.parse('2030-01-01T00:00:00.000Z');
const FUTURE = '2030-01-17T12:00:00.000Z';
const PAST = '2029-12-31T12:00:00.000Z';
const ENDED = {
  startsAt: '2029-12-20T17:00:00.000Z',
  endsAt: '2029-12-20T18:00:00.000Z',
};

describe('INSPECTOR_BADGES', () => {
  it.each([
    ['AWAITING_SELLER', 'Aguardando o vendedor', 'warning'],
    ['REQUESTED', 'Aguardando você', 'warning'],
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
    expect(INSPECTOR_BADGES[status]).toEqual({ label, tone });
  });

  it('no estado desconhecido, usa o mesmo selo do comprador', () => {
    expect(INSPECTOR_BADGES.UNKNOWN).toEqual(STATUS_BADGES.UNKNOWN);
  });
});

describe('inspectorStatusLine', () => {
  const cases: [string, Partial<InspectorAppointment>, string | null][] = [
    [
      'AWAITING_SELLER com prazo no futuro',
      { status: 'AWAITING_SELLER', expiresAt: FUTURE },
      'O vendedor tem até 17/01 às 09:00 para responder. Depois, o pedido chega para você.',
    ],
    [
      'AWAITING_SELLER com prazo vencido',
      { status: 'AWAITING_SELLER', expiresAt: PAST },
      'O prazo para resposta acabou em 31/12 às 09:00.',
    ],
    [
      'AWAITING_SELLER sem prazo',
      { status: 'AWAITING_SELLER', expiresAt: null },
      'Aguardando a resposta do vendedor.',
    ],
    [
      'REQUESTED com prazo no futuro',
      { status: 'REQUESTED', expiresAt: FUTURE },
      'Você tem até 17/01 às 09:00 para responder.',
    ],
    [
      'REQUESTED com prazo vencido',
      { status: 'REQUESTED', expiresAt: PAST },
      'O prazo para resposta acabou em 31/12 às 09:00.',
    ],
    [
      'REQUESTED sem prazo',
      { status: 'REQUESTED', expiresAt: null },
      'Aguardando a sua resposta.',
    ],
    [
      'ACCEPTED por vir',
      { status: 'ACCEPTED' },
      'Avaliação confirmada. O comprador e o vendedor levam o carro ao seu endereço no dia e horário marcados.',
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
      'DECLINED pelo avaliador',
      { status: 'DECLINED', endedBy: 'INSPECTOR' },
      'Você recusou o pedido.',
    ],
    [
      'DECLINED pelo vendedor',
      { status: 'DECLINED', endedBy: 'SELLER' },
      'O vendedor recusou o pedido.',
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
      'CANCELLED pelo avaliador',
      { status: 'CANCELLED', endedBy: 'INSPECTOR' },
      'Você cancelou a avaliação.',
    ],
    [
      'CANCELLED pelo comprador',
      { status: 'CANCELLED', endedBy: 'BUYER' },
      'O comprador cancelou o pedido.',
    ],
    [
      'CANCELLED pelo vendedor',
      { status: 'CANCELLED', endedBy: 'SELLER' },
      'O vendedor cancelou a avaliação.',
    ],
    [
      'CANCELLED pelo sistema',
      { status: 'CANCELLED', endedBy: 'SYSTEM' },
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
    expect(inspectorStatusLine(inspectorAppointment(overrides), NOW)).toBe(
      line,
    );
  });
});

describe('inspectorPriceLine', () => {
  const price = formatPrice(15000);

  it.each([
    'AWAITING_SELLER',
    'REQUESTED',
    'ACCEPTED',
    'AWAITING_PAYMENT',
    'PAID',
    'REPORT_SUBMITTED',
    'DISPUTED',
    'ON_HOLD',
  ])('%s: valor pago pelo comprador no dia', (status) => {
    const appointment = inspectorAppointment({ status: status as never });

    expect(inspectorPriceLine(appointment)).toBe(
      `${price}, pago pelo comprador no dia`,
    );
  });

  it('COMPLETED: valor pago pelo comprador', () => {
    const appointment = inspectorAppointment({ status: 'COMPLETED' });

    expect(inspectorPriceLine(appointment)).toBe(
      `${price}, pago pelo comprador`,
    );
  });

  it.each(['DECLINED', 'CANCELLED', 'EXPIRED'] as const)(
    '%s: sem linha de valor',
    (status) => {
      expect(inspectorPriceLine(inspectorAppointment({ status }))).toBeNull();
    },
  );
});
