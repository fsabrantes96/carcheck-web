import { onlineManager } from '@tanstack/react-query';
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
import { delay, HttpResponse } from 'msw';
import {
  errorBody,
  MARIA,
  respondRequestPasswordReset,
  type ErrorResponse,
} from '../test/api';
import { renderApp } from '../test/renderApp';
import { server } from '../test/server';
import { clearSession } from '../test/session';

const PATH = '/esqueci-minha-senha';
const EMAIL = MARIA.user.email;
const SENT = `Se ${EMAIL} tiver uma conta, o link chega em instantes. Ele vale por 1 hora.`;
const HELP =
  'Não chegou? Veja a caixa de spam e confira se o e-mail acima está certo. Para pedir outro link, espere um minuto e comece de novo pelo login.';
const GENERIC = 'Não foi possível enviar o link. Tente de novo.';
const NETWORK =
  'Sem conexão com o servidor. Verifique sua internet e tente de novo.';

async function submit(user: UserEvent, email: string = EMAIL) {
  await user.click(await screen.findByLabelText('E-mail'));
  if (email !== '') await user.paste(email);
  await user.click(screen.getByRole('button', { name: 'Enviar link' }));
}

function open(...args: Parameters<typeof respondRequestPasswordReset>) {
  const request = respondRequestPasswordReset(...args);
  server.use(request.handler);
  return { ...renderApp(PATH), request };
}

describe('esqueci minha senha', () => {
  beforeEach(() => {
    clearSession();
  });

  it('mostra o título, o texto, o campo e o link de volta', async () => {
    renderApp(PATH);

    expect(
      await screen.findByRole('heading', { name: 'Esqueci minha senha' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'Informe o e-mail da sua conta para receber um link e criar uma senha nova.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('E-mail')).toHaveAttribute(
      'autocomplete',
      'username',
    );
    expect(
      screen.getByRole('form', { name: 'Esqueci minha senha' }),
    ).toHaveAttribute('method', 'post');
    expect(
      screen.getByRole('link', { name: 'Voltar para o login' }),
    ).toHaveAttribute('href', '/login');
  });

  it.each([
    ['vazio', '', 'Informe um e-mail válido.'],
    ['sem formato de e-mail', 'maria', 'Informe um e-mail válido.'],
    [
      'com mais de 254 caracteres',
      `${'a'.repeat(250)}@x.com`,
      'O e-mail pode ter no máximo 254 caracteres.',
    ],
  ])(
    'com o e-mail %s, mostra o erro no campo e não envia',
    async (_name, email, message) => {
      const { user, request } = open();

      await submit(user, email);

      const field = screen.getByLabelText('E-mail');
      expect(field).toHaveAccessibleDescription(message);
      expect(field).toHaveFocus();
      await delay(100);
      expect(request.requests).toHaveLength(0);
    },
  );

  it('apaga o erro quando a pessoa digita', async () => {
    const { user } = open();
    await submit(user, 'maria');

    await user.type(screen.getByLabelText('E-mail'), 'a');

    // Pelo aria-invalid: o toBeValid também olha a validade nativa do
    // type="email", que reprova o texto ainda sem "@".
    const field = screen.getByLabelText('E-mail');
    expect(field).toHaveAttribute('aria-invalid', 'false');
    expect(field).not.toHaveAccessibleDescription();
  });

  it('envia o e-mail e troca o formulário pelo aviso, com o foco', async () => {
    const { user, request } = open();

    await submit(user);

    const notice = await screen.findByRole('status');
    expect(notice).toHaveTextContent(SENT);
    expect(notice).toHaveTextContent(HELP);
    expect(notice).toHaveFocus();
    expect(screen.queryByRole('form')).toBeNull();
    expect(
      screen.getByRole('link', { name: 'Voltar para o login' }),
    ).toBeInTheDocument();
    expect(request.requests).toEqual([{ email: EMAIL }]);
  });

  it('depois do envio a tela fica fixa, e quem volta a ela vê o formulário vazio', async () => {
    const { user, currentPath } = open();
    await submit(user);

    expect(await screen.findByRole('status')).toHaveTextContent(SENT);
    expect(screen.queryByRole('form')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
    const back = screen.getByRole('link', { name: 'Voltar para o login' });
    expect(screen.getAllByRole('link')).toEqual([back]);

    await user.click(back);
    await waitFor(() => expect(currentPath()).toBe('/login'));
    await user.click(
      await screen.findByRole('link', { name: 'Esqueci minha senha' }),
    );

    await waitFor(() => expect(currentPath()).toBe(PATH));
    expect(await screen.findByLabelText('E-mail')).toHaveValue('');
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('mostra "Enviando…" e manda um POST só com dois submits', async () => {
    let release = () => {};
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    const { user, request } = open(async () => {
      await held;
      return undefined;
    });
    await user.click(await screen.findByLabelText('E-mail'));
    await user.paste(EMAIL);
    const form = screen.getByRole('form', { name: 'Esqueci minha senha' });

    fireEvent.submit(form);
    fireEvent.submit(form);

    expect(
      await screen.findByRole('button', { name: 'Enviando…' }),
    ).toBeDisabled();
    release();
    await screen.findByRole('status');
    expect(request.requests).toHaveLength(1);
  });

  it.each([
    [
      'TOO_MANY_REQUESTS',
      429,
      'TOO_MANY_REQUESTS',
      'Muitas tentativas. Aguarde um minuto e tente de novo.',
    ],
    [
      'INTERNAL_ERROR',
      500,
      'INTERNAL_ERROR',
      'O servidor está com problemas. Tente de novo em instantes.',
    ],
    ['TRANSACTION_CONFLICT', 409, 'TRANSACTION_CONFLICT', GENERIC],
  ] as const)(
    'no %s, mostra a mensagem e mantém o formulário',
    async (_name, status, code, message) => {
      const { user } = open(() =>
        HttpResponse.json<ErrorResponse>(
          errorBody(status, code, 'Texto do back'),
          { status },
        ),
      );

      await submit(user);

      expect(await screen.findByRole('alert')).toHaveTextContent(message);
      expect(screen.getByLabelText('E-mail')).toHaveValue(EMAIL);
      expect(screen.getByRole('button', { name: 'Enviar link' })).toBeEnabled();
    },
  );

  it('num code desconhecido, mostra a mensagem genérica', async () => {
    const { user } = open(() =>
      HttpResponse.json(
        {
          ...errorBody(409, 'CONFLICT', 'Texto do back'),
          code: 'CODIGO_QUE_O_FRONT_NAO_CONHECE',
        },
        { status: 409 },
      ),
    );

    await submit(user);

    expect(await screen.findByRole('alert')).toHaveTextContent(GENERIC);
  });

  it('offline, falha na hora e não envia sozinho quando a rede volta', async () => {
    const { user, request } = open(() =>
      onlineManager.isOnline() ? undefined : HttpResponse.error(),
    );
    await screen.findByLabelText('E-mail');
    onTestFinished(() => onlineManager.setOnline(true));
    act(() => onlineManager.setOnline(false));

    await submit(user);

    expect(await screen.findByRole('alert')).toHaveTextContent(NETWORK);
    act(() => onlineManager.setOnline(true));
    await delay(500);
    expect(request.requests).toHaveLength(1);
  });

  it('depois de um erro, deixa enviar de novo', async () => {
    let calls = 0;
    const { user, request } = open(() => {
      calls += 1;
      return calls === 1 ? HttpResponse.error() : undefined;
    });
    await submit(user);
    await screen.findByRole('alert');

    await user.click(screen.getByRole('button', { name: 'Enviar link' }));

    expect(await screen.findByRole('status')).toHaveTextContent(SENT);
    expect(request.requests).toHaveLength(2);
  });

  it('tira o alerta do envio anterior quando o seguinte é inválido', async () => {
    const { user } = open(() => HttpResponse.error());
    await submit(user);
    await screen.findByRole('alert');

    await user.clear(screen.getByLabelText('E-mail'));
    await user.click(screen.getByRole('button', { name: 'Enviar link' }));

    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
  });

  it('"Voltar para o login" leva ao login', async () => {
    const { user, currentPath } = open();

    await user.click(
      await screen.findByRole('link', { name: 'Voltar para o login' }),
    );

    await waitFor(() => expect(currentPath()).toBe('/login'));
  });
});
