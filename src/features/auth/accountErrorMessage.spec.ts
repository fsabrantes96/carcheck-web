// @vitest-environment node
import { parseApiError } from '../../api/errors';
import { accountErrorMessage } from './accountErrorMessage';

const GENERIC = 'Mensagem genérica da ação.';
const SERVER = 'O servidor está com problemas. Tente de novo em instantes.';
const TOO_MANY = 'Muitas tentativas. Aguarde um minuto e tente de novo.';

describe('accountErrorMessage', () => {
  it.each([
    ['um 500 com o corpo vazio', 500, '', SERVER],
    ['um 502 com HTML', 502, '<html>Bad Gateway</html>', SERVER],
    ['um 429 sem code', 429, '', TOO_MANY],
    ['um 503 com code desconhecido', 503, { code: 'CODE_NOVO' }, SERVER],
    ['um 429 com code desconhecido', 429, { code: 'CODE_NOVO' }, TOO_MANY],
  ])('em %s, decide pelo status', (_name, status, body, message) => {
    expect(accountErrorMessage(parseApiError({ status }, body), GENERIC)).toBe(
      message,
    );
  });
});
