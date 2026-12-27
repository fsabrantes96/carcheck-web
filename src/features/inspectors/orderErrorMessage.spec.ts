// @vitest-environment node
import { NETWORK_MESSAGE, SERVER_MESSAGE } from '../../api/commonMessages';
import { ApiError } from '../../api/errors';
import { orderErrorMessage, slotsErrorMessage } from './orderErrorMessage';

const BACK_MESSAGE = 'Texto do back que a tela não deve mostrar';
const UNAVAILABLE = 'Este avaliador não está disponível. Escolha outro.';
const GENERIC = 'Não foi possível enviar o pedido. Tente de novo.';

function apiError(status: number, code: string) {
  return new ApiError({ status, code, message: BACK_MESSAGE });
}

describe('orderErrorMessage', () => {
  it.each([
    [
      409,
      'SLOT_UNAVAILABLE',
      'Esse horário acabou de ser ocupado. Escolha outro.',
    ],
    [
      409,
      'APPOINTMENT_DUPLICATE',
      'Você já tem um pedido em andamento com este avaliador para este carro.',
    ],
    [409, 'INSPECTOR_UNAVAILABLE', UNAVAILABLE],
    [409, 'INSPECTOR_ADDRESS_MISSING', UNAVAILABLE],
    [404, 'INSPECTOR_NOT_FOUND', UNAVAILABLE],
    [409, 'PRICE_BELOW_MINIMUM', UNAVAILABLE],
    [409, 'INSPECTOR_NOT_VERIFIED', UNAVAILABLE],
    [
      400,
      'INVALID_SCHEDULE',
      'Esse horário não está mais disponível para pedido. Escolha outro.',
    ],
    [403, 'FORBIDDEN', 'Você não pode pedir avaliação deste anúncio.'],
    [404, 'LISTING_NOT_FOUND', 'Este anúncio não está mais disponível.'],
    [
      409,
      'TRANSACTION_CONFLICT',
      'Não foi possível enviar agora. Tente de novo.',
    ],
    [
      429,
      'TOO_MANY_REQUESTS',
      'Muitas tentativas. Aguarde um minuto e tente de novo.',
    ],
    [
      403,
      'EMAIL_NOT_VERIFIED',
      'Confirme o seu e-mail para pedir a avaliação. Veja o aviso no topo da página.',
    ],
    [
      429,
      'APPOINTMENT_DAILY_LIMIT',
      'Você chegou ao limite de pedidos de avaliação em 24 horas. Os cancelados também contam. Tente de novo mais tarde.',
    ],
  ])('decide pelo code: %i %s', (status, code, expected) => {
    expect(orderErrorMessage(apiError(status, code))).toBe(expected);
  });

  it('mostra a mensagem de falta de conexão quando o erro não é um ApiError', () => {
    expect(orderErrorMessage(new TypeError('Failed to fetch'))).toBe(
      NETWORK_MESSAGE,
    );
  });

  it('usa o status quando o code é desconhecido: 5xx é erro do servidor', () => {
    expect(orderErrorMessage(apiError(503, 'CODE_NOVO'))).toBe(SERVER_MESSAGE);
  });

  it('usa o status quando o code é desconhecido: 429 é muitas tentativas', () => {
    expect(orderErrorMessage(apiError(429, 'CODE_NOVO'))).toBe(
      'Muitas tentativas. Aguarde um minuto e tente de novo.',
    );
  });

  it('usa a mensagem genérica para um code desconhecido em 409, sem mostrar o texto do back', () => {
    expect(orderErrorMessage(apiError(409, 'CODE_NOVO'))).toBe(GENERIC);
  });
});

describe('slotsErrorMessage', () => {
  it.each([
    [404, 'INSPECTOR_NOT_FOUND'],
    [409, 'INSPECTOR_UNAVAILABLE'],
    [409, 'INSPECTOR_ADDRESS_MISSING'],
    [404, 'CODE_NOVO'],
    [409, 'CODE_NOVO'],
  ])('%i %s: avaliador indisponível, sem tentar de novo', (status, code) => {
    expect(slotsErrorMessage(apiError(status, code))).toEqual({
      message: UNAVAILABLE,
      retry: false,
    });
  });

  it('oferece tentar de novo quando o erro é de rede', () => {
    expect(slotsErrorMessage(new TypeError('Failed to fetch'))).toEqual({
      message: NETWORK_MESSAGE,
      retry: true,
    });
  });

  it('oferece tentar de novo no erro do servidor', () => {
    expect(slotsErrorMessage(apiError(500, 'INTERNAL_ERROR'))).toEqual({
      message: SERVER_MESSAGE,
      retry: true,
    });
  });

  it('oferece tentar de novo com a mensagem genérica dos horários nos outros erros', () => {
    expect(slotsErrorMessage(apiError(400, 'INVALID_SCHEDULE'))).toEqual({
      message: 'Não foi possível carregar os horários. Tente de novo.',
      retry: true,
    });
  });
});
