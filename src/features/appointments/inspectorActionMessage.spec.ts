import { ApiError, type ApiErrorCode } from '../../api/errors';
import { inspectorAppointment } from '../../test/api';
import {
  inspectorActionFailure,
  inspectorSuccessMessage,
  refreshedInspectorMessage,
} from './inspectorActionMessage';

function apiError(status: number, code: ApiErrorCode) {
  return new ApiError({ status, code, message: 'Texto do back' });
}

describe('inspectorActionFailure', () => {
  it('os codes próprios do aceite não valem para recusar nem cancelar', () => {
    const generics = {
      decline: 'Não foi possível recusar o pedido. Tente de novo.',
      cancel: 'Não foi possível cancelar a avaliação. Tente de novo.',
    };
    for (const action of ['decline', 'cancel'] as const) {
      for (const code of [
        'SLOT_UNAVAILABLE',
        'INSPECTOR_NOT_VERIFIED',
        'TRANSACTION_CONFLICT',
      ] as const) {
        expect(inspectorActionFailure(apiError(409, code), action)).toEqual({
          refresh: false,
          message: generics[action],
        });
      }
    }
  });
});

describe('refreshedInspectorMessage', () => {
  it.each([
    ['decline', ['ACCEPT', 'DECLINE', 'CANCEL']],
    ['cancel', ['CANCEL']],
  ] as const)(
    'em %s, com a ação ainda disponível, pede para tentar de novo',
    (action, available) => {
      const appointment = inspectorAppointment({
        availableActions: [...available],
      });

      expect(refreshedInspectorMessage(appointment, action)).toBe(
        'Este pedido mudou. A lista foi atualizada; confira e tente de novo.',
      );
    },
  );

  it('em cancel, com DECLINE e CANCEL na lista nova, diz que a avaliação não pode mais ser cancelada', () => {
    const appointment = inspectorAppointment({
      availableActions: ['DECLINE', 'CANCEL'],
    });

    expect(refreshedInspectorMessage(appointment, 'cancel')).toBe(
      'Esta avaliação mudou e não pode mais ser cancelada. A lista foi atualizada.',
    );
  });

  it.each([
    [
      'accept',
      'Este pedido mudou e não pode mais ser aceito. A lista foi atualizada.',
    ],
    [
      'cancel',
      'Esta avaliação mudou e não pode mais ser cancelada. A lista foi atualizada.',
    ],
  ] as const)('em %s, sem a ação, diz que não dá mais', (action, message) => {
    expect(
      refreshedInspectorMessage(
        inspectorAppointment({ availableActions: [] }),
        action,
      ),
    ).toBe(message);
  });
});

describe('inspectorSuccessMessage', () => {
  it.each([
    ['accept', 'Pedido aceito. A avaliação está confirmada.'],
    ['decline', 'Pedido recusado.'],
    ['cancel', 'Avaliação cancelada.'],
  ] as const)('em %s, avisa "%s"', (action, message) => {
    expect(inspectorSuccessMessage(action)).toBe(message);
  });
});
