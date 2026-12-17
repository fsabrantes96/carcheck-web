import type { components } from '../../api/schema';

type RegisterDto = components['schemas']['RegisterDto'];

/** Mensagem de erro de cada campo inválido; objeto vazio se tudo vale. */
export type RegisterFieldErrors = Partial<Record<keyof RegisterDto, string>>;

export const REGISTER_FIELD_MESSAGES = {
  name: 'O nome precisa ter de 2 a 100 caracteres.',
  email: 'Informe um e-mail válido.',
  emailTooLong: 'O e-mail pode ter no máximo 254 caracteres.',
  passwordTooShort: 'A senha precisa ter pelo menos 8 caracteres.',
  passwordTooLong:
    'A senha é longa demais. Use até 72 caracteres; letra com acento conta como 2 e emoji, como 4.',
} as const;

// Limites do RegisterDto no contrato (api/openapi.json).
const NAME_MIN_LENGTH = 2;
const NAME_MAX_LENGTH = 100;
const EMAIL_MAX_LENGTH = 254;
const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_MAX_BYTES = 72;

// Só barra o que certamente não é e-mail: quem decide é o servidor.
const EMAIL_FORMAT = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Tamanho em caracteres, com a mesma regra do isLength do validator
 * (validator/lib/isLength.js), que o MinLength e o MaxLength do back usam:
 * par substituto (emoji) conta como 1, e o seletor de variação (U+FE0E ou
 * U+FE0F) depois de um caractere não conta.
 */
function lengthInChars(value: string): number {
  const variationSelectors = value.match(/[^\uFE0F\uFE0E][\uFE0F\uFE0E]/g);
  const surrogatePairs = value.match(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g);
  return (
    value.length -
    (variationSelectors?.length ?? 0) -
    (surrogatePairs?.length ?? 0)
  );
}

/**
 * Corpo do cadastro a partir do que a pessoa digitou. O trim do nome é daqui
 * para o erro aparecer sem esperar o servidor (o back também tira os espaços
 * das pontas). A senha vai como está.
 */
export function normalizeRegister(values: RegisterDto): RegisterDto {
  return {
    name: values.name.trim(),
    email: values.email.trim(),
    password: values.password,
  };
}

/** Confere os limites do contrato antes de enviar. O servidor confere de novo. */
export function validateRegister(values: RegisterDto): RegisterFieldErrors {
  const { name, email, password } = normalizeRegister(values);
  const errors: RegisterFieldErrors = {};

  const nameLength = lengthInChars(name);
  if (nameLength < NAME_MIN_LENGTH || nameLength > NAME_MAX_LENGTH) {
    errors.name = REGISTER_FIELD_MESSAGES.name;
  }

  // O tamanho vem antes: a regex fica lenta com um texto colado enorme.
  if (lengthInChars(email) > EMAIL_MAX_LENGTH) {
    errors.email = REGISTER_FIELD_MESSAGES.emailTooLong;
  } else if (!EMAIL_FORMAT.test(email)) {
    errors.email = REGISTER_FIELD_MESSAGES.email;
  }

  if (lengthInChars(password) < PASSWORD_MIN_LENGTH) {
    errors.password = REGISTER_FIELD_MESSAGES.passwordTooShort;
  } else if (
    // Cobre também o máximo de 72 caracteres: cada um ocupa ao menos 1 byte.
    new TextEncoder().encode(password).length > PASSWORD_MAX_BYTES
  ) {
    errors.password = REGISTER_FIELD_MESSAGES.passwordTooLong;
  }

  return errors;
}
