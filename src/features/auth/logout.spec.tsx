import { screen, waitFor } from '@testing-library/react';
import {
  JOAO,
  loginByEmail,
  MARIA,
  meByToken,
  respondMe,
} from '../../test/api';
import { renderApp } from '../../test/renderApp';
import { server } from '../../test/server';
import {
  clearSession,
  hasSession,
  openSession,
  sessionValue,
} from '../../test/session';
import { CURRENT_USER_KEY } from './currentUser';

describe('logout', () => {
  beforeEach(() => {
    clearSession();
  });

  it('apaga o token, limpa o cache e volta para /login sem from', async () => {
    openSession(MARIA);
    server.use(meByToken(MARIA));
    const { user, queryClient, currentPath } = renderApp('/');
    queryClient.setQueryData(['dado-do-usuario'], 'dado da Maria');

    await user.click(await screen.findByRole('button', { name: 'Sair' }));

    await waitFor(() => expect(currentPath()).toBe('/login'));
    expect(hasSession()).toBe(false);
    expect(queryClient.getQueryData(['dado-do-usuario'])).toBeUndefined();
    expect(queryClient.getQueryData(CURRENT_USER_KEY)).toBeUndefined();
  });

  it('apaga o token e limpa o cache mesmo se a navegação para o login falhar', async () => {
    openSession(MARIA);
    server.use(meByToken(MARIA));
    const { user, router, queryClient } = renderApp('/');
    queryClient.setQueryData(['dado-do-usuario'], 'dado da Maria');
    await screen.findByRole('button', { name: 'Sair' });
    vi.spyOn(router, 'navigate').mockRejectedValue(
      new Error('navegação bloqueada'),
    );

    await user.click(screen.getByRole('button', { name: 'Sair' }));

    await waitFor(() =>
      expect(queryClient.getQueryData(['dado-do-usuario'])).toBeUndefined(),
    );
    expect(hasSession()).toBe(false);
  });

  it('depois de sair e entrar com outro usuário, não mostra nada do primeiro', async () => {
    openSession(MARIA);
    server.use(meByToken(MARIA, JOAO), loginByEmail(MARIA, JOAO));
    const { user, queryClient } = renderApp('/');
    queryClient.setQueryData(['dado-do-usuario'], 'dado da Maria');
    await user.click(await screen.findByRole('button', { name: 'Sair' }));

    await user.type(await screen.findByLabelText('E-mail'), JOAO.user.email);
    await user.type(screen.getByLabelText('Senha'), 'senha-do-joao-123');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByText(/João Lima/)).toBeInTheDocument();
    expect(screen.queryByText(/Maria Souza/)).not.toBeInTheDocument();
    expect(queryClient.getQueryData(['dado-do-usuario'])).toBeUndefined();
    expect(sessionValue()).toBe(JOAO.token);
  });

  it('não busca o /auth/me de novo depois de sair', async () => {
    openSession(MARIA);
    const me = respondMe(MARIA.user);
    server.use(me.handler);
    const { user, queryClient } = renderApp('/');

    await user.click(await screen.findByRole('button', { name: 'Sair' }));
    await screen.findByRole('form', { name: 'Entrar' });
    await waitFor(() => expect(queryClient.isFetching()).toBe(0));

    expect(me.calls()).toBe(1);
  });
});
