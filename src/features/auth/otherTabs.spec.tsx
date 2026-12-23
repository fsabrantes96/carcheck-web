import { act, screen, waitFor } from '@testing-library/react';
import { createMemoryRouter } from 'react-router';
import { createQueryClient } from '../../queryClient';
import {
  JOAO,
  listing,
  listingsPage,
  MARIA,
  meBySession,
  respondListings,
  respondMe,
} from '../../test/api';
import { renderApp } from '../../test/renderApp';
import { server } from '../../test/server';
import { clearSession, openSession } from '../../test/session';
import { CURRENT_USER_KEY } from './currentUser';
import { registerSessionHandlers } from './session';

const KEY = 'carcheck.session';
const CIVIC = listing();

/** Outra aba mudou o localStorage: o navegador avisa esta. */
function otherTabChanged(key: string | null = KEY) {
  act(() => {
    window.dispatchEvent(new StorageEvent('storage', { key }));
  });
}

async function openHome() {
  openSession(MARIA);
  server.use(meBySession());
  const app = renderApp('/');
  await screen.findByText(/Maria Souza/);
  app.queryClient.setQueryData(['dado-do-usuario'], 'dado da Maria');
  return app;
}

async function openPublicList() {
  const me = respondMe(MARIA.user);
  server.use(me.handler, respondListings(listingsPage([CIVIC], 1)).handler);
  const app = renderApp('/anuncios');
  await screen.findByRole('link', { name: CIVIC.title });
  return { ...app, me };
}

describe('sessão mudada em outra aba', () => {
  beforeEach(() => {
    clearSession();
  });

  describe('saiu em outra aba', () => {
    it.each([
      ['a chave da marca', KEY],
      ['o localStorage inteiro (key null)', null],
    ])(
      'numa rota protegida, leva ao login com o from quando a outra aba apaga %s',
      async (_name, key) => {
        const { currentPath, queryClient } = await openHome();

        clearSession();
        otherTabChanged(key);

        await waitFor(() => expect(currentPath()).toBe('/login?from=%2F'));
        expect(queryClient.getQueryData(['dado-do-usuario'])).toBeUndefined();
      },
    );

    it('numa página pública, fica onde está e o cabeçalho passa a mostrar "Entrar"', async () => {
      openSession(MARIA);
      const { currentPath, me } = await openPublicList();

      clearSession();
      otherTabChanged();

      expect(
        await screen.findByRole('link', { name: 'Entrar' }),
      ).toBeInTheDocument();
      expect(screen.queryByRole('link', { name: 'Minha conta' })).toBeNull();
      expect(currentPath()).toBe('/anuncios');
      expect(me.calls()).toBe(0);
    });

    it('ignora a mudança de outra chave', async () => {
      const { currentPath, queryClient } = await openHome();

      clearSession();
      otherTabChanged('outra.chave');

      expect(currentPath()).toBe('/');
      expect(screen.getByText(/Maria Souza/)).toBeInTheDocument();
      expect(queryClient.getQueryData(['dado-do-usuario'])).toBe(
        'dado da Maria',
      );
    });
  });

  describe('entrou em outra aba', () => {
    it('a tela de login vai para o destino', async () => {
      server.use(
        meBySession(),
        respondListings(listingsPage([CIVIC], 1)).handler,
      );
      const { currentPath } = renderApp('/login?from=%2Fanuncios');
      await screen.findByRole('form', { name: 'Entrar' });

      openSession(MARIA);
      otherTabChanged();

      await waitFor(() => expect(currentPath()).toBe('/anuncios'));
    });

    it('numa página pública, o cabeçalho passa a mostrar "Minha conta", sem chamar o /auth/me', async () => {
      const { currentPath, me } = await openPublicList();

      openSession(MARIA);
      otherTabChanged();

      expect(
        await screen.findByRole('link', { name: 'Minha conta' }),
      ).toBeInTheDocument();
      expect(currentPath()).toBe('/anuncios');
      expect(me.calls()).toBe(0);
    });

    it('numa rota protegida, busca o usuário de novo e não deixa nada do anterior', async () => {
      const { currentPath, queryClient } = await openHome();

      openSession(JOAO);
      otherTabChanged();

      expect(await screen.findByText(/João Lima/)).toBeInTheDocument();
      expect(screen.queryByText(/Maria Souza/)).toBeNull();
      expect(queryClient.getQueryData(['dado-do-usuario'])).toBeUndefined();
      expect(currentPath()).toBe('/');
    });

    it('com outro usuário, o que estava digitado num formulário não continua na tela', async () => {
      const typed = 'Civic da Maria';
      const title = () =>
        screen.findByRole('textbox', { name: 'Título do anúncio' });
      openSession(MARIA);
      server.use(meBySession());
      const { user, queryClient } = renderApp('/meus-anuncios/novo');
      await user.type(await title(), typed);
      expect(screen.getByDisplayValue(typed)).toBeInTheDocument();

      openSession(JOAO);
      otherTabChanged();

      await waitFor(() =>
        expect(queryClient.getQueryData(CURRENT_USER_KEY)).toEqual(JOAO.user),
      );
      expect(await title()).toHaveValue('');
      expect(screen.queryByDisplayValue(typed)).toBeNull();
      expect(screen.queryByText(typed)).toBeNull();
    });
  });

  describe('a navegação que renderiza a tela de novo', () => {
    it('substitui a entrada no mesmo caminho, mantendo o state e a rolagem', async () => {
      const state = { registeredEmail: MARIA.user.email };
      const { router, currentPath } = renderApp('/rota-que-nao-existe');
      await act(() => router.navigate('/login?from=%2Fanuncios', { state }));
      await screen.findByRole('form', { name: 'Entrar' });
      const scrollTo = vi.spyOn(window, 'scrollTo');
      onTestFinished(() => scrollTo.mockRestore());
      scrollTo.mockClear();

      otherTabChanged();

      await waitFor(() => expect(router.state.historyAction).toBe('REPLACE'));
      expect(currentPath()).toBe('/login?from=%2Fanuncios');
      expect(router.state.location.state).toEqual(state);
      expect(scrollTo).not.toHaveBeenCalled();
    });

    it('a função que desfaz o registro também deixa de ouvir as outras abas', () => {
      const router = createMemoryRouter([{ path: '/', element: null }]);
      const navigate = vi.spyOn(router, 'navigate');
      const unregister = registerSessionHandlers(router, createQueryClient());
      onTestFinished(unregister);
      otherTabChanged();
      expect(navigate).toHaveBeenCalledTimes(1);

      unregister();
      otherTabChanged();

      expect(navigate).toHaveBeenCalledTimes(1);
    });
  });
});
