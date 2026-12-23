import { tokenStore } from '../api/tokenStore';
import type { CurrentUser } from './api';

/** Uma conta dos testes, como MARIA e JOAO. */
interface Account {
  token: string;
  user: CurrentUser;
}

/** Abre uma sessão no navegador, como se a conta já tivesse entrado. */
export function openSession(account: Account): void {
  tokenStore.set(account.token);
}

export function clearSession(): void {
  tokenStore.clear();
}

export function hasSession(): boolean {
  return tokenStore.get() !== null;
}

/** O que o navegador guarda da sessão (hoje, o token); null sem sessão. */
export function sessionValue(): string | null {
  return tokenStore.get();
}
