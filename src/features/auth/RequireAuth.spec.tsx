import { screen, waitFor } from '@testing-library/react';
import { delay, http, HttpResponse } from 'msw';
import {
  clearSession,
  hasSession,
  openSession,
  sessionValue,
} from '../../test/session';
import {
  API_URL,
  errorBody,
  MARIA,
  respondMe,
  type ErrorResponse,
} from '../../test/api';
import { renderApp } from '../../test/renderApp';
import { server } from '../../test/server';

describe('rota protegida', () => {
  beforeEach(() => {
    clearSession();
  });

  it('redireciona para /login?from=<caminho atual> ao abrir rota protegida sem sessão', async () => {
    const { currentPath } = renderApp('/?aba=2#topo');

    await waitFor(() =>
      expect(currentPath()).toBe('/login?from=%2F%3Faba%3D2%23topo'),
    );
  });

  it('mostra carregando enquanto o /auth/me não responde', async () => {
    openSession(MARIA);
    server.use(
      http.get(`${API_URL}/auth/me`, async () => {
        await delay('infinite');
      }),
    );

    const { queryClient } = renderApp('/');

    expect(await screen.findByRole('status')).toHaveTextContent('Carregando…');
    // A resposta nunca chega: cancela a busca para o fim do teste não
    // esperar por ela (src/test/pendingQueries.ts).
    await queryClient.cancelQueries();
  });

  it('mostra a página inicial quando o /auth/me traz um role que o front não conhece', async () => {
    openSession(MARIA);
    // Role fora do contrato atual: o handler não pode ser tipado pelo
    // CurrentUserResponseDto.
    server.use(
      http.get(`${API_URL}/auth/me`, () =>
        HttpResponse.json({ ...MARIA.user, roles: ['USER', 'SUPERVISOR'] }),
      ),
    );

    renderApp('/');

    expect(await screen.findByText(/Maria Souza/)).toBeInTheDocument();
  });

  it('mostra erro e o botão de tentar de novo quando o /auth/me falha por rede, sem apagar a marca', async () => {
    openSession(MARIA);
    const marker = sessionValue();
    server.use(http.get(`${API_URL}/auth/me`, () => HttpResponse.error()));

    const { currentPath } = renderApp('/');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível carregar sua sessão.',
    );
    expect(
      screen.getByRole('button', { name: 'Tentar de novo' }),
    ).toBeInTheDocument();
    expect(marker).not.toBeNull();
    expect(sessionValue()).toBe(marker);
    expect(currentPath()).toBe('/');
  });

  it('mostra erro sem apagar a marca num 500 do /auth/me', async () => {
    openSession(MARIA);
    const marker = sessionValue();
    server.use(
      http.get<never, never, ErrorResponse>(`${API_URL}/auth/me`, () =>
        HttpResponse.json(
          errorBody(500, 'INTERNAL_ERROR', 'Erro interno do servidor'),
          { status: 500 },
        ),
      ),
    );

    renderApp('/');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível carregar sua sessão.',
    );
    expect(marker).not.toBeNull();
    expect(sessionValue()).toBe(marker);
  });

  it('carrega a página inicial ao tentar de novo depois de uma falha do /auth/me', async () => {
    openSession(MARIA);
    server.use(
      http.get(`${API_URL}/auth/me`, () => HttpResponse.error(), {
        once: true,
      }),
      respondMe(MARIA.user).handler,
    );
    const { user } = renderApp('/');

    await user.click(
      await screen.findByRole('button', { name: 'Tentar de novo' }),
    );

    expect(await screen.findByText(/Maria Souza/)).toBeInTheDocument();
  });

  it('não aninha outro from num 401 do /auth/me estando no login com maiúscula e barra no fim', async () => {
    openSession(MARIA);
    server.use(
      http.get<never, never, ErrorResponse>(`${API_URL}/auth/me`, () =>
        HttpResponse.json(
          errorBody(401, 'UNAUTHENTICATED', 'Token inválido ou expirado'),
          { status: 401 },
        ),
      ),
    );
    const { currentPath } = renderApp('/Login/?from=%2Fanuncios');

    expect(
      await screen.findByRole('form', { name: 'Entrar' }),
    ).toBeInTheDocument();
    expect(hasSession()).toBe(false);
    expect(currentPath()).toBe('/Login/?from=%2Fanuncios');
  });

  it('apaga a marca, limpa o cache e redireciona para /login?from=<caminho> num 401 do /auth/me, sem chamar o /auth/me de novo', async () => {
    openSession(MARIA);
    let meCalls = 0;
    server.use(
      http.get<never, never, ErrorResponse>(`${API_URL}/auth/me`, () => {
        meCalls += 1;
        return HttpResponse.json(
          errorBody(401, 'UNAUTHENTICATED', 'Token inválido ou expirado'),
          { status: 401 },
        );
      }),
    );
    const { queryClient, currentPath } = renderApp('/?aba=2');
    queryClient.setQueryData(['dado-do-usuario'], 'dado da Maria');

    // O formulário só aparece depois do redirecionamento e da tela de login
    // já sem sessão: um laço de refetch teria chamado o /auth/me de novo.
    expect(
      await screen.findByRole('form', { name: 'Entrar' }),
    ).toBeInTheDocument();

    expect(currentPath()).toBe('/login?from=%2F%3Faba%3D2');
    expect(hasSession()).toBe(false);
    expect(queryClient.getQueryData(['dado-do-usuario'])).toBeUndefined();
    expect(meCalls).toBe(1);
  });
});
