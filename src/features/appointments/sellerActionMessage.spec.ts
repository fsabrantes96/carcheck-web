import {
  NETWORK_MESSAGE,
  SERVER_MESSAGE,
  TOO_MANY_ATTEMPTS_MESSAGE,
} from '../../api/commonMessages';
import { ApiError, type ApiErrorCode } from '../../api/errors';
import { sellerAppointment } from '../../test/api';
import {
  refreshedSellerMessage,
  sellerActionFailure,
} from './sellerActionMessage';

function apiError(status: number, code: ApiErrorCode) {
  return new ApiError({ status, code, message: 'Texto do back' });
}

describe('sellerActionFailure', () => {
  it.each([
    [409, 'INVALID_STATE'],
    [409, 'APPOINTMENT_EXPIRED'],
    [409, 'STATE_CHANGED'],
    [404, 'APPOINTMENT_NOT_FOUND'],
  ])('com %s %s, pede para buscar a lista de novo', (status, code) => {
    expect(sellerActionFailure(apiError(status, code), 'accept')).toEqual({
      refresh: true,
    });
  });

  it.each([
    ['accept', 'Não foi possível aprovar o pedido. Tente de novo.'],
    ['decline', 'Não foi possível recusar o pedido. Tente de novo.'],
    ['cancel', 'Não foi possível cancelar a avaliação. Tente de novo.'],
  ] as const)('em %s, um 400 dá a mensagem da ação', (action, message) => {
    expect(sellerActionFailure(apiError(400, 'INVALID_ID'), action)).toEqual({
      refresh: false,
      message,
    });
  });

  it('com 403 FORBIDDEN, dá a mensagem genérica sem buscar a lista', () => {
    expect(sellerActionFailure(apiError(403, 'FORBIDDEN'), 'accept')).toEqual({
      refresh: false,
      message: 'Não foi possível aprovar o pedido. Tente de novo.',
    });
  });

  it.each([
    ['rede caindo', new TypeError('Failed to fetch'), NETWORK_MESSAGE],
    ['429', apiError(429, 'TOO_MANY_REQUESTS'), TOO_MANY_ATTEMPTS_MESSAGE],
    ['500', apiError(500, 'INTERNAL_ERROR'), SERVER_MESSAGE],
  ])('com %s, dá a mensagem sem buscar a lista', (_, error, message) => {
    expect(sellerActionFailure(error, 'accept')).toEqual({
      refresh: false,
      message,
    });
  });
});

describe('refreshedSellerMessage', () => {
  it('sem o pedido na lista, diz que não foi encontrado', () => {
    expect(refreshedSellerMessage(undefined, 'accept')).toBe(
      'Não encontramos este pedido. A lista foi atualizada.',
    );
  });

  it.each([
    ['accept', 'SELLER_ACCEPT'],
    ['decline', 'SELLER_DECLINE'],
    ['cancel', 'CANCEL'],
  ] as const)(
    'em %s, com %s ainda disponível, pede para tentar de novo',
    (action, available) => {
      expect(
        refreshedSellerMessage(
          sellerAppointment({ availableActions: [available] }),
          action,
        ),
      ).toBe(
        'Este pedido mudou. A lista foi atualizada; confira e tente de novo.',
      );
    },
  );

  it.each([
    [
      'accept',
      'Este pedido mudou e não pode mais ser aprovado. A lista foi atualizada.',
    ],
    [
      'decline',
      'Este pedido mudou e não pode mais ser recusado. A lista foi atualizada.',
    ],
    [
      'cancel',
      'Esta avaliação mudou e não pode mais ser cancelada. A lista foi atualizada.',
    ],
  ] as const)('em %s, sem a ação, diz que não dá mais', (action, message) => {
    expect(
      refreshedSellerMessage(
        sellerAppointment({ availableActions: [] }),
        action,
      ),
    ).toBe(message);
  });
});
