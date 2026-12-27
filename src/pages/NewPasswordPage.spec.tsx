import { onlineManager } from '@tanstack/react-query';
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
import { delay, HttpResponse } from 'msw';
import { forgetLinkCodes } from '../features/auth/linkCode';
import {
  errorBody,
  JOAO,
  listingsPage,
  MARIA,
  meBySession,
  respondListings,
  respondLogout,
  respondResetPassword,
  type ErrorResponse,
} from '../test/api';
import { renderApp } from '../test/renderApp';
import { server } from '../test/server';
import {
  clearSession,
  hasSession,
  openSession,
  sessionValue,
} from '../test/session';

const CODE = 'codigo-ficticio_ABC-123';
const LINK = `/nova-senha#codigo=${CODE}`;
const PASSWORD = 'senha-ficticia-nova';
const DONE = 'Senha trocada. Entre com a senha nova.';
const OPEN_AGAIN = 'Abra de novo o link que você recebeu por e-mail.';
const INVALID = 'Este link não vale mais.';
const MISMATCH = 'As senhas não são iguais.';
const SHORT = 'A senha precisa ter pelo menos 8 caracteres.';
const GENERIC = 'Não foi possível trocar a senha. Tente de novo.';
const NETWORK =
  'Sem conexão com o servidor. Verifique sua internet e tente de novo.';

const first = () => screen.getByLabelText('Nova senha');
const second = () => screen.getByLabelText('Repita a nova senha');
const submitButton = () => screen.getByRole('button', { name: 'Trocar senha' });

async function fill(
  user: UserEvent,
  password: string = PASSWORD,
  repeated: string = password,
) {
  await screen.findByLabelText('Nova senha');
  if (password !== '') {
    await user.click(first());
    await user.paste(password);
  }
  if (repeated !== '') {
    await user.click(second());
    await user.paste(repeated);
  }
}

async function submit(user: UserEvent, ...values: [string?, string?]) {
  await fill(user, ...values);
  await user.click(submitButton());
}

function open(...args: Parameters<typeof respondResetPassword>) {
  const reset = respondResetPassword(...args);
  const logout = respondLogout();
  server.use(reset.handler, logout.handler);
  return { ...renderApp(LINK), reset, logout };
}

function failure(
  status: number,
  code: Parameters<typeof errorBody>[1],
): () => Response {
  return () =>
    HttpResponse.json<ErrorResponse>(errorBody(status, code, 'Texto do back'), {
      status,
    });
}

describe('senha nova', () => {
  beforeEach(() => {
    clearSession();
    forgetLinkCodes();
  });

  describe('sem código', () => {
    it.each([
      ['sem hash', '/nova-senha'],
      ['com um código inválido', '/nova-senha#codigo=abc.def'],
    ])('%s, pede para abrir o link de novo', async (_name, path) => {
      renderApp(path);

      expect(
        await screen.findByRole('heading', { name: 'Senha nova' }),
      ).toBeInTheDocument();
      expect(screen.getByText(OPEN_AGAIN)).toBeInTheDocument();
      expect(
        screen.getByRole('link', { name: 'Pedir um link novo' }),
      ).toHaveAttribute('href', '/esqueci-minha-senha');
      expect(screen.queryByRole('form')).toBeNull();
    });

    it('não usa o código da tela de confirmação', async () => {
      const { router } = renderApp(`/confirmar-email#codigo=${CODE}`);
      await screen.findByRole('button', { name: 'Entrar' });

      await act(() => router.navigate('/nova-senha'));

      expect(await screen.findByText(OPEN_AGAIN)).toBeInTheDocument();
    });
  });

  describe('formulário', () => {
    it('tira o código do endereço e mostra os dois campos e o aviso', async () => {
      const { currentPath, router } = open();

      await waitFor(() => expect(currentPath()).toBe('/nova-senha'));
      expect(router.state.historyAction).toBe('REPLACE');
      for (const field of [first(), second()]) {
        expect(field).toHaveAttribute('type', 'password');
        expect(field).toHaveAttribute('autocomplete', 'new-password');
      }
      expect(
        screen.getByText(
          'Depois da troca, todos os aparelhos saem da sua conta.',
        ),
      ).toBeInTheDocument();
      expect(screen.getByRole('form', { name: 'Senha nova' })).toHaveAttribute(
        'method',
        'post',
      );
    });

    it.each([
      ['curta', 'curta', 'curta', SHORT, SHORT],
      [
        'com mais de 72 bytes',
        'é'.repeat(37),
        'é'.repeat(37),
        'A senha é longa demais. Use até 72 caracteres; letra com acento conta como 2 e emoji, como 4.',
        'A senha é longa demais. Use até 72 caracteres; letra com acento conta como 2 e emoji, como 4.',
      ],
    ])(
      'com a senha %s, mostra o erro do cadastro nos campos e não envia',
      async (_name, password, repeated, firstError, secondError) => {
        const { user, reset } = open();

        await submit(user, password, repeated);

        expect(first()).toHaveAccessibleDescription(firstError);
        expect(second()).toHaveAccessibleDescription(secondError);
        expect(first()).toHaveFocus();
        await delay(100);
        expect(reset.requests).toHaveLength(0);
      },
    );

    it('com senhas diferentes, mostra o erro no segundo campo, com o foco, e não envia', async () => {
      const { user, reset } = open();

      await submit(user, PASSWORD, `${PASSWORD}x`);

      expect(second()).toHaveAccessibleDescription(MISMATCH);
      expect(second()).toHaveFocus();
      expect(first()).toBeValid();
      await delay(100);
      expect(reset.requests).toHaveLength(0);
    });

    it('digitar num campo apaga o erro dele', async () => {
      const { user } = open();
      await submit(user, 'curta', 'outra');

      await user.type(second(), 'a');

      expect(second()).toBeValid();
      expect(first()).toBeInvalid();
    });
  });

  describe('troca com sucesso', () => {
    it('envia só o token e a senha e vai para o login com o aviso', async () => {
      const { user, reset, currentPath, router } = open();

      await submit(user);

      expect(await screen.findByText(DONE)).toBeInTheDocument();
      expect(screen.getByRole('status')).toHaveTextContent(DONE);
      expect(currentPath()).toBe('/login');
      expect(router.state.historyAction).toBe('REPLACE');
      expect(reset.requests).toEqual([{ token: CODE, password: PASSWORD }]);
    });

    it('não deixa a senha no state, na URL nem no cache de mutations', async () => {
      const { user, router, queryClient } = open();

      await submit(user);
      await screen.findByText(DONE);

      expect(JSON.stringify(router.state.location)).not.toContain(PASSWORD);
      await waitFor(() =>
        expect(
          JSON.stringify(
            queryClient
              .getMutationCache()
              .getAll()
              .map((mutation) => mutation.state.variables),
          ),
        ).not.toContain(PASSWORD),
      );
    });

    it('esquece o código', async () => {
      const { user, router } = open();
      await submit(user);
      await screen.findByText(DONE);

      await act(() => router.navigate('/nova-senha'));

      expect(await screen.findByText(OPEN_AGAIN)).toBeInTheDocument();
    });

    it('sem sessão, não chama o logout', async () => {
      const { user, logout } = open();

      await submit(user);
      await screen.findByText(DONE);

      expect(logout.requests).toHaveLength(0);
    });

    it('com sessão, chama o logout, apaga a marca e limpa o cache', async () => {
      openSession(MARIA);
      const timeout = vi.spyOn(AbortSignal, 'timeout');
      onTestFinished(() => timeout.mockRestore());
      const { user, logout, queryClient } = open();
      queryClient.setQueryData(['dado-do-usuario'], 'dado da Maria');

      await submit(user);

      expect(await screen.findByText(DONE)).toBeInTheDocument();
      expect(logout.requests).toHaveLength(1);
      expect(timeout).toHaveBeenCalledWith(10_000);
      expect(hasSession()).toBe(false);
      expect(queryClient.getQueryData(['dado-do-usuario'])).toBeUndefined();
    });

    it.each([
      ['a rede cai', () => HttpResponse.error()],
      ['o servidor responde 500', failure(500, 'INTERNAL_ERROR')],
    ])(
      'com sessão e o logout falhando porque %s, apaga a marca mesmo assim',
      async (_name, respond) => {
        openSession(MARIA);
        const reset = respondResetPassword();
        const logout = respondLogout(respond);
        server.use(reset.handler, logout.handler);
        const { user, queryClient } = renderApp(LINK);
        queryClient.setQueryData(['dado-do-usuario'], 'dado da Maria');

        await submit(user);

        expect(await screen.findByText(DONE)).toBeInTheDocument();
        expect(logout.requests).toHaveLength(1);
        expect(hasSession()).toBe(false);
        expect(queryClient.getQueryData(['dado-do-usuario'])).toBeUndefined();
      },
    );

    it('mostra "Trocando…" e manda um POST só com dois submits', async () => {
      let release = () => {};
      const held = new Promise<void>((resolve) => {
        release = resolve;
      });
      const { user, reset } = open(async () => {
        await held;
        return undefined;
      });
      await fill(user);
      const form = screen.getByRole('form', { name: 'Senha nova' });

      fireEvent.submit(form);
      fireEvent.submit(form);

      expect(
        await screen.findByRole('button', { name: 'Trocando…' }),
      ).toBeDisabled();
      release();
      await screen.findByText(DONE);
      expect(reset.requests).toHaveLength(1);
    });
  });

  describe('troca com erro', () => {
    it('no LINK_INVALID, troca o formulário pelo aviso e esquece o código', async () => {
      const { user, router } = open(failure(400, 'LINK_INVALID'));

      await submit(user);

      expect(await screen.findByRole('alert')).toHaveTextContent(INVALID);
      expect(screen.queryByRole('form')).toBeNull();
      expect(
        screen.getByRole('link', { name: 'Pedir um link novo' }),
      ).toHaveAttribute('href', '/esqueci-minha-senha');
      await act(() => router.navigate('/rota-que-nao-existe'));
      await act(() => router.navigate('/nova-senha'));
      expect(await screen.findByText(OPEN_AGAIN)).toBeInTheDocument();
    });

    it.each([
      [
        'VALIDATION_FAILED',
        failure(400, 'VALIDATION_FAILED'),
        'Confira a senha informada.',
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
      ['TRANSACTION_CONFLICT', failure(409, 'TRANSACTION_CONFLICT'), GENERIC],
      [
        'code desconhecido',
        () =>
          HttpResponse.json(
            {
              ...errorBody(409, 'CONFLICT', 'Texto do back'),
              code: 'CODIGO_QUE_O_FRONT_NAO_CONHECE',
            },
            { status: 409 },
          ),
        GENERIC,
      ],
      ['rede', () => HttpResponse.error(), NETWORK],
    ])(
      'no caso %s, mostra a mensagem e mantém os campos preenchidos',
      async (_name, respond, message) => {
        openSession(MARIA);
        const { user, logout } = open(respond);

        await submit(user);

        expect(await screen.findByRole('alert')).toHaveTextContent(message);
        expect(first()).toHaveValue(PASSWORD);
        expect(second()).toHaveValue(PASSWORD);
        expect(submitButton()).toBeEnabled();
        expect(logout.requests).toHaveLength(0);
        expect(hasSession()).toBe(true);
      },
    );

    it('offline, falha na hora e não envia sozinho quando a rede volta', async () => {
      const { user, reset } = open(() =>
        onlineManager.isOnline() ? undefined : HttpResponse.error(),
      );
      await fill(user);
      onTestFinished(() => onlineManager.setOnline(true));
      act(() => onlineManager.setOnline(false));

      await user.click(submitButton());

      expect(await screen.findByRole('alert')).toHaveTextContent(NETWORK);
      act(() => onlineManager.setOnline(true));
      await delay(500);
      expect(reset.requests).toHaveLength(1);
    });

    it('depois de um erro, sair da tela esquece o código', async () => {
      const { user, router } = open(() => HttpResponse.error());
      await submit(user);
      await screen.findByRole('alert');

      await act(() => router.navigate('/rota-que-nao-existe'));
      await act(() => router.navigate('/nova-senha'));

      expect(screen.queryByText(OPEN_AGAIN)).toBeInTheDocument();
      expect(screen.queryByRole('form')).toBeNull();
    });

    it('depois de um erro, envia de novo sem sair da tela', async () => {
      let calls = 0;
      const { user, reset } = open(() => {
        calls += 1;
        return calls === 1 ? HttpResponse.error() : undefined;
      });
      await submit(user);
      await screen.findByRole('alert');

      await user.click(submitButton());

      expect(await screen.findByText(DONE)).toBeInTheDocument();
      expect(reset.requests).toHaveLength(2);
    });

    it('tira o alerta do envio anterior quando o seguinte é inválido', async () => {
      const { user } = open(() => HttpResponse.error());
      await submit(user);
      await screen.findByRole('alert');

      await user.clear(second());
      await user.click(submitButton());

      await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
    });
  });

  describe('durante e depois do envio', () => {
    function hold() {
      let release = () => {};
      const held = new Promise<void>((resolve) => {
        release = resolve;
      });
      return { held, release };
    }

    it('envia a senha como foi digitada, com os espaços das pontas', async () => {
      const spaced = `  ${PASSWORD}  `;
      const { user, reset } = open();

      await submit(user, spaced);
      await screen.findByText(DONE);

      expect(reset.requests).toEqual([{ token: CODE, password: spaced }]);
    });

    it('durante o logout, continua em "Trocando…", sem pedir o link de novo', async () => {
      openSession(MARIA);
      const gate = hold();
      const reset = respondResetPassword();
      const logout = respondLogout(async () => {
        await gate.held;
        return undefined;
      });
      server.use(reset.handler, logout.handler);
      const { user } = renderApp(LINK);
      await submit(user);

      await waitFor(() => expect(logout.requests).toHaveLength(1));

      expect(screen.getByRole('button', { name: 'Trocando…' })).toBeDisabled();
      expect(screen.queryByText(OPEN_AGAIN)).toBeNull();
      gate.release();
      expect(await screen.findByText(DONE)).toBeInTheDocument();
    });

    it('se outra aba entrar durante o logout, a marca nova não é apagada', async () => {
      openSession(MARIA);
      const gate = hold();
      const reset = respondResetPassword();
      // 204 sem encerrar a sessão simulada: no servidor, já vale a do João.
      const logout = respondLogout(async () => {
        await gate.held;
        return new HttpResponse(null, { status: 204 });
      });
      server.use(reset.handler, logout.handler, meBySession());
      const { user, currentPath } = renderApp(LINK);
      await submit(user);
      await waitFor(() => expect(logout.requests).toHaveLength(1));

      openSession(JOAO);
      const newMarker = sessionValue();
      act(() => {
        window.dispatchEvent(
          new StorageEvent('storage', { key: 'carcheck.session' }),
        );
      });
      gate.release();
      await waitFor(() => expect(currentPath()).not.toContain('nova-senha'));

      expect(sessionValue()).toBe(newMarker);
    });

    it('quem sai da tela durante o envio fica onde está, e o login antigo é encerrado', async () => {
      openSession(MARIA);
      const gate = hold();
      const reset = respondResetPassword(async () => {
        await gate.held;
        return undefined;
      });
      const logout = respondLogout();
      server.use(
        reset.handler,
        logout.handler,
        respondListings(listingsPage([], 0)).handler,
      );
      const { user, router, queryClient, currentPath } = renderApp(LINK);
      await submit(user);
      await waitFor(() => expect(reset.requests).toHaveLength(1));
      await act(() => router.navigate('/anuncios'));

      gate.release();
      await waitFor(() => expect(queryClient.isMutating()).toBe(0));

      await waitFor(() => expect(hasSession()).toBe(false));
      expect(logout.requests).toHaveLength(1);
      expect(currentPath()).toBe('/anuncios');
    });
  });

  describe('outro link com a tela aberta', () => {
    const OTHER_CODE = 'outro-codigo-ficticio';
    const OTHER_LINK = `/nova-senha#codigo=${OTHER_CODE}`;

    it('esvazia os campos e os erros', async () => {
      const { user, router } = open();
      await submit(user, 'curta', 'outra');

      await act(() => router.navigate(OTHER_LINK));

      expect(first()).toHaveValue('');
      expect(second()).toHaveValue('');
      expect(first()).toHaveAttribute('aria-invalid', 'false');
      expect(second()).toHaveAttribute('aria-invalid', 'false');
    });

    it('depois de um LINK_INVALID, volta o formulário e envia o código novo', async () => {
      let calls = 0;
      const { user, router, reset } = open(() => {
        calls += 1;
        return calls === 1 ? failure(400, 'LINK_INVALID')() : undefined;
      });
      await submit(user);
      await screen.findByText(INVALID);

      await act(() => router.navigate(OTHER_LINK));
      await submit(user);

      expect(await screen.findByText(DONE)).toBeInTheDocument();
      expect(reset.requests[1]).toEqual({
        token: OTHER_CODE,
        password: PASSWORD,
      });
    });
  });
});
