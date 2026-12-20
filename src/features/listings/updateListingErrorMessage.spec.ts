// @vitest-environment node
import {
  NETWORK_MESSAGE,
  SERVER_MESSAGE,
  TOO_MANY_ATTEMPTS_MESSAGE,
} from '../../api/commonMessages';
import { ApiError } from '../../api/errors';
import { updateListingErrorMessage } from './updateListingErrorMessage';

const NOT_FOUND = 'Anúncio não encontrado.';
const INVALID_STATE = 'Este anúncio não pode mais ser editado.';
const VALIDATION = 'Confira os dados do anúncio e tente de novo.';
const GENERIC = 'Não foi possível salvar o anúncio. Tente de novo.';

describe('updateListingErrorMessage', () => {
  it.each([
    [404, 'LISTING_NOT_FOUND', NOT_FOUND],
    [403, 'FORBIDDEN', NOT_FOUND],
    [409, 'INVALID_STATE', INVALID_STATE],
    [400, 'VALIDATION_FAILED', VALIDATION],
    [429, 'TOO_MANY_REQUESTS', TOO_MANY_ATTEMPTS_MESSAGE],
    [500, 'INTERNAL_ERROR', SERVER_MESSAGE],
    [404, 'CODE_NOVO', NOT_FOUND],
    [403, 'CODE_NOVO', NOT_FOUND],
    [409, 'CODE_NOVO', GENERIC],
  ])('%i %s: %s', (status, code, expected) => {
    const error = new ApiError({ status, code, message: 'texto do back' });

    expect(updateListingErrorMessage(error)).toBe(expected);
  });

  it('o que não é ApiError é falta de conexão', () => {
    expect(updateListingErrorMessage(new TypeError('Failed to fetch'))).toBe(
      NETWORK_MESSAGE,
    );
  });
});
