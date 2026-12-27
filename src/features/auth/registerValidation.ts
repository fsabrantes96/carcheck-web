import type { components } from '../../api/schema';
import { lengthInChars } from '../forms/lengthInChars';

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

/** Erro do e-mail (já sem os espaços das pontas), ou undefined se vale. */
export function emailError(email: string): string | undefined {
  // O tamanho vem antes: a regex fica lenta com um texto colado enorme.
  if (lengthInChars(email) > EMAIL_MAX_LENGTH) {
    return REGISTER_FIELD_MESSAGES.emailTooLong;
  }
  if (!EMAIL_FORMAT.test(email)) return REGISTER_FIELD_MESSAGES.email;
  return undefined;
}

/** Erro de uma senha nova, ou undefined se ela vale. */
export function passwordError(password: string): string | undefined {
  if (lengthInChars(password) < PASSWORD_MIN_LENGTH) {
    return REGISTER_FIELD_MESSAGES.passwordTooShort;
  }
  // Cobre também o máximo de 72 caracteres: cada um ocupa ao menos 1 byte.
  if (new TextEncoder().encode(password).length > PASSWORD_MAX_BYTES) {
    return REGISTER_FIELD_MESSAGES.passwordTooLong;
  }
  return undefined;
}

/** Confere os limites do contrato antes de enviar. O servidor confere de novo. */
export function validateRegister(values: RegisterDto): RegisterFieldErrors {
  const { name, email, password } = normalizeRegister(values);
  const errors: RegisterFieldErrors = {};

  const nameLength = lengthInChars(name);
  if (nameLength < NAME_MIN_LENGTH || nameLength > NAME_MAX_LENGTH) {
    errors.name = REGISTER_FIELD_MESSAGES.name;
  }

  const invalidEmail = emailError(email);
  if (invalidEmail !== undefined) errors.email = invalidEmail;
  const invalidPassword = passwordError(password);
  if (invalidPassword !== undefined) errors.password = invalidPassword;

  return errors;
}
