// @vitest-environment node
import {
  NETWORK_MESSAGE,
  SERVER_MESSAGE,
  TOO_MANY_ATTEMPTS_MESSAGE,
} from '../../api/commonMessages';
import { ApiError } from '../../api/errors';
import { reportSendFailure } from './reportErrorMessage';
import { isReportNotFound } from './reportErrorMessage';

const BACK_MESSAGE = 'Texto do back que a tela não deve mostrar';
const CHANGED = 'Esta avaliação mudou. Confira e tente de novo.';
const TOO_EARLY =
  'O laudo só pode ser enviado a partir do horário da avaliação.';
const CONFLICT = 'Não foi possível enviar agora. Tente de novo em instantes.';
const GENERIC =
  'Não foi possível enviar o laudo. Confira os campos e tente de novo.';

function apiError(status: number, code: string) {
  return new ApiError({ status, code, message: BACK_MESSAGE });
}

describe('reportSendFailure', () => {
  it.each([
    [409, 'INVALID_STATE'],
    [409, 'STATE_CHANGED'],
    [404, 'APPOINTMENT_NOT_FOUND'],
    [404, 'CODE_NOVO'],
  ])('busca de novo antes da mensagem no %i %s', (status, code) => {
    expect(reportSendFailure(apiError(status, code))).toEqual({
      message: CHANGED,
      refresh: true,
    });
  });

  it('diz que só dá para enviar a partir do horário no REPORT_TOO_EARLY, sem buscar', () => {
    expect(reportSendFailure(apiError(409, 'REPORT_TOO_EARLY'))).toEqual({
      message: TOO_EARLY,
      refresh: false,
    });
  });

  it('pede para tentar em instantes no TRANSACTION_CONFLICT, sem buscar', () => {
    expect(reportSendFailure(apiError(409, 'TRANSACTION_CONFLICT'))).toEqual({
      message: CONFLICT,
      refresh: false,
    });
  });

  it('usa a mensagem de falta de conexão quando o erro não é um ApiError', () => {
    expect(reportSendFailure(new TypeError('Failed to fetch'))).toEqual({
      message: NETWORK_MESSAGE,
      refresh: false,
    });
  });

  it('usa a mensagem de muitas tentativas no 429', () => {
    expect(reportSendFailure(apiError(429, 'TOO_MANY_REQUESTS'))).toEqual({
      message: TOO_MANY_ATTEMPTS_MESSAGE,
      refresh: false,
    });
  });

  it('usa a mensagem do servidor no INTERNAL_ERROR', () => {
    expect(reportSendFailure(apiError(500, 'INTERNAL_ERROR'))).toEqual({
      message: SERVER_MESSAGE,
      refresh: false,
    });
  });

  it('usa a mensagem do servidor num 5xx de code desconhecido', () => {
    expect(reportSendFailure(apiError(503, 'CODE_NOVO'))).toEqual({
      message: SERVER_MESSAGE,
      refresh: false,
    });
  });

  it('cai na frase genérica no 400 VALIDATION_FAILED', () => {
    expect(reportSendFailure(apiError(400, 'VALIDATION_FAILED'))).toEqual({
      message: GENERIC,
      refresh: false,
    });
  });

  it('cai na frase genérica no 403 FORBIDDEN', () => {
    expect(reportSendFailure(apiError(403, 'FORBIDDEN'))).toEqual({
      message: GENERIC,
      refresh: false,
    });
  });

  it('cai na frase genérica num 409 de code desconhecido', () => {
    expect(reportSendFailure(apiError(409, 'CODE_NOVO'))).toEqual({
      message: GENERIC,
      refresh: false,
    });
  });
});

describe('isReportNotFound', () => {
  it('reconhece o REPORT_NOT_FOUND', () => {
    expect(isReportNotFound(apiError(404, 'REPORT_NOT_FOUND'))).toBe(true);
  });

  it.each([
    ['APPOINTMENT_NOT_FOUND', apiError(404, 'APPOINTMENT_NOT_FOUND')],
    ['404 de code desconhecido', apiError(404, 'CODE_NOVO')],
    ['falha de rede', new TypeError('Failed to fetch')],
    ['sem erro', null],
  ])('não reconhece: %s', (_, error) => {
    expect(isReportNotFound(error)).toBe(false);
  });
});
