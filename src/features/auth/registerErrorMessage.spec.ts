// @vitest-environment node
import { parseApiError } from '../../api/errors';
import {
  REGISTER_MESSAGES,
  registerErrorMessage,
} from './registerErrorMessage';

function apiError(status: number, body: unknown) {
  return parseApiError({ status }, body);
}

describe('registerErrorMessage', () => {
  it('mostra a mensagem de e-mail já cadastrado no EMAIL_ALREADY_REGISTERED', () => {
    expect(
      registerErrorMessage(apiError(409, { code: 'EMAIL_ALREADY_REGISTERED' })),
    ).toBe(REGISTER_MESSAGES.emailTaken);
  });

  it('mostra a mensagem genérica num 409 com outro code', () => {
    expect(
      registerErrorMessage(apiError(409, { code: 'TRANSACTION_CONFLICT' })),
    ).toBe(REGISTER_MESSAGES.generic);
  });

  it('mostra a mensagem de validação no VALIDATION_FAILED', () => {
    expect(
      registerErrorMessage(apiError(400, { code: 'VALIDATION_FAILED' })),
    ).toBe(REGISTER_MESSAGES.validation);
  });

  it('mostra a mensagem de validação num 400 com code desconhecido', () => {
    expect(registerErrorMessage(apiError(400, { code: 'CODE_NOVO' }))).toBe(
      REGISTER_MESSAGES.validation,
    );
  });

  it('mostra a mensagem de muitas tentativas num 429 com code desconhecido', () => {
    expect(registerErrorMessage(apiError(429, { code: 'LIMITE_NOVO' }))).toBe(
      REGISTER_MESSAGES.tooManyRequests,
    );
  });

  it('mostra a mensagem de servidor no INTERNAL_ERROR', () => {
    expect(
      registerErrorMessage(apiError(500, { code: 'INTERNAL_ERROR' })),
    ).toBe(REGISTER_MESSAGES.server);
  });

  it('mostra a mensagem de servidor num 502 com HTML de proxy', () => {
    expect(
      registerErrorMessage(
        apiError(502, '<html><body>Bad Gateway</body></html>'),
      ),
    ).toBe(REGISTER_MESSAGES.server);
  });

  it('mostra a mensagem genérica num 4xx sem code (UNKNOWN)', () => {
    expect(registerErrorMessage(apiError(403, ''))).toBe(
      REGISTER_MESSAGES.generic,
    );
  });

  it('mostra a mensagem de falta de conexão para um erro que não é ApiError', () => {
    expect(registerErrorMessage(new TypeError('Failed to fetch'))).toBe(
      REGISTER_MESSAGES.network,
    );
  });
});
