/**
 * State da navegação da senha nova para o login: só diz que a senha mudou. A
 * senha nunca vai no state.
 */
export type PasswordChangedState = { passwordChanged: true };

/** O state da navegação diz que a senha acabou de ser trocada? */
export function passwordChangedFrom(state: unknown): boolean {
  if (typeof state !== 'object' || state === null) return false;
  return (state as { passwordChanged?: unknown }).passwordChanged === true;
}
