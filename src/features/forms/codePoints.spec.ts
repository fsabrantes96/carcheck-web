import { lengthInChars } from './lengthInChars';
import { lengthInCodePoints } from './codePoints';

describe('lengthInCodePoints', () => {
  it('conta 0 para o texto vazio', () => {
    expect(lengthInCodePoints('')).toBe(0);
  });

  it('conta um por letra em texto simples', () => {
    expect(lengthInCodePoints('abc')).toBe(3);
  });

  it('conta um emoji de par substituto como 1', () => {
    expect(lengthInCodePoints('😀')).toBe(1);
  });

  it('conta o seletor de variação como mais um, ao contrário do lengthInChars', () => {
    expect(lengthInCodePoints('\u2764\uFE0F')).toBe(2);
    expect(lengthInChars('\u2764\uFE0F')).toBe(1);
  });

  it('conta o acento combinado como mais um', () => {
    expect(lengthInCodePoints('e\u0301')).toBe(2);
  });

  it('não tira os espaços das pontas', () => {
    expect(lengthInCodePoints('  a ')).toBe(4);
  });
});
