import { tokenStore } from '../api/tokenStore';
import type { CurrentUser } from './api';
import { serverSession } from './serverSession';

/** Uma conta dos testes, como MARIA e JOAO. */
interface Account {
  token: string;
  user: CurrentUser;
}

/** Abre uma sessão, no navegador e no servidor simulado. */
export function openSession(account: Account): void {
  tokenStore.set(account.token);
  serverSession.start(account.user);
}

export function clearSession(): void {
  tokenStore.clear();
  serverSession.end();
}

export function hasSession(): boolean {
  return tokenStore.get() !== null;
}

/** O que o navegador guarda da sessão; null sem sessão. */
export function sessionValue(): string | null {
  return tokenStore.get();
}
