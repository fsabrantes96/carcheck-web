import {
  NETWORK_MESSAGE,
  SERVER_MESSAGE,
  TOO_MANY_ATTEMPTS_MESSAGE,
} from '../../api/commonMessages';
import { ApiError, type ApiErrorCode } from '../../api/errors';
import { buyerAppointment } from '../../test/api';
import { cancelFailure, refreshedCancelMessage } from './cancelErrorMessage';

const GENERIC = 'Não foi possível cancelar o pedido. Tente de novo.';

function apiError(status: number, code: ApiErrorCode) {
  return new ApiError({ status, code, message: 'Texto do back' });
}

describe('cancelFailure', () => {
  it.each([
    [409, 'INVALID_STATE'],
    [409, 'APPOINTMENT_EXPIRED'],
    [409, 'STATE_CHANGED'],
    [404, 'APPOINTMENT_NOT_FOUND'],
  ])('com %s %s, pede para buscar a lista de novo', (status, code) => {
    expect(cancelFailure(apiError(status, code))).toEqual({ refresh: true });
  });

  it.each([
    ['rede caindo', new TypeError('Failed to fetch'), NETWORK_MESSAGE],
    ['500', apiError(500, 'INTERNAL_ERROR'), SERVER_MESSAGE],
    ['429', apiError(429, 'TOO_MANY_REQUESTS'), TOO_MANY_ATTEMPTS_MESSAGE],
    ['429 sem code', apiError(429, 'UNKNOWN'), TOO_MANY_ATTEMPTS_MESSAGE],
    ['503 com code novo', apiError(503, 'NOVO'), SERVER_MESSAGE],
    ['400 INVALID_ID', apiError(400, 'INVALID_ID'), GENERIC],
    ['409 com code novo', apiError(409, 'NOVO'), GENERIC],
    ['404 sem code', apiError(404, 'UNKNOWN'), GENERIC],
  ])('com %s, dá a mensagem sem buscar a lista', (_, error, message) => {
    expect(cancelFailure(error)).toEqual({ refresh: false, message });
  });
});

describe('refreshedCancelMessage', () => {
  it('com o pedido ainda cancelável, pede para conferir e tentar de novo', () => {
    expect(
      refreshedCancelMessage(
        buyerAppointment({ availableActions: ['CANCEL'] }),
      ),
    ).toBe(
      'Este pedido mudou. A lista foi atualizada; confira e tente de novo.',
    );
  });

  it('com o pedido sem CANCEL, diz que não pode mais ser cancelado', () => {
    expect(
      refreshedCancelMessage(buyerAppointment({ availableActions: [] })),
    ).toBe(
      'Este pedido mudou e não pode mais ser cancelado. A lista foi atualizada.',
    );
  });

  it('sem o pedido na lista, diz que não foi encontrado', () => {
    expect(refreshedCancelMessage(undefined)).toBe(
      'Não encontramos este pedido. A lista foi atualizada.',
    );
  });
});
