export const REGISTER_PATH = '/cadastro';

/**
 * State da navegação do cadastro para o login: o e-mail da conta criada.
 * O state fica no histórico da aba: o e-mail pode continuar lá depois do
 * login, para quem alternou entre as telas pelos links. A senha nunca vai
 * no state.
 */
export type RegisteredState = { registeredEmail: string };

/** E-mail da conta recém-criada, se o state da navegação trouxer um. */
export function registeredEmailFrom(state: unknown): string | null {
  if (typeof state !== 'object' || state === null) return null;
  const email = (state as { registeredEmail?: unknown }).registeredEmail;
  return typeof email === 'string' ? email : null;
}
