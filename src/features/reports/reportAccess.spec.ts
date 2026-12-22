import {
  buyerAppointment,
  inspectorAppointment,
  sellerAppointment,
  type InspectorAppointment,
} from '../../test/api';
import { reportAccess } from './reportAccess';
import { canViewReport } from './reportAccess';

const STARTS_AT = '2030-01-15T17:00:00.000Z';
const START = Date.parse(STARTS_AT);

function accepted(
  overrides: Partial<InspectorAppointment> = {},
): InspectorAppointment {
  return inspectorAppointment({
    status: 'ACCEPTED',
    startsAt: STARTS_AT,
    expiresAt: null,
    availableActions: ['CANCEL', 'COMPLETE_WITH_REPORT'],
    ...overrides,
  });
}

describe('reportAccess', () => {
  it('abre o formulário quando o horário já passou', () => {
    expect(reportAccess(accepted(), START + 1).kind).toBe('form');
  });

  it('abre o formulário no instante exato do horário', () => {
    expect(reportAccess(accepted(), START).kind).toBe('form');
  });

  it('espera o horário quando falta 1 ms', () => {
    expect(reportAccess(accepted(), START - 1)).toEqual({
      kind: 'too-early',
      startsAt: STARTS_AT,
    });
  });

  it('recusa o comprador', () => {
    const buyer = buyerAppointment({
      status: 'ACCEPTED',
      availableActions: ['CANCEL'],
    });

    expect(reportAccess(buyer, START + 1).kind).toBe('not-inspector');
  });

  it('recusa o vendedor', () => {
    const seller = sellerAppointment({ status: 'ACCEPTED' });

    expect(reportAccess(seller, START + 1).kind).toBe('not-inspector');
  });

  it('recusa um papel que o front não conhece', () => {
    const unknown = { ...accepted(), myRole: 'ADMIN' } as never;

    expect(reportAccess(unknown, START + 1).kind).toBe('not-inspector');
  });

  it('diz que já foi enviado quando COMPLETED não tem a ação', () => {
    const completed = accepted({
      status: 'COMPLETED',
      availableActions: [],
    });

    expect(reportAccess(completed, START + 1).kind).toBe('sent');
  });

  it('diz que não pode receber laudo sem a ação em outro status', () => {
    const cancelled = accepted({
      status: 'CANCELLED',
      availableActions: [],
    });

    expect(reportAccess(cancelled, START + 1).kind).toBe('unavailable');
  });

  it('diz que não pode receber laudo sem a ação em status desconhecido', () => {
    const unknown = accepted({
      status: 'ON_HOLD' as never,
      availableActions: [],
    });

    expect(reportAccess(unknown, START + 1).kind).toBe('unavailable');
  });

  it('decide pela ação, e não pelo status: status desconhecido com a ação abre o formulário', () => {
    const unknown = accepted({ status: 'ON_HOLD' as never });

    expect(reportAccess(unknown, START + 1).kind).toBe('form');
  });

  it('não bloqueia por um startsAt ilegível', () => {
    const broken = accepted({ startsAt: 'não é data' });

    expect(reportAccess(broken, START).kind).toBe('form');
  });
});

describe('canViewReport', () => {
  it.each([
    ['comprador', buyerAppointment({ status: 'COMPLETED' })],
    ['vendedor', sellerAppointment({ status: 'COMPLETED' })],
    ['avaliador', inspectorAppointment({ status: 'COMPLETED' })],
  ])('deixa o %s ver o laudo em COMPLETED', (_, appointment) => {
    expect(canViewReport(appointment)).toBe(true);
  });

  it.each([
    'AWAITING_SELLER',
    'REQUESTED',
    'ACCEPTED',
    'AWAITING_PAYMENT',
    'PAID',
    'REPORT_SUBMITTED',
    'DISPUTED',
    'DECLINED',
    'CANCELLED',
    'EXPIRED',
    // Status que o front não conhece; o cast é só no teste.
    'ON_HOLD' as never,
  ] as const)('não deixa ver o laudo em %s', (status) => {
    expect(canViewReport(inspectorAppointment({ status }))).toBe(false);
  });
});
