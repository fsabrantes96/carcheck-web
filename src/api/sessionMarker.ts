// Único módulo que acessa o storage do navegador (o ESLint proíbe
// sessionStorage e localStorage no resto do código). A sessão fica num cookie
// HttpOnly, que o JavaScript não lê: aqui fica só uma marca, um valor
// aleatório novo a cada login. Não é segredo e não identifica ninguém: diz que
// este navegador tem uma sessão e distingue um login do outro. No
// localStorage, para valer em todas as abas, como o cookie.

const SESSION_KEY = 'carcheck.session';

// O localStorage pode lançar erro só de ser acessado (navegador com storage
// bloqueado) ou em getItem/setItem (cota, modo privado). Nesses casos o app
// segue como se não houvesse sessão.
function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

// Sem crypto.randomUUID, que não existe em http fora do localhost.
function newValue(): string {
  return Array.from(crypto.getRandomValues(new Uint32Array(4)), (part) =>
    part.toString(36),
  ).join('-');
}

export const sessionMarker = {
  get(): string | null {
    try {
      return storage()?.getItem(SESSION_KEY) ?? null;
    } catch {
      return null;
    }
  },

  start(): void {
    try {
      storage()?.setItem(SESSION_KEY, newValue());
    } catch {
      // Sem storage não há onde guardar: o app segue como sem sessão.
    }
  },

  clear(): void {
    try {
      storage()?.removeItem(SESSION_KEY);
    } catch {
      // Nada a fazer: sem storage não há marca gravada.
    }
  },

  /**
   * Avisa quando OUTRA aba muda a marca (o evento storage não dispara na aba
   * que escreveu); key null é um localStorage.clear(). Devolve a função que
   * desfaz a assinatura.
   */
  subscribe(callback: () => void): () => void {
    const onStorage = (event: StorageEvent) => {
      if (event.key === SESSION_KEY || event.key === null) callback();
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  },
};
