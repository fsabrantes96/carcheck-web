// @vitest-environment node
import {
  normalizeRegister,
  REGISTER_FIELD_MESSAGES,
  validateRegister,
} from './registerValidation';

const VALID = {
  name: 'Maria Souza',
  email: 'maria@example.com',
  password: 'senha-secreta-123',
};

const EMAIL_DOMAIN = '@example.com';

function emailWithLength(length: number) {
  return 'a'.repeat(length - EMAIL_DOMAIN.length) + EMAIL_DOMAIN;
}

// Coração com um seletor de variação (emoji, U+FE0F; texto, U+FE0E): 2
// unidades UTF-16, 6 bytes em UTF-8 e 1 caractere na contagem do back. Pelo
// código, porque o seletor é invisível no editor e no diff.
const HEART = String.fromCodePoint(0x2764, 0xfe0f);
const TEXT_HEART = String.fromCodePoint(0x2764, 0xfe0e);

describe('validateRegister', () => {
  it('não devolve erro com os três campos válidos', () => {
    expect(validateRegister(VALID)).toEqual({});
  });

  describe('nome', () => {
    it.each([
      ['com 2 caracteres', 'Zé'],
      ['com 100 caracteres', 'a'.repeat(100)],
      ['com 2 emojis', '😀😀'],
    ])('aceita nome %s', (_case, name) => {
      expect(validateRegister({ ...VALID, name })).toEqual({});
    });

    it.each([
      ['vazio', ''],
      ['com 1 caractere', 'a'],
      ['com 101 caracteres', 'a'.repeat(101)],
      ['só de espaços', '   '],
      ['com 1 emoji', '😀'],
      ['com 1 caractere e o seletor de variação U+FE0F', HEART],
      ['com 1 caractere e o seletor de variação U+FE0E', TEXT_HEART],
    ])('recusa nome %s', (_case, name) => {
      expect(validateRegister({ ...VALID, name })).toEqual({
        name: REGISTER_FIELD_MESSAGES.name,
      });
    });
  });

  describe('e-mail', () => {
    it('aceita e-mail com 254 caracteres', () => {
      expect(
        validateRegister({ ...VALID, email: emailWithLength(254) }),
      ).toEqual({});
    });

    it.each([
      ['vazio', ''],
      ['sem arroba', 'maria.example.com'],
      ['sem ponto no domínio', 'maria@example'],
      ['com espaço no meio', 'maria souza@example.com'],
    ])('recusa e-mail %s', (_case, email) => {
      expect(validateRegister({ ...VALID, email })).toEqual({
        email: REGISTER_FIELD_MESSAGES.email,
      });
    });

    it('recusa e-mail com 255 caracteres', () => {
      expect(
        validateRegister({ ...VALID, email: emailWithLength(255) }),
      ).toEqual({ email: REGISTER_FIELD_MESSAGES.emailTooLong });
    });

    it('recusa pelo tamanho um e-mail longo e sem formato de e-mail', () => {
      // O tamanho vem antes do formato: a regex nunca recebe um texto longo.
      expect(validateRegister({ ...VALID, email: 'a'.repeat(255) })).toEqual({
        email: REGISTER_FIELD_MESSAGES.emailTooLong,
      });
    });
  });

  describe('senha', () => {
    it.each([
      ['com 8 caracteres', 'a'.repeat(8)],
      ['com 72 caracteres', 'a'.repeat(72)],
      ['com acento somando 72 bytes', 'é'.repeat(36)],
      ['com emoji somando 72 bytes', '😀'.repeat(18)],
      ['com 8 emojis', '😀'.repeat(8)],
      ['com 8 caracteres com seletor de variação', HEART.repeat(8)],
    ])('aceita senha %s', (_case, password) => {
      expect(validateRegister({ ...VALID, password })).toEqual({});
    });

    it.each([
      ['vazia', ''],
      ['com 7 caracteres', 'a'.repeat(7)],
      ['com 7 emojis', '😀'.repeat(7)],
      ['com 7 caracteres com seletor de variação', HEART.repeat(7)],
    ])('recusa por ser curta a senha %s', (_case, password) => {
      expect(validateRegister({ ...VALID, password })).toEqual({
        password: REGISTER_FIELD_MESSAGES.passwordTooShort,
      });
    });

    it.each([
      ['com 73 caracteres', 'a'.repeat(73)],
      ['com acento somando 74 bytes', 'é'.repeat(37)],
      ['com emoji somando 76 bytes', '😀'.repeat(19)],
    ])('recusa por ser longa a senha %s', (_case, password) => {
      expect(validateRegister({ ...VALID, password })).toEqual({
        password: REGISTER_FIELD_MESSAGES.passwordTooLong,
      });
    });
  });
});

describe('normalizeRegister', () => {
  it('não altera a senha, nem os espaços das pontas', () => {
    const password = '  senha123  ';

    expect(normalizeRegister({ ...VALID, password }).password).toBe(password);
  });

  it('tira os espaços das pontas do e-mail', () => {
    expect(
      normalizeRegister({ ...VALID, email: '  maria@example.com  ' }).email,
    ).toBe('maria@example.com');
  });
});
