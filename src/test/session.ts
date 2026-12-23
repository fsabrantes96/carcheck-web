import { sessionMarker } from '../api/sessionMarker';
import type { CurrentUser } from './api';
import { serverSession } from './serverSession';

/** Uma conta dos testes, como MARIA e JOAO. */
interface Account {
  token: string;
  user: CurrentUser;
}

/** Abre uma sessão: a marca no navegador e o usuário no servidor simulado. */
export function openSession(account: Account): void {
  sessionMarker.start();
  serverSession.start(account.user);
}

export function clearSession(): void {
  sessionMarker.clear();
  serverSession.end();
}

export function hasSession(): boolean {
  return sessionMarker.get() !== null;
}

/** O que o navegador guarda da sessão (a marca); null sem sessão. */
export function sessionValue(): string | null {
  return sessionMarker.get();
}
