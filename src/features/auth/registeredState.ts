export const REGISTER_PATH = '/cadastro';

/**
 * State da navegação do cadastro para o login: o e-mail da conta criada.
 * Nunca a senha: o state fica no histórico do navegador.
 */
export type RegisteredState = { registeredEmail: string };

/** E-mail da conta recém-criada, se o state da navegação trouxer um. */
export function registeredEmailFrom(state: unknown): string | null {
  if (typeof state !== 'object' || state === null) return null;
  const email = (state as { registeredEmail?: unknown }).registeredEmail;
  return typeof email === 'string' ? email : null;
}
