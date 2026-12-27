import { onlineManager } from '@tanstack/react-query';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { clearSession, hasSession, openSession } from '../test/session';
import {
  API_URL,
  errorBody,
  MARIA,
  respondMe,
  respondRegister,
  type ErrorResponse,
  type RegisterBody,
  type UserResponse,
} from '../test/api';
import { renderApp } from '../test/renderApp';
import { server } from '../test/server';

const PASSWORD = 'senha-secreta-123';
const NOTICE =
  'Conta criada. Enviamos um link para confirmar o seu e-mail. Entre com seu e-mail e senha.';

/** Preenche o formulário colando os valores (user.type interpreta { e [). */
async function fillRegister(
  user: UserEvent,
  values: Partial<RegisterBody> = {},
) {
  const fields = [
    ['Nome', values.name ?? MARIA.user.name],
    ['E-mail', values.email ?? MARIA.user.email],
    ['Senha', values.password ?? PASSWORD],
  ] as const;
  await screen.findByLabelText('Nome');
  for (const [label, value] of fields) {
    await user.click(screen.getByLabelText(label));
    await user.paste(value);
  }
}

async function submitRegister(
  user: UserEvent,
  values: Partial<RegisterBody> = {},
) {
  await fillRegister(user, values);
  await user.click(screen.getByRole('button', { name: 'Criar conta' }));
}

/** POST /auth/register respondendo sempre o mesmo erro; conta as chamadas. */
function respondRegisterError(status: number, body: ErrorResponse) {
  let calls = 0;
  server.use(
    http.post<never, RegisterBody, ErrorResponse>(
      `${API_URL}/auth/register`,
      () => {
        calls += 1;
        return HttpResponse.json(body, { status });
      },
    ),
  );
  return { calls: () => calls };
}

describe('tela de cadastro', () => {
  beforeEach(() => {
    clearSession();
  });

  describe('formulário', () => {
    it('liga cada campo a um label e usa autocomplete de nome, e-mail e senha nova', async () => {
      renderApp('/cadastro');

      expect(await screen.findByLabelText('Nome')).toHaveAttribute(
        'autocomplete',
        'name',
      );
      const email = screen.getByLabelText('E-mail');
      expect(email).toHaveAttribute('autocomplete', 'email');
      expect(email).toHaveAttribute('type', 'email');
      const password = screen.getByLabelText('Senha');
      expect(password).toHaveAttribute('autocomplete', 'new-password');
      expect(password).toHaveAttribute('type', 'password');
    });

    it('usa method post no formulário', async () => {
      renderApp('/cadastro');

      expect(
        await screen.findByRole('form', { name: 'Criar conta' }),
      ).toHaveAttribute('method', 'post');
    });

    it('desabilita o botão e mostra o role="status" enquanto envia', async () => {
      server.use(
        http.post(`${API_URL}/auth/register`, async () => {
          await delay('infinite');
        }),
      );
      const { user } = renderApp('/cadastro');

      await submitRegister(user);

      await waitFor(() =>
        expect(screen.getByRole('status')).toHaveTextContent('Criando conta…'),
      );
      expect(
        screen.getByRole('button', { name: 'Criar conta' }),
      ).toBeDisabled();
    });

    it('não envia duas vezes com dois submits seguidos', async () => {
      const register = respondRegister(MARIA);
      server.use(register.handler);
      const { user } = renderApp('/cadastro');
      await fillRegister(user);
      const form = screen.getByRole('form', { name: 'Criar conta' });

      fireEvent.submit(form);
      fireEvent.submit(form);

      await screen.findByText(NOTICE);
      // Dá tempo para um eventual segundo envio chegar.
      await delay(100);
      expect(register.requests).toHaveLength(1);
    });

    it('tem o link "Já tenho conta" para o login', async () => {
      renderApp('/cadastro');

      expect(
        await screen.findByRole('link', { name: 'Já tenho conta' }),
      ).toHaveAttribute('href', '/login');
    });

    it('com sessão, vai para a página inicial', async () => {
      openSession(MARIA);
      server.use(respondMe(MARIA.user).handler);
      const { currentPath } = renderApp('/cadastro');

      expect(await screen.findByText(/Maria Souza/)).toBeInTheDocument();
      expect(currentPath()).toBe('/');
    });
  });

  describe('cadastro com sucesso', () => {
    it('envia exatamente nome, e-mail e senha, com trim no nome', async () => {
      const register = respondRegister(MARIA);
      server.use(register.handler);
      const { user } = renderApp('/cadastro');

      await submitRegister(user, { name: '  Maria Souza  ' });

      await waitFor(() => expect(register.requests).toHaveLength(1));
      expect(register.requests[0]?.body).toEqual({
        name: 'Maria Souza',
        email: MARIA.user.email,
        password: PASSWORD,
      });
    });

    // A prova com sessão é a do client.spec.ts (POST /auth/register): aqui,
    // com sessão, a tela redireciona para / antes de mostrar o formulário.
    it('não envia Authorization sem sessão', async () => {
      const register = respondRegister(MARIA);
      server.use(register.handler);
      const { user } = renderApp('/cadastro');

      await submitRegister(user);

      await waitFor(() => expect(register.requests).toHaveLength(1));
      expect(register.requests[0]?.authorization).toBeNull();
    });

    it('navega para o login com o aviso e o e-mail da resposta preenchido', async () => {
      server.use(respondRegister(MARIA).handler);
      const { user, currentPath } = renderApp('/cadastro');

      await submitRegister(user, { email: 'Maria@Example.com' });

      expect(await screen.findByText(NOTICE)).toBeInTheDocument();
      expect(currentPath()).toBe('/login');
      expect(screen.getByLabelText('E-mail')).toHaveValue(MARIA.user.email);
    });

    it('não deixa a senha no state da navegação nem na URL', async () => {
      server.use(respondRegister(MARIA).handler);
      const { user, router } = renderApp('/cadastro');

      await submitRegister(user);
      await screen.findByText(NOTICE);

      expect(JSON.stringify(router.state.location)).not.toContain(PASSWORD);
    });

    it('não abre sessão', async () => {
      server.use(respondRegister(MARIA).handler);
      const { user } = renderApp('/cadastro');

      await submitRegister(user);
      await screen.findByText(NOTICE);

      expect(hasSession()).toBe(false);
    });

    it('não deixa a senha no cache de mutations', async () => {
      server.use(respondRegister(MARIA).handler);
      const { user, queryClient } = renderApp('/cadastro');

      await submitRegister(user);
      await screen.findByText(NOTICE);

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

    it('não navega se a pessoa saiu da tela durante o envio', async () => {
      let release = () => {};
      const released = new Promise<void>((resolve) => {
        release = resolve;
      });
      server.use(
        http.post<never, RegisterBody, UserResponse>(
          `${API_URL}/auth/register`,
          async () => {
            await released;
            const { id, name, email, createdAt } = MARIA.user;
            return HttpResponse.json(
              { id, name, email, createdAt },
              { status: 201 },
            );
          },
        ),
      );
      const { user, router, queryClient, currentPath } = renderApp('/cadastro');
      await submitRegister(user);
      await waitFor(() => expect(queryClient.isMutating()).toBe(1));

      await user.click(screen.getByRole('link', { name: 'Já tenho conta' }));
      release();
      await waitFor(() => expect(queryClient.isMutating()).toBe(0));

      expect(currentPath()).toBe('/login');
      expect(router.state.location.state).toBeNull();
    });
  });

  describe('validação antes de enviar', () => {
    const INVALID = { name: 'M', email: 'maria', password: 'curta' };

    it('mostra o erro de cada campo inválido', async () => {
      const { user } = renderApp('/cadastro');

      await submitRegister(user, INVALID);

      const name = screen.getByLabelText('Nome');
      expect(name).toHaveAccessibleDescription(
        'O nome precisa ter de 2 a 100 caracteres.',
      );
      expect(name).toBeInvalid();
      expect(screen.getByLabelText('E-mail')).toHaveAccessibleDescription(
        'Informe um e-mail válido.',
      );
      expect(screen.getByLabelText('Senha')).toHaveAccessibleDescription(
        'A senha precisa ter pelo menos 8 caracteres.',
      );
    });

    it('leva o foco para o primeiro campo inválido', async () => {
      const { user } = renderApp('/cadastro');

      await submitRegister(user, INVALID);

      expect(screen.getByLabelText('Nome')).toHaveFocus();
    });

    it('não chama a API com campo inválido', async () => {
      const register = respondRegister(MARIA);
      server.use(register.handler);
      const { user } = renderApp('/cadastro');

      await submitRegister(user, INVALID);

      await delay(100);
      expect(register.requests).toHaveLength(0);
    });

    it('apaga o erro do campo quando a pessoa digita nele', async () => {
      const { user } = renderApp('/cadastro');
      await submitRegister(user, { name: 'M' });
      const name = screen.getByLabelText('Nome');
      expect(name).toBeInvalid();

      await user.type(name, 'a');

      expect(name).toBeValid();
      expect(name).not.toHaveAccessibleDescription();
    });

    it('tira o alerta do envio anterior quando o seguinte é inválido', async () => {
      respondRegisterError(
        409,
        errorBody(409, 'EMAIL_ALREADY_REGISTERED', 'E-mail já cadastrado'),
      );
      const { user } = renderApp('/cadastro');
      await submitRegister(user);
      await screen.findByRole('alert');

      await user.clear(screen.getByLabelText('Nome'));
      await user.click(screen.getByRole('button', { name: 'Criar conta' }));

      await waitFor(() =>
        expect(screen.queryByRole('alert')).not.toBeInTheDocument(),
      );
    });

    it.each([
      ['acento', 'é'.repeat(37)],
      ['emoji', '😀'.repeat(19)],
    ])(
      'não chama a API com senha de até 72 caracteres e mais de 72 bytes por causa de %s',
      async (_case, password) => {
        const register = respondRegister(MARIA);
        server.use(register.handler);
        const { user } = renderApp('/cadastro');

        await submitRegister(user, { password });

        expect(screen.getByLabelText('Senha')).toHaveAccessibleDescription(
          'A senha é longa demais. Use até 72 caracteres; letra com acento conta como 2 e emoji, como 4.',
        );
        await delay(100);
        expect(register.requests).toHaveLength(0);
      },
    );
  });

  describe('cadastro com erro', () => {
    it('mostra a mensagem de e-mail já cadastrado no EMAIL_ALREADY_REGISTERED e mantém os dados digitados', async () => {
      respondRegisterError(
        409,
        errorBody(409, 'EMAIL_ALREADY_REGISTERED', 'E-mail já cadastrado'),
      );
      const { user, currentPath } = renderApp('/cadastro');

      await submitRegister(user);

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Este e-mail já tem cadastro. Entre na sua conta ou use outro e-mail.',
      );
      expect(currentPath()).toBe('/cadastro');
      expect(screen.getByLabelText('Nome')).toHaveValue(MARIA.user.name);
      expect(screen.getByLabelText('E-mail')).toHaveValue(MARIA.user.email);
      expect(screen.getByLabelText('Senha')).toHaveValue(PASSWORD);
    });

    it('no EMAIL_ALREADY_REGISTERED, oferece o link "Esqueci minha senha"', async () => {
      respondRegisterError(
        409,
        errorBody(409, 'EMAIL_ALREADY_REGISTERED', 'E-mail já cadastrado'),
      );
      const { user } = renderApp('/cadastro');

      await submitRegister(user);

      expect(
        await screen.findByRole('link', { name: 'Esqueci minha senha' }),
      ).toHaveAttribute('href', '/esqueci-minha-senha');
    });

    it.each([
      [400, 'VALIDATION_FAILED'],
      [429, 'TOO_MANY_REQUESTS'],
      [500, 'INTERNAL_ERROR'],
      [409, 'CONFLICT'],
    ] as const)(
      'num erro %i %s, não oferece o link "Esqueci minha senha"',
      async (status, code) => {
        respondRegisterError(status, errorBody(status, code, 'Texto do back'));
        const { user } = renderApp('/cadastro');

        await submitRegister(user);
        await screen.findByRole('alert');

        expect(
          screen.queryByRole('link', { name: 'Esqueci minha senha' }),
        ).toBeNull();
      },
    );

    it('mostra a mensagem geral no VALIDATION_FAILED, sem o texto do errors[]', async () => {
      respondRegisterError(400, {
        ...errorBody(400, 'VALIDATION_FAILED', 'Dados inválidos'),
        errors: ['email must be an email'],
      });
      const { user } = renderApp('/cadastro');

      await submitRegister(user);

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Confira os dados informados.',
      );
      expect(screen.queryByText(/must be an email/)).not.toBeInTheDocument();
    });

    it('mostra a mensagem de muitas tentativas no TOO_MANY_REQUESTS', async () => {
      respondRegisterError(
        429,
        errorBody(429, 'TOO_MANY_REQUESTS', 'Muitas requisições'),
      );
      const { user } = renderApp('/cadastro');

      await submitRegister(user);

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Muitas tentativas. Aguarde um minuto e tente de novo.',
      );
    });

    it('mostra a mensagem de servidor num 500', async () => {
      respondRegisterError(
        500,
        errorBody(500, 'INTERNAL_ERROR', 'Erro interno do servidor'),
      );
      const { user } = renderApp('/cadastro');

      await submitRegister(user);

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'O servidor está com problemas. Tente de novo em instantes.',
      );
    });

    it('não repete o POST num 500', async () => {
      const register = respondRegisterError(
        500,
        errorBody(500, 'INTERNAL_ERROR', 'Erro interno do servidor'),
      );
      const { user } = renderApp('/cadastro');

      await submitRegister(user);
      await screen.findByRole('alert');

      // Dá tempo para uma eventual nova tentativa automática.
      await delay(1500);
      expect(register.calls()).toBe(1);
    });

    it('mostra a mensagem genérica num code desconhecido e deixa enviar de novo', async () => {
      // Code que o contrato não conhece: o handler não pode ser tipado pelo
      // ErrorResponseDto.
      server.use(
        http.post(`${API_URL}/auth/register`, () =>
          HttpResponse.json(
            {
              ...errorBody(409, 'CONFLICT', 'Algo novo'),
              code: 'CODIGO_QUE_O_FRONT_NAO_CONHECE',
            },
            { status: 409 },
          ),
        ),
      );
      const { user } = renderApp('/cadastro');
      await submitRegister(user);
      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Não foi possível criar a conta. Tente de novo.',
      );

      server.use(respondRegister(MARIA).handler);
      await user.click(screen.getByRole('button', { name: 'Criar conta' }));

      expect(await screen.findByText(NOTICE)).toBeInTheDocument();
    });

    it('mostra a mensagem de falta de conexão quando a rede cai e reabilita o botão', async () => {
      server.use(
        http.post(`${API_URL}/auth/register`, () => HttpResponse.error()),
      );
      const { user } = renderApp('/cadastro');

      await submitRegister(user);

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Sem conexão com o servidor. Verifique sua internet e tente de novo.',
      );
      expect(screen.getByRole('button', { name: 'Criar conta' })).toBeEnabled();
    });

    it('mostra a mensagem de falta de conexão com o navegador offline, sem deixar o envio pausado', async () => {
      server.use(
        http.post(`${API_URL}/auth/register`, () => HttpResponse.error()),
      );
      onlineManager.setOnline(false);
      onTestFinished(() => onlineManager.setOnline(true));
      const { user } = renderApp('/cadastro');

      await submitRegister(user);

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Sem conexão com o servidor. Verifique sua internet e tente de novo.',
      );
    });
  });
});
