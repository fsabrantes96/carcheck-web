import { onlineManager } from '@tanstack/react-query';
import { act, screen, waitFor } from '@testing-library/react';
import { delay, HttpResponse } from 'msw';
import {
  errorBody,
  JOAO,
  listingsPage,
  loginByEmail,
  MARIA,
  meBySession,
  respondListings,
  respondLogout,
  respondMe,
} from '../../test/api';
import { renderApp } from '../../test/renderApp';
import { server } from '../../test/server';
import { serverSession } from '../../test/serverSession';
import {
  clearSession,
  hasSession,
  openSession,
  sessionValue,
} from '../../test/session';
import { CURRENT_USER_KEY } from './currentUser';

const FAILED = 'Não foi possível sair. Verifique sua conexão e tente de novo.';

const exit = () => screen.findByRole('button', { name: 'Sair' });

/** A página inicial da Maria, com o logout respondendo o que o teste mandar. */
async function openHome(...args: Parameters<typeof respondLogout>) {
  openSession(MARIA);
  const logout = respondLogout(...args);
  server.use(meBySession(), logout.handler);
  const app = renderApp('/');
  const button = await exit();
  app.queryClient.setQueryData(['dado-do-usuario'], 'dado da Maria');
  return { ...app, logout, button };
}

function failure(status: 401 | 429 | 500) {
  const code = {
    401: 'UNAUTHENTICATED',
    429: 'TOO_MANY_REQUESTS',
    500: 'INTERNAL_ERROR',
  } as const;
  return HttpResponse.json(errorBody(status, code[status], 'Texto do back'), {
    status,
  });
}

/** Uma resposta que só chega quando o teste quiser. */
function hold() {
  let release = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { held, release };
}

describe('logout', () => {
  beforeEach(() => {
    clearSession();
  });

  describe('com o 204', () => {
    it('envia o POST /auth/logout, sem Authorization', async () => {
      const { user, logout, button } = await openHome();

      await user.click(button);

      await waitFor(() =>
        expect(logout.requests).toEqual([{ authorization: null }]),
      );
    });

    it('apaga a marca, limpa o cache e volta para /login sem from', async () => {
      const { user, queryClient, currentPath, button } = await openHome();

      await user.click(button);

      await waitFor(() => expect(currentPath()).toBe('/login'));
      expect(hasSession()).toBe(false);
      expect(queryClient.getQueryData(['dado-do-usuario'])).toBeUndefined();
      expect(queryClient.getQueryData(CURRENT_USER_KEY)).toBeUndefined();
    });

    it('apaga a marca e limpa o cache mesmo se a navegação para o login falhar', async () => {
      const { user, router, queryClient, button } = await openHome();
      vi.spyOn(router, 'navigate').mockRejectedValue(
        new Error('navegação bloqueada'),
      );

      await user.click(button);

      await waitFor(() =>
        expect(queryClient.getQueryData(['dado-do-usuario'])).toBeUndefined(),
      );
      expect(hasSession()).toBe(false);
    });

    it('sai mesmo se a pessoa mudar de tela durante o envio', async () => {
      const gate = hold();
      const { user, currentPath, button } = await openHome(async () => {
        await gate.held;
        return undefined;
      });
      server.use(respondListings(listingsPage([], 0)).handler);
      await user.click(button);
      await user.click(screen.getByRole('link', { name: 'Ver anúncios' }));

      gate.release();

      await waitFor(() => expect(currentPath()).toBe('/login'));
      expect(hasSession()).toBe(false);
    });

    it('depois de sair e entrar com outro usuário, não mostra nada do primeiro', async () => {
      const { user, queryClient, button } = await openHome();
      server.use(loginByEmail(MARIA, JOAO));
      await user.click(button);

      await user.type(await screen.findByLabelText('E-mail'), JOAO.user.email);
      await user.type(screen.getByLabelText('Senha'), 'senha-do-joao-123');
      await user.click(screen.getByRole('button', { name: 'Entrar' }));

      expect(await screen.findByText(/João Lima/)).toBeInTheDocument();
      expect(screen.queryByText(/Maria Souza/)).not.toBeInTheDocument();
      expect(queryClient.getQueryData(['dado-do-usuario'])).toBeUndefined();
      expect(hasSession()).toBe(true);
      expect(serverSession.get()).toEqual(JOAO.user);
    });

    it('não busca o /auth/me de novo depois de sair', async () => {
      openSession(MARIA);
      const me = respondMe(MARIA.user);
      server.use(me.handler, respondLogout().handler);
      const { user, queryClient } = renderApp('/');

      await user.click(await exit());
      await screen.findByRole('form', { name: 'Entrar' });
      await waitFor(() => expect(queryClient.isFetching()).toBe(0));

      expect(me.calls()).toBe(1);
    });
  });

  describe('enquanto envia', () => {
    it('mostra "Saindo…" desabilitado', async () => {
      const gate = hold();
      const { user, currentPath, button } = await openHome(async () => {
        await gate.held;
        return undefined;
      });

      await user.click(button);

      expect(
        await screen.findByRole('button', { name: 'Saindo…' }),
      ).toBeDisabled();
      gate.release();
      await waitFor(() => expect(currentPath()).toBe('/login'));
    });

    it('manda um POST só com dois cliques', async () => {
      const { logout, currentPath, button } = await openHome();

      act(() => {
        button.click();
        button.click();
      });

      await waitFor(() => expect(currentPath()).toBe('/login'));
      // Dá tempo para um eventual segundo envio chegar.
      await delay(100);
      expect(logout.requests).toHaveLength(1);
    });
  });

  describe('quando falha', () => {
    /** A pessoa continua logada, nada é apagado e o alerta aparece. */
    async function staysLoggedIn(
      app: Awaited<ReturnType<typeof openHome>>,
      marker: string | null,
    ) {
      expect(await screen.findByRole('alert')).toHaveTextContent(FAILED);
      expect(marker).not.toBeNull();
      expect(sessionValue()).toBe(marker);
      expect(app.currentPath()).toBe('/');
      expect(app.queryClient.getQueryData(['dado-do-usuario'])).toBe(
        'dado da Maria',
      );
      expect(app.queryClient.getQueryData(CURRENT_USER_KEY)).toEqual(
        MARIA.user,
      );
      expect(await exit()).toBeEnabled();
    }

    it.each([
      ['a rede cai', () => HttpResponse.error()],
      ['o servidor responde 500', () => failure(500)],
      ['o servidor responde 429', () => failure(429)],
      // A rota não documenta 401: é falha comum, não queda da sessão.
      ['o servidor responde 401', () => failure(401)],
    ])('mantém a sessão e avisa quando %s', async (_name, respond) => {
      const app = await openHome(respond);
      const marker = sessionValue();

      await app.user.click(app.button);

      await staysLoggedIn(app, marker);
    });

    it('desiste depois de 10 segundos, mantém a sessão e avisa', async () => {
      const controller = new AbortController();
      const timeout = vi
        .spyOn(AbortSignal, 'timeout')
        .mockReturnValue(controller.signal);
      const app = await openHome(async () => {
        await delay('infinite');
        return undefined;
      });
      const marker = sessionValue();

      await app.user.click(app.button);
      await screen.findByRole('button', { name: 'Saindo…' });
      expect(timeout).toHaveBeenCalledWith(10_000);
      act(() => {
        controller.abort(new DOMException('Tempo esgotado', 'TimeoutError'));
      });

      await staysLoggedIn(app, marker);
    });

    it('tira o alerta na tentativa seguinte, que funciona', async () => {
      const gate = hold();
      let calls = 0;
      const { user, currentPath, button } = await openHome(async () => {
        calls += 1;
        if (calls === 1) return failure(500);
        await gate.held;
        return undefined;
      });
      await user.click(button);
      await screen.findByRole('alert');

      await user.click(await exit());

      await screen.findByRole('button', { name: 'Saindo…' });
      expect(screen.queryByRole('alert')).toBeNull();
      gate.release();
      await waitFor(() => expect(currentPath()).toBe('/login'));
      expect(hasSession()).toBe(false);
    });

    it('offline, falha na hora e não envia sozinho quando a rede volta', async () => {
      // O onlineManager não corta a rede: offline, quem falha é o handler.
      const app = await openHome(() =>
        onlineManager.isOnline() ? undefined : HttpResponse.error(),
      );
      const marker = sessionValue();
      onTestFinished(() => onlineManager.setOnline(true));
      act(() => onlineManager.setOnline(false));

      await app.user.click(app.button);

      await staysLoggedIn(app, marker);
      act(() => onlineManager.setOnline(true));
      // Dá tempo para um eventual envio automático.
      await delay(500);
      expect(app.logout.requests).toHaveLength(1);
      expect(sessionValue()).toBe(marker);
    });
  });
});
