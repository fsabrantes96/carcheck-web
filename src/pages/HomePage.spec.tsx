import { screen, waitFor } from '@testing-library/react';
import { JOAO, MARIA, respondMe } from '../test/api';
import { renderApp } from '../test/renderApp';
import { server } from '../test/server';
import { clearSession, openSession } from '../test/session';

describe('HomePage', () => {
  beforeEach(() => {
    clearSession();
  });

  it('tem o link "Ver anúncios" para a lista pública', async () => {
    openSession(MARIA);
    server.use(respondMe(MARIA.user).handler);

    renderApp('/');

    expect(
      await screen.findByRole('link', { name: 'Ver anúncios' }),
    ).toHaveAttribute('href', '/anuncios');
  });

  it.each([
    ['sem a role', MARIA, 'Quero ser avaliador'],
    ['com a role', JOAO, 'Meu perfil de avaliador'],
  ])('%s, tem o link para o perfil de avaliador', async (_, account, name) => {
    openSession(account);
    server.use(respondMe(account.user).handler);

    renderApp('/');

    await waitFor(() =>
      expect(screen.queryByRole('link', { name })).not.toBeNull(),
    );
    expect(screen.getByRole('link', { name })).toHaveAttribute(
      'href',
      '/perfil-avaliador',
    );
  });
});
