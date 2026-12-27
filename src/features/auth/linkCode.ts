/** As duas telas que recebem um código por link, cada uma com o seu. */
export type LinkScreen = 'confirm-email' | 'new-password';

/** O código que veio no hash do link (#codigo=...); null se não há um. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function parseLinkCode(_hash: string): string | null {
  return null;
}

/** Esquece os códigos guardados. */
export function forgetLinkCodes(): void {}
