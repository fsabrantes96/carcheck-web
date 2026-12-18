import { buyerAppointment } from '../../test/api';
import { splitAppointments, type BuyerAppointment } from './splitAppointments';

const NOW = Date.parse('2026-06-15T12:00:00.000Z');

/** Pedido de uma hora a partir de um início em ISO UTC. */
function at(
  id: string,
  startsAt: string,
  status: BuyerAppointment['status'] = 'ACCEPTED',
) {
  const end = new Date(Date.parse(startsAt) + 3_600_000);
  return buyerAppointment({
    id,
    status,
    startsAt,
    endsAt: end.toISOString(),
  });
}

/** Só os ids de cada lado, para comparar a separação e a ordem. */
function ids(items: BuyerAppointment[], now = NOW) {
  const { upcoming, past } = splitAppointments(items, now);
  return {
    upcoming: upcoming.map((item) => item.id),
    past: past.map((item) => item.id),
  };
}

const FUTURE = '2026-07-01T12:00:00.000Z';

describe('splitAppointments', () => {
  it.each([
    'AWAITING_SELLER',
    'REQUESTED',
    'ACCEPTED',
    'AWAITING_PAYMENT',
    'PAID',
  ] as const)('%s com o fim no futuro fica em Próximos', (status) => {
    expect(ids([at('a', FUTURE, status)])).toEqual({
      upcoming: ['a'],
      past: [],
    });
  });

  it.each([
    'REPORT_SUBMITTED',
    'DISPUTED',
    'COMPLETED',
    'DECLINED',
    'CANCELLED',
    'EXPIRED',
    // Status que o front não conhece; o cast é só no teste.
    'ON_HOLD' as never,
  ] as const)('%s vai para Anteriores mesmo no futuro', (status) => {
    expect(ids([at('a', FUTURE, status)])).toEqual({
      upcoming: [],
      past: ['a'],
    });
  });

  it('um pedido aberto que já terminou vai para Anteriores', () => {
    expect(ids([at('a', '2026-06-01T12:00:00.000Z')])).toEqual({
      upcoming: [],
      past: ['a'],
    });
  });

  it('um pedido que termina exatamente agora vai para Anteriores', () => {
    expect(ids([at('a', '2026-06-15T11:00:00.000Z')])).toEqual({
      upcoming: [],
      past: ['a'],
    });
  });

  it('um pedido em andamento (já começou, não terminou) fica em Próximos', () => {
    expect(ids([at('a', '2026-06-15T11:30:00.000Z')])).toEqual({
      upcoming: ['a'],
      past: [],
    });
  });

  it('ordena Próximos do mais cedo ao mais tarde e Anteriores ao contrário', () => {
    const items = [
      at('proximo-2', '2026-08-01T12:00:00.000Z'),
      at('anterior-2', '2026-03-01T12:00:00.000Z'),
      at('proximo-1', '2026-07-01T12:00:00.000Z'),
      at('anterior-1', '2026-05-01T12:00:00.000Z'),
    ];

    expect(ids(items)).toEqual({
      upcoming: ['proximo-1', 'proximo-2'],
      past: ['anterior-1', 'anterior-2'],
    });
  });
});
