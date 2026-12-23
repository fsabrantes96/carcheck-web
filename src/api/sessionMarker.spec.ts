import { sessionMarker } from './sessionMarker';

// Literal de propósito: é a chave que as outras abas observam.
const KEY = 'carcheck.session';

function storageError(): never {
  throw new DOMException('Acesso negado', 'SecurityError');
}

function blockStorage() {
  vi.spyOn(window, 'localStorage', 'get').mockImplementation(storageError);
}

/** O evento que o navegador manda quando outra aba muda o localStorage. */
function storageEvent(key: string | null) {
  window.dispatchEvent(new StorageEvent('storage', { key }));
}

/** Assina e desfaz a assinatura no fim do teste. */
function subscribe() {
  const callback = vi.fn();
  const unsubscribe = sessionMarker.subscribe(callback);
  onTestFinished(unsubscribe);
  return { callback, unsubscribe };
}

describe('sessionMarker', () => {
  beforeEach(() => {
    sessionMarker.clear();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe('marca', () => {
    it('devolve null quando não há sessão', () => {
      expect(sessionMarker.get()).toBeNull();
    });

    it('grava no localStorage, na chave carcheck.session, o valor que o get devolve', () => {
      const setItem = vi.spyOn(Storage.prototype, 'setItem');

      sessionMarker.start();

      const marker = sessionMarker.get();
      expect(marker).toEqual(expect.stringMatching(/.{16,}/));
      expect(setItem.mock.calls).toEqual([[KEY, marker]]);
    });

    it('lê do localStorage, não do sessionStorage', () => {
      sessionMarker.start();
      blockStorage();

      expect(sessionMarker.get()).toBeNull();
    });

    it('grava um valor novo a cada start', () => {
      sessionMarker.start();
      const first = sessionMarker.get();

      sessionMarker.start();

      expect(sessionMarker.get()).not.toBe(first);
    });

    it('funciona sem o crypto.randomUUID, que não existe em http fora do localhost', () => {
      vi.stubGlobal('crypto', {
        getRandomValues: crypto.getRandomValues.bind(crypto),
      });

      sessionMarker.start();

      expect(sessionMarker.get()).not.toBeNull();
    });

    it('apaga a marca com clear', () => {
      sessionMarker.start();

      sessionMarker.clear();

      expect(sessionMarker.get()).toBeNull();
    });
  });

  describe('storage bloqueado', () => {
    it('devolve null quando o getItem lança erro', () => {
      sessionMarker.start();
      vi.spyOn(Storage.prototype, 'getItem').mockImplementation(storageError);

      expect(sessionMarker.get()).toBeNull();
    });

    it('devolve null quando o próprio acesso ao localStorage lança erro', () => {
      blockStorage();

      expect(sessionMarker.get()).toBeNull();
    });

    it.each([
      ['start', () => sessionMarker.start()],
      ['clear', () => sessionMarker.clear()],
      ['subscribe', () => sessionMarker.subscribe(() => {})()],
    ])(
      'não lança no %s quando o próprio acesso ao localStorage lança erro',
      (_name, action) => {
        blockStorage();

        expect(action).not.toThrow();
      },
    );

    it('não lança quando o setItem lança erro', () => {
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(storageError);

      expect(() => sessionMarker.start()).not.toThrow();
    });

    it('não lança quando o removeItem lança erro', () => {
      vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(
        storageError,
      );

      expect(() => sessionMarker.clear()).not.toThrow();
    });
  });

  describe('subscribe', () => {
    it.each([
      ['a chave da marca', KEY],
      ['key null (localStorage.clear())', null],
    ])('avisa quando outra aba muda %s', (_name, key) => {
      const { callback } = subscribe();

      storageEvent(key);

      expect(callback).toHaveBeenCalledTimes(1);
    });

    it('ignora outra chave', () => {
      const { callback } = subscribe();

      storageEvent('outra.chave');

      expect(callback).not.toHaveBeenCalled();
    });

    it('não avisa mais depois de desfeito', () => {
      const { callback, unsubscribe } = subscribe();

      unsubscribe();
      storageEvent(KEY);

      expect(callback).not.toHaveBeenCalled();
    });
  });
});
