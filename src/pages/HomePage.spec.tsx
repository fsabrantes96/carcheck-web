import { screen } from '@testing-library/react';
import { tokenStore } from '../api/tokenStore';
import { MARIA, respondMe } from '../test/api';
import { renderApp } from '../test/renderApp';
import { server } from '../test/server';

describe('HomePage', () => {
  beforeEach(() => {
    tokenStore.clear();
  });

  it('tem o link "Ver anúncios" para a lista pública', async () => {
    tokenStore.set(MARIA.token);
    server.use(respondMe(MARIA.user).handler);

    renderApp('/');

    expect(
      await screen.findByRole('link', { name: 'Ver anúncios' }),
    ).toHaveAttribute('href', '/anuncios');
  });
});
