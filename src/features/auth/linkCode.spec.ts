// @vitest-environment node
import { parseLinkCode } from './linkCode';

describe('parseLinkCode', () => {
  it.each([
    ['um código comum', 'abc123'],
    ['com maiúsculas, "_" e "-"', 'AbC_d-9'],
    ['com 1 caractere', 'a'],
    ['com 128 caracteres', 'a'.repeat(128)],
  ])('lê %s', (_name, code) => {
    expect(parseLinkCode(`#codigo=${code}`)).toBe(code);
  });

  it.each([
    ['sem hash', ''],
    ['com o código vazio', '#codigo='],
    ['com 129 caracteres', `#codigo=${'a'.repeat(129)}`],
    ['com um espaço', '#codigo=abc%20def'],
    ['com um ponto', '#codigo=abc.def'],
    ['com outro parâmetro junto', '#codigo=abc&x=1'],
    ['com outro nome', '#token=abc'],
    ['com um acento', '#codigo=ab%C3%A9'],
  ])('não aceita um link %s', (_name, hash) => {
    expect(parseLinkCode(hash)).toBeNull();
  });
});
