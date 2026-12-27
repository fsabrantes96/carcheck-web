// @vitest-environment node
import {
  NETWORK_MESSAGE,
  SERVER_MESSAGE,
  TOO_MANY_ATTEMPTS_MESSAGE,
} from '../../api/commonMessages';
import { ApiError } from '../../api/errors';
import { inspectorProfileErrorMessage } from './inspectorProfileErrorMessage';

const CONFLICT = 'Não foi possível salvar agora. Tente de novo em instantes.';
const VALIDATION = 'Confira os campos e tente de novo.';
const NOT_FOUND = 'Não encontramos seu perfil de avaliador.';
const EXISTS = 'Você já tem perfil de avaliador.';
const GENERIC = 'Não foi possível salvar o perfil. Tente de novo.';
const PRICE_TOO_LOW = 'O preço está abaixo do mínimo aceito aqui no site.';

describe('inspectorProfileErrorMessage', () => {
  it.each([
    [409, 'TRANSACTION_CONFLICT', CONFLICT],
    [400, 'VALIDATION_FAILED', VALIDATION],
    [400, 'INVALID_BODY', VALIDATION],
    [400, 'BAD_REQUEST', VALIDATION],
    [404, 'INSPECTOR_PROFILE_NOT_FOUND', NOT_FOUND],
    [403, 'FORBIDDEN', NOT_FOUND],
    [409, 'INSPECTOR_PROFILE_EXISTS', EXISTS],
    [400, 'PRICE_BELOW_MINIMUM', PRICE_TOO_LOW],
    [429, 'TOO_MANY_REQUESTS', TOO_MANY_ATTEMPTS_MESSAGE],
    [500, 'INTERNAL_ERROR', SERVER_MESSAGE],
    [409, 'CODE_NOVO', GENERIC],
    [
      403,
      'EMAIL_NOT_VERIFIED',
      'Confirme o seu e-mail para criar o perfil. Veja o aviso no topo da página.',
    ],
  ])('%i %s: %s', (status, code, expected) => {
    const error = new ApiError({ status, code, message: 'texto do back' });

    expect(inspectorProfileErrorMessage(error)).toBe(expected);
  });

  it('o que não é ApiError é falta de conexão', () => {
    expect(inspectorProfileErrorMessage(new TypeError('Failed to fetch'))).toBe(
      NETWORK_MESSAGE,
    );
  });
});
