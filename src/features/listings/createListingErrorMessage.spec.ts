// @vitest-environment node
import {
  NETWORK_MESSAGE,
  SERVER_MESSAGE,
  TOO_MANY_ATTEMPTS_MESSAGE,
} from '../../api/commonMessages';
import { ApiError } from '../../api/errors';
import { createListingErrorMessage } from './createListingErrorMessage';

const VALIDATION = 'Confira os dados do anúncio e tente de novo.';
const GENERIC = 'Não foi possível publicar o anúncio. Tente de novo.';

describe('createListingErrorMessage', () => {
  it.each([
    [400, 'VALIDATION_FAILED', VALIDATION],
    [400, 'INVALID_BODY', VALIDATION],
    [400, 'CODE_NOVO', VALIDATION],
    [429, 'TOO_MANY_REQUESTS', TOO_MANY_ATTEMPTS_MESSAGE],
    [429, 'CODE_NOVO', TOO_MANY_ATTEMPTS_MESSAGE],
    [500, 'INTERNAL_ERROR', SERVER_MESSAGE],
    [503, 'CODE_NOVO', SERVER_MESSAGE],
    [413, 'PAYLOAD_TOO_LARGE', GENERIC],
    [415, 'UNSUPPORTED_MEDIA_TYPE', GENERIC],
    [418, 'CODE_NOVO', GENERIC],
    [
      403,
      'EMAIL_NOT_VERIFIED',
      'Confirme o seu e-mail para publicar o anúncio. Veja o aviso no topo da página.',
    ],
  ])('%i %s: %s', (status, code, expected) => {
    const error = new ApiError({ status, code, message: 'texto do back' });

    expect(createListingErrorMessage(error)).toBe(expected);
  });

  it('o que não é ApiError é falta de conexão', () => {
    expect(createListingErrorMessage(new TypeError('Failed to fetch'))).toBe(
      NETWORK_MESSAGE,
    );
  });
});
