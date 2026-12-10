// @vitest-environment node
import {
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

// Coração com o seletor de variação U+FE0F: 2 unidades UTF-16, 6 bytes em
// UTF-8 e 1 caractere na contagem do back.
const HEART = '❤️';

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
      ['com 1 caractere e um seletor de variação', HEART],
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
