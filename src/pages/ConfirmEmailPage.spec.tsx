import { onlineManager } from '@tanstack/react-query';
import { act, screen, waitFor } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
import { delay, HttpResponse } from 'msw';
import { CURRENT_USER_KEY } from '../features/auth/currentUser';
import { forgetLinkCodes } from '../features/auth/linkCode';
import {
  errorBody,
  JOAO,
  loginByEmail,
  MARIA,
  meBySession,
  respondConfirmEmail,
  respondLogout,
  respondMe,
  respondRequestVerification,
  type ErrorResponse,
} from '../test/api';
import { renderApp } from '../test/renderApp';
import { server } from '../test/server';
import { serverSession } from '../test/serverSession';
import { clearSession, hasSession, openSession } from '../test/session';

const CODE = 'codigo-ficticio_ABC-123';
const LINK = `/confirmar-email#codigo=${CODE}`;
const LOGIN_FROM = '/login?from=%2Fconfirmar-email';

const OPEN_AGAIN = 'Abra de novo o link que você recebeu por e-mail.';
const SIGN_IN = 'Entre na sua conta para confirmar o e-mail.';
const ONE_STEP = 'Falta só um passo para confirmar o e-mail da sua conta.';
const DONE = 'E-mail confirmado.';
const INVALID = 'Este link não vale mais.';
const OTHER_ACCOUNT =
  'Este link é de outra conta. Saia desta e entre com a outra para confirmar.';
const GENERIC = 'Não foi possível confirmar o e-mail. Tente de novo.';
const NETWORK =
  'Sem conexão com o servidor. Verifique sua internet e tente de novo.';
const SENT = 'Enviamos um link novo. Ele chega em instantes.';
const RESEND = 'Enviar o link de novo';

const confirmButton = () =>
  screen.findByRole('button', { name: 'Confirmar e-mail' });

function failure(
  status: number,
  code: Parameters<typeof errorBody>[1],
): () => Response {
  return () =>
    HttpResponse.json<ErrorResponse>(errorBody(status, code, 'Texto do back'), {
      status,
    });
}

/** Code que o contrato não conhece: o corpo não pode ser tipado por ele. */
function unknownCode(status: number) {
  return () =>
    HttpResponse.json(
      {
        ...errorBody(status, 'CONFLICT', 'Texto do back'),
        code: 'CODIGO_QUE_O_FRONT_NAO_CONHECE',
      },
      { status },
    );
}

async function signIn(user: UserEvent, account: { user: { email: string } }) {
  await user.type(await screen.findByLabelText('E-mail'), account.user.email);
  await user.type(screen.getByLabelText('Senha'), 'senha-ficticia-123');
  await user.click(screen.getByRole('button', { name: 'Entrar' }));
}

/** Abre o link com a sessão da Maria e o confirm respondendo o que vier. */
function openSigned(...args: Parameters<typeof respondConfirmEmail>) {
  openSession(MARIA);
  const confirm = respondConfirmEmail(...args);
  const resend = respondRequestVerification();
  server.use(confirm.handler, resend.handler);
  return { ...renderApp(LINK), confirm, resend };
}

describe('confirmar e-mail', () => {
  beforeEach(() => {
    clearSession();
    forgetLinkCodes();
  });

  describe('o código do link', () => {
    it('sai do endereço assim que a tela abre, sem criar uma entrada no histórico', async () => {
      const { currentPath, router } = renderApp(LINK);

      await waitFor(() => expect(currentPath()).toBe('/confirmar-email'));
      expect(router.state.historyAction).toBe('REPLACE');
      expect(await screen.findByText(SIGN_IN)).toBeInTheDocument();
    });

    it('não aparece no caminho, no from, no state, no storage nem no console', async () => {
      const setItem = vi.spyOn(Storage.prototype, 'setItem');
      const consoles = (['log', 'info', 'warn', 'error', 'debug'] as const).map(
        (method) => vi.spyOn(console, method),
      );
      onTestFinished(() => {
        setItem.mockRestore();
        consoles.forEach((spy) => spy.mockRestore());
      });
      const confirm = respondConfirmEmail();
      server.use(confirm.handler, loginByEmail(MARIA), meBySession());
      const { user, router } = renderApp(LINK);
      const seen: string[] = [JSON.stringify(router.state.location)];
      router.subscribe(() => {
        seen.push(JSON.stringify(router.state.location));
        if (router.state.navigation.location) {
          seen.push(JSON.stringify(router.state.navigation.location));
        }
      });

      await user.click(await screen.findByRole('button', { name: 'Entrar' }));
      await signIn(user, MARIA);
      await user.click(await confirmButton());
      expect(await screen.findByText(DONE)).toBeInTheDocument();

      expect(seen.length).toBeGreaterThan(1);
      expect(seen.join('\n')).not.toContain(CODE);
      expect(JSON.stringify(setItem.mock.calls)).not.toContain(CODE);
      expect(
        JSON.stringify(consoles.map((spy) => spy.mock.calls)),
      ).not.toContain(CODE);
      expect(document.body.textContent).not.toContain(CODE);
    });

    it.each([
      ['sem hash', '/confirmar-email'],
      ['com caractere proibido', '/confirmar-email#codigo=abc.def'],
      ['com 129 caracteres', `/confirmar-email#codigo=${'a'.repeat(129)}`],
    ])('trata o link %s como link sem código', async (_name, path) => {
      const { currentPath } = renderApp(path);

      expect(await screen.findByText(OPEN_AGAIN)).toBeInTheDocument();
      await waitFor(() => expect(currentPath()).toBe('/confirmar-email'));
    });

    it('um link novo malformado não deixa valer o código anterior', async () => {
      const { router } = renderApp(LINK);
      await screen.findByText(SIGN_IN);

      await act(() => router.navigate('/confirmar-email#codigo=abc.def'));

      expect(await screen.findByText(OPEN_AGAIN)).toBeInTheDocument();
      expect(screen.queryByText(SIGN_IN)).toBeNull();
    });

    it('volta a valer quando a pessoa sai da tela e volta a ela', async () => {
      const { router } = renderApp(LINK);
      await screen.findByText(SIGN_IN);

      await act(() => router.navigate('/rota-que-nao-existe'));
      await act(() => router.navigate('/confirmar-email'));

      expect(await screen.findByText(SIGN_IN)).toBeInTheDocument();
    });
  });

  describe('sem código', () => {
    it('sem sessão, pede para abrir o link de novo e não oferece o envio', async () => {
      renderApp('/confirmar-email');

      expect(
        await screen.findByRole('heading', { name: 'Confirmar e-mail' }),
      ).toBeInTheDocument();
      expect(screen.getByText(OPEN_AGAIN)).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: RESEND })).toBeNull();
    });

    it('com sessão, oferece enviar o link de novo, sem chamar o /auth/me', async () => {
      openSession(MARIA);
      const resend = respondRequestVerification();
      const me = respondMe(MARIA.user);
      server.use(resend.handler, me.handler);
      const { user } = renderApp('/confirmar-email');

      await user.click(await screen.findByRole('button', { name: RESEND }));

      expect(await screen.findByText(SENT)).toBeInTheDocument();
      expect(screen.getByText(OPEN_AGAIN)).toBeInTheDocument();
      expect(resend.requests).toHaveLength(1);
      expect(me.calls()).toBe(0);
    });
  });

  describe('com código e sem sessão', () => {
    it('o botão "Entrar" leva ao login com o from desta tela', async () => {
      const { user, currentPath } = renderApp(LINK);

      await user.click(await screen.findByRole('button', { name: 'Entrar' }));

      await waitFor(() => expect(currentPath()).toBe(LOGIN_FROM));
    });

    it('abre o link, entra, volta e confirma', async () => {
      const confirm = respondConfirmEmail();
      server.use(confirm.handler, loginByEmail(MARIA), meBySession());
      const { user, currentPath } = renderApp(LINK);
      await user.click(await screen.findByRole('button', { name: 'Entrar' }));

      await signIn(user, MARIA);

      expect(await screen.findByText(ONE_STEP)).toBeInTheDocument();
      expect(currentPath()).toBe('/confirmar-email');
      await user.click(await confirmButton());
      expect(await screen.findByText(DONE)).toBeInTheDocument();
      expect(confirm.requests).toEqual([{ token: CODE }]);
    });

    it('passa a pedir a confirmação quando a pessoa entra em outra aba', async () => {
      renderApp(LINK);
      await screen.findByText(SIGN_IN);

      openSession(MARIA);
      act(() => {
        window.dispatchEvent(
          new StorageEvent('storage', { key: 'carcheck.session' }),
        );
      });

      expect(await screen.findByText(ONE_STEP)).toBeInTheDocument();
      expect(await confirmButton()).toBeEnabled();
    });
  });

  describe('com código e sessão', () => {
    it('não confirma sozinha nem chama o /auth/me', async () => {
      const me = respondMe(MARIA.user);
      server.use(me.handler);
      const { confirm } = openSigned();

      expect(await screen.findByText(ONE_STEP)).toBeInTheDocument();
      await delay(100);

      expect(confirm.requests).toHaveLength(0);
      expect(me.calls()).toBe(0);
    });

    it('confirma com o botão, leva o foco para o aviso e oferece a página inicial', async () => {
      const { user, confirm } = openSigned();

      await user.click(await confirmButton());

      expect(await screen.findByText(DONE)).toHaveFocus();
      expect(screen.getByRole('status')).toHaveTextContent(DONE);
      expect(
        screen.getByRole('link', { name: 'Ir para a página inicial' }),
      ).toHaveAttribute('href', '/');
      expect(confirm.requests).toEqual([{ token: CODE }]);
    });

    it('invalida o usuário atual depois de confirmar', async () => {
      const { user, queryClient } = openSigned();
      queryClient.setQueryData(CURRENT_USER_KEY, MARIA.user);

      await user.click(await confirmButton());
      await screen.findByText(DONE);

      expect(queryClient.getQueryState(CURRENT_USER_KEY)?.isInvalidated).toBe(
        true,
      );
    });

    it('esquece o código depois de usado', async () => {
      const { user, router } = openSigned();
      await user.click(await confirmButton());
      await screen.findByText(DONE);

      await act(() => router.navigate('/rota-que-nao-existe'));
      await act(() => router.navigate('/confirmar-email'));

      expect(await screen.findByText(OPEN_AGAIN)).toBeInTheDocument();
    });

    it('mostra "Confirmando…" e manda um POST só com dois cliques', async () => {
      let release = () => {};
      const held = new Promise<void>((resolve) => {
        release = resolve;
      });
      const { confirm } = openSigned(async () => {
        await held;
        return undefined;
      });
      const button = await confirmButton();

      act(() => {
        button.click();
        button.click();
      });

      expect(
        await screen.findByRole('button', { name: 'Confirmando…' }),
      ).toBeDisabled();
      release();
      await screen.findByText(DONE);
      expect(confirm.requests).toHaveLength(1);
    });

    it('no LINK_INVALID, avisa, oferece outro link e esquece o código', async () => {
      const { user, router, resend } = openSigned(failure(400, 'LINK_INVALID'));

      await user.click(await confirmButton());

      expect(await screen.findByRole('alert')).toHaveTextContent(INVALID);
      expect(
        screen.queryByRole('button', { name: 'Confirmar e-mail' }),
      ).toBeNull();
      await user.click(screen.getByRole('button', { name: RESEND }));
      expect(await screen.findByText(SENT)).toBeInTheDocument();
      expect(resend.requests).toHaveLength(1);
      await act(() => router.navigate('/rota-que-nao-existe'));
      await act(() => router.navigate('/confirmar-email'));
      expect(await screen.findByText(OPEN_AGAIN)).toBeInTheDocument();
    });

    it('com o link de outra conta, sai, entra com a certa e confirma com o mesmo código', async () => {
      openSession(MARIA);
      const confirm = respondConfirmEmail(() =>
        serverSession.get()?.id === JOAO.user.id
          ? undefined
          : failure(403, 'LINK_FROM_ANOTHER_ACCOUNT')(),
      );
      const logout = respondLogout();
      server.use(
        confirm.handler,
        logout.handler,
        loginByEmail(MARIA, JOAO),
        meBySession(),
      );
      const { user, currentPath } = renderApp(LINK);
      await user.click(await confirmButton());
      expect(await screen.findByRole('alert')).toHaveTextContent(OTHER_ACCOUNT);

      await user.click(
        screen.getByRole('button', { name: 'Sair e entrar com a outra conta' }),
      );

      await waitFor(() => expect(currentPath()).toBe(LOGIN_FROM));
      expect(logout.requests).toHaveLength(1);
      expect(hasSession()).toBe(false);
      await signIn(user, JOAO);
      await user.click(await confirmButton());
      expect(await screen.findByText(DONE)).toBeInTheDocument();
      expect(confirm.requests).toEqual([{ token: CODE }, { token: CODE }]);
    });

    it('com o link de outra conta, a troca de login em outra aba traz o botão de volta', async () => {
      openSession(MARIA);
      const confirm = respondConfirmEmail(() =>
        serverSession.get()?.id === JOAO.user.id
          ? undefined
          : failure(403, 'LINK_FROM_ANOTHER_ACCOUNT')(),
      );
      server.use(confirm.handler);
      const { user } = renderApp(LINK);
      await user.click(await confirmButton());
      expect(await screen.findByRole('alert')).toHaveTextContent(OTHER_ACCOUNT);

      openSession(JOAO);
      act(() => {
        window.dispatchEvent(
          new StorageEvent('storage', { key: 'carcheck.session' }),
        );
      });

      const button = await confirmButton();
      expect(screen.queryByText(OTHER_ACCOUNT)).toBeNull();
      await user.click(button);
      expect(await screen.findByText(DONE)).toBeInTheDocument();
      expect(confirm.requests).toEqual([{ token: CODE }, { token: CODE }]);
    });

    it('com o link de outra conta e o logout falhando, continua logada e avisa', async () => {
      openSession(MARIA);
      const confirm = respondConfirmEmail(
        failure(403, 'LINK_FROM_ANOTHER_ACCOUNT'),
      );
      const logout = respondLogout(() => HttpResponse.error());
      server.use(confirm.handler, logout.handler);
      const { user, currentPath } = renderApp(LINK);
      await user.click(await confirmButton());

      await user.click(
        await screen.findByRole('button', {
          name: 'Sair e entrar com a outra conta',
        }),
      );

      expect(
        await screen.findByText(
          'Não foi possível sair. Verifique sua conexão e tente de novo.',
        ),
      ).toBeInTheDocument();
      expect(currentPath()).toBe('/confirmar-email');
      expect(hasSession()).toBe(true);
    });

    it('com a sessão vencida (401), vai para o login, volta e confirma', async () => {
      openSession(MARIA);
      let expired = true;
      const confirm = respondConfirmEmail(() => {
        if (!expired) return undefined;
        expired = false;
        serverSession.end();
        return failure(401, 'UNAUTHENTICATED')();
      });
      server.use(confirm.handler, loginByEmail(MARIA), meBySession());
      const { user, currentPath } = renderApp(LINK);

      await user.click(await confirmButton());

      await waitFor(() => expect(currentPath()).toBe(LOGIN_FROM));
      await signIn(user, MARIA);
      await user.click(await confirmButton());
      expect(await screen.findByText(DONE)).toBeInTheDocument();
      expect(confirm.requests).toEqual([{ token: CODE }, { token: CODE }]);
    });

    it.each([
      ['a rede cai', () => HttpResponse.error(), NETWORK],
      [
        'o servidor responde 429',
        failure(429, 'TOO_MANY_REQUESTS'),
        'Muitas tentativas. Aguarde um minuto e tente de novo.',
      ],
      [
        'o servidor responde 500',
        failure(500, 'INTERNAL_ERROR'),
        'O servidor está com problemas. Tente de novo em instantes.',
      ],
      [
        'há conflito de transação',
        failure(409, 'TRANSACTION_CONFLICT'),
        GENERIC,
      ],
      ['o code é desconhecido', unknownCode(409), GENERIC],
    ])(
      'quando %s, mostra a mensagem e mantém o botão',
      async (_name, respond, message) => {
        const { user } = openSigned(respond);

        await user.click(await confirmButton());

        expect(await screen.findByRole('alert')).toHaveTextContent(message);
        expect(await confirmButton()).toBeEnabled();
      },
    );

    it('offline, falha na hora e não envia sozinho quando a rede volta', async () => {
      const { user, confirm } = openSigned(() =>
        onlineManager.isOnline() ? undefined : HttpResponse.error(),
      );
      const button = await confirmButton();
      onTestFinished(() => onlineManager.setOnline(true));
      act(() => onlineManager.setOnline(false));

      await user.click(button);

      expect(await screen.findByRole('alert')).toHaveTextContent(NETWORK);
      act(() => onlineManager.setOnline(true));
      await delay(500);
      expect(confirm.requests).toHaveLength(1);
    });
  });

  describe('pedir o link de novo', () => {
    async function askAgain(
      ...args: Parameters<typeof respondRequestVerification>
    ) {
      openSession(MARIA);
      const resend = respondRequestVerification(...args);
      server.use(resend.handler);
      const app = renderApp('/confirmar-email');
      await app.user.click(await screen.findByRole('button', { name: RESEND }));
      return { ...app, resend };
    }

    it('anuncia o envio como status', async () => {
      await askAgain();

      await waitFor(() =>
        expect(screen.getByRole('status')).toHaveTextContent(SENT),
      );
    });

    it('mostra "Enviando…" e manda um POST só com dois cliques', async () => {
      let release = () => {};
      const held = new Promise<void>((resolve) => {
        release = resolve;
      });
      openSession(MARIA);
      const resend = respondRequestVerification(async () => {
        await held;
        return undefined;
      });
      server.use(resend.handler);
      renderApp('/confirmar-email');
      const button = await screen.findByRole('button', { name: RESEND });

      act(() => {
        button.click();
        button.click();
      });

      expect(
        await screen.findByRole('button', { name: 'Enviando…' }),
      ).toBeDisabled();
      release();
      await screen.findByText(SENT);
      expect(resend.requests).toEqual([null]);
    });

    it.each([
      [
        'LINK_REQUEST_TOO_SOON',
        failure(429, 'LINK_REQUEST_TOO_SOON'),
        'Você acabou de pedir um link. Espere um minuto e tente de novo.',
      ],
      [
        'LINK_REQUEST_DAILY_LIMIT',
        failure(429, 'LINK_REQUEST_DAILY_LIMIT'),
        'Você já pediu links demais. Tente de novo mais tarde.',
      ],
      [
        'EMAIL_ALREADY_VERIFIED',
        failure(409, 'EMAIL_ALREADY_VERIFIED'),
        'O seu e-mail já está confirmado.',
      ],
      [
        'TOO_MANY_REQUESTS',
        failure(429, 'TOO_MANY_REQUESTS'),
        'Muitas tentativas. Aguarde um minuto e tente de novo.',
      ],
      [
        'INTERNAL_ERROR',
        failure(500, 'INTERNAL_ERROR'),
        'O servidor está com problemas. Tente de novo em instantes.',
      ],
      [
        'code desconhecido',
        unknownCode(409),
        'Não foi possível enviar o link. Tente de novo.',
      ],
      ['rede', () => HttpResponse.error(), NETWORK],
    ])('mostra a mensagem de %s', async (_name, respond, message) => {
      await askAgain(respond);

      expect(await screen.findByText(message)).toBeInTheDocument();
    });

    it('no EMAIL_ALREADY_VERIFIED, invalida o usuário atual', async () => {
      openSession(MARIA);
      server.use(
        respondRequestVerification(failure(409, 'EMAIL_ALREADY_VERIFIED'))
          .handler,
      );
      const { user, queryClient } = renderApp('/confirmar-email');
      const button = await screen.findByRole('button', { name: RESEND });
      queryClient.setQueryData(CURRENT_USER_KEY, MARIA.user);

      await user.click(button);
      await screen.findByText('O seu e-mail já está confirmado.');

      expect(queryClient.getQueryState(CURRENT_USER_KEY)?.isInvalidated).toBe(
        true,
      );
    });

    it('offline, falha na hora e não envia sozinho quando a rede volta', async () => {
      onTestFinished(() => onlineManager.setOnline(true));
      act(() => onlineManager.setOnline(false));
      const { resend } = await askAgain(() =>
        onlineManager.isOnline() ? undefined : HttpResponse.error(),
      );

      expect(await screen.findByRole('alert')).toHaveTextContent(NETWORK);
      act(() => onlineManager.setOnline(true));
      await delay(500);
      expect(resend.requests).toHaveLength(1);
    });

    it('depois de um erro, deixa pedir de novo', async () => {
      let calls = 0;
      const { user, resend } = await askAgain(() => {
        calls += 1;
        return calls === 1
          ? failure(429, 'LINK_REQUEST_TOO_SOON')()
          : undefined;
      });
      await screen.findByRole('alert');

      await user.click(screen.getByRole('button', { name: RESEND }));

      expect(await screen.findByText(SENT)).toBeInTheDocument();
      expect(resend.requests).toHaveLength(2);
    });

    it('no EMAIL_ALREADY_VERIFIED, avisa como status e sem alerta', async () => {
      await askAgain(failure(409, 'EMAIL_ALREADY_VERIFIED'));

      await waitFor(() =>
        expect(screen.getByRole('status')).toHaveTextContent(
          'O seu e-mail já está confirmado.',
        ),
      );
      expect(screen.queryByRole('alert')).toBeNull();
    });

    it('com a sessão vencida (401), vai para o login com o from', async () => {
      const { currentPath } = await askAgain(() => {
        serverSession.end();
        return failure(401, 'UNAUTHENTICATED')();
      });

      await waitFor(() => expect(currentPath()).toBe(LOGIN_FROM));
      expect(hasSession()).toBe(false);
    });
  });

  describe('outro link com a tela aberta', () => {
    const OTHER_CODE = 'outro-codigo-ficticio';
    const OTHER_LINK = `/confirmar-email#codigo=${OTHER_CODE}`;

    it.each([
      ['recusado', failure(400, 'LINK_INVALID'), INVALID],
      ['confirmado', () => undefined, DONE],
    ])(
      'depois de um link %s, volta o botão e envia o código novo',
      async (_name, respond, message) => {
        let calls = 0;
        const { user, router, confirm } = openSigned(() => {
          calls += 1;
          return calls === 1 ? respond() : undefined;
        });
        await user.click(await confirmButton());
        await screen.findByText(message);

        await act(() => router.navigate(OTHER_LINK));

        await user.click(await confirmButton());
        expect(await screen.findByText(DONE)).toBeInTheDocument();
        expect(confirm.requests).toEqual([
          { token: CODE },
          { token: OTHER_CODE },
        ]);
      },
    );

    it('o envio antigo, ao terminar, não apaga o código novo', async () => {
      let release = () => {};
      const held = new Promise<void>((resolve) => {
        release = resolve;
      });
      let calls = 0;
      const { user, router, queryClient, confirm } = openSigned(async () => {
        calls += 1;
        if (calls === 1) await held;
        return undefined;
      });
      await user.click(await confirmButton());
      await screen.findByRole('button', { name: 'Confirmando…' });
      await act(() => router.navigate(OTHER_LINK));

      release();
      await waitFor(() => expect(queryClient.isMutating()).toBe(0));

      await user.click(await confirmButton());
      expect(await screen.findByText(DONE)).toBeInTheDocument();
      expect(confirm.requests).toEqual([
        { token: CODE },
        { token: OTHER_CODE },
      ]);
    });
  });

  it('ao sair da tela, não deixa o código no cache de mutations', async () => {
    const { user, router, queryClient } = openSigned();
    await user.click(await confirmButton());
    await screen.findByText(DONE);

    await act(() => router.navigate('/rota-que-nao-existe'));

    await waitFor(() =>
      expect(
        JSON.stringify(
          queryClient
            .getMutationCache()
            .getAll()
            .map((mutation) => mutation.state.variables),
        ),
      ).not.toContain(CODE),
    );
  });
});
