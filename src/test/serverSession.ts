import type { CurrentUser } from './api';

// A sessão que o back guarda no cookie, simulada: o handler do login grava,
// o do logout apaga e o setup zera antes de cada teste. Sem imports de valor:
// o setup carrega este módulo em todo spec.
let current: CurrentUser | null = null;

export const serverSession = {
  get(): CurrentUser | null {
    return current;
  },

  start(user: CurrentUser): void {
    current = user;
  },

  end(): void {
    current = null;
  },
};
