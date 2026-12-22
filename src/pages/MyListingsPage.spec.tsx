import { onlineManager } from '@tanstack/react-query';
import { act, screen, waitFor, within } from '@testing-library/react';
import { delay, HttpResponse } from 'msw';
import { NETWORK_MESSAGE } from '../api/commonMessages';
import { tokenStore } from '../api/tokenStore';
import { loginPathFrom } from '../features/auth/safeRedirect';
import {
  errorBody,
  MARIA,
  myListing,
  myListingsPage,
  photo,
  respondMe,
  respondMyListings,
  type MyListing,
} from '../test/api';
import { renderApp } from '../test/renderApp';
import { server } from '../test/server';

// Fuso do processo diferente do de Brasília, antes de qualquer import: assim a
// data só sai certa se a tela pedir o fuso.
vi.hoisted(() => {
  vi.stubEnv('TZ', 'UTC');
});

const PATH = '/meus-anuncios';
const NEW_PATH = '/meus-anuncios/novo';
const ERROR = 'Não foi possível carregar seus anúncios. Tente de novo.';
const EMPTY = 'Você ainda não tem anúncios.';
const LIMIT = 'Mostrando os 50 anúncios mais recentes.';

const CIVIC = myListing();

function open(
  respond: Parameters<typeof respondMyListings>[0] = myListingsPage([CIVIC]),
) {
  tokenStore.set(MARIA.token);
  const mine = respondMyListings(respond);
  server.use(respondMe(MARIA.user).handler, mine.handler);
  return { ...renderApp(PATH), mine };
}

/** Espera o elemento aparecer, falhando por asserção quando ele não vem. */
async function present(query: () => HTMLElement | null): Promise<HTMLElement> {
  await waitFor(() => {
    expect(query()).not.toBeNull();
    expect(query()).toBeInTheDocument();
  });
  return query()!;
}

const byText = (text: string) => present(() => screen.queryByText(text));
const alertBox = () => present(() => screen.queryByRole('alert'));

function firstNewListingLink(): HTMLElement | null {
  return screen.queryAllByRole('link', { name: 'Novo anúncio' })[0] ?? null;
}

const newListingLink = () => present(firstNewListingLink);

async function card(title = CIVIC.title) {
  const heading = await present(() =>
    screen.queryByRole('heading', { level: 2, name: title }),
  );
  return within(heading.closest('article')!);
}

describe('tela Meus anúncios', () => {
  beforeEach(() => {
    tokenStore.clear();
  });

  afterEach(() => {
    tokenStore.clear();
  });

  describe('consulta', () => {
    it('sem token, vai para o login com o from', async () => {
      const { currentPath } = renderApp(PATH);

      await waitFor(() => expect(currentPath()).toBe(loginPathFrom(PATH)));
    });

    it('pede a página 1 com 50 anúncios e o Authorization', async () => {
      const { mine } = open();

      await card();

      expect(mine.requests[0]).toEqual({
        page: '1',
        limit: '50',
        authorization: `Bearer ${MARIA.token}`,
      });
    });

    it('mostra "Carregando…" enquanto a resposta não vem', async () => {
      const { queryClient } = open(async () => {
        await delay('infinite');
        return myListingsPage([]);
      });

      await present(() =>
        screen.queryByRole('heading', { level: 1, name: 'Meus anúncios' }),
      );
      const loading = await byText('Carregando…');
      expect(loading).toHaveAttribute('role', 'status');
      await queryClient.cancelQueries();
    });

    it('num erro, mostra a mensagem da lista', async () => {
      open(() =>
        HttpResponse.json(errorBody(400, 'VALIDATION_FAILED', 'texto'), {
          status: 400,
        }),
      );

      expect(await alertBox()).toHaveTextContent(ERROR);
    });

    it('"Tentar de novo" busca outra vez e mostra a lista', async () => {
      let failed = false;
      const { user } = open(() => {
        if (failed) return myListingsPage([CIVIC]);
        failed = true;
        return HttpResponse.error();
      });

      await user.click(
        await present(() =>
          screen.queryByRole('button', { name: 'Tentar de novo' }),
        ),
      );

      await card();
    });

    it('offline, falha na hora em vez de ficar carregando', async () => {
      tokenStore.set(MARIA.token);
      const mine = respondMyListings(() => HttpResponse.error());
      server.use(respondMe(MARIA.user).handler, mine.handler);
      const { router } = renderApp('/');
      await present(() =>
        screen.queryByRole('heading', { level: 1, name: 'CarCheck' }),
      );
      onTestFinished(() => onlineManager.setOnline(true));
      act(() => onlineManager.setOnline(false));

      await act(() => router.navigate(PATH));

      expect(await alertBox()).toHaveTextContent(NETWORK_MESSAGE);
    });
  });

  describe('lista', () => {
    it('sem anúncios, avisa e oferece "Novo anúncio" também ali', async () => {
      open(myListingsPage([]));

      await byText(EMPTY);

      const links = screen.getAllByRole('link', { name: 'Novo anúncio' });
      expect(links.map((link) => link.getAttribute('href'))).toEqual([
        NEW_PATH,
        NEW_PATH,
      ]);
    });

    it('"Novo anúncio" leva ao formulário', async () => {
      const { user, currentPath } = open();
      await card();

      await user.click(await newListingLink());

      expect(currentPath()).toBe(NEW_PATH);
    });

    it('com mais anúncios do que os recebidos, avisa o limite', async () => {
      open(myListingsPage([CIVIC], 51));

      expect(await byText(LIMIT)).toHaveAttribute('role', 'status');
    });

    it('com todos recebidos, não avisa o limite', async () => {
      open();

      await card();

      expect(screen.queryByText(LIMIT)).toBeNull();
    });

    it.each([
      ['ACTIVE', 'Ativo'],
      ['PAUSED', 'Pausado'],
      ['SOLD', 'Vendido'],
      ['ARCHIVED', 'Arquivado'],
      ['SUSPENDED', 'Status não informado'],
    ])('no status %s, mostra o selo "%s"', async (status, label) => {
      open(
        myListingsPage([myListing({ status: status as MyListing['status'] })]),
      );

      const civic = await card();

      expect(civic.getByText(label)).toBeInTheDocument();
    });

    it('mostra o título, o preço e o resumo do anúncio', async () => {
      open();

      const civic = await card();

      expect(civic.getByText('R$ 98.900')).toBeInTheDocument();
      expect(civic.getByText('2019 · 54.000 km · Boituva')).toBeInTheDocument();
    });

    it('num anúncio sem veículo, o resumo mostra só a cidade', async () => {
      open(myListingsPage([myListing({ vehicle: null })]));

      const civic = await card();

      expect(civic.getByText('Boituva')).toBeInTheDocument();
    });

    it('mostra a data de publicação no fuso de São Paulo', async () => {
      open(
        myListingsPage([myListing({ createdAt: '2026-12-02T01:00:00.000Z' })]),
      );

      const civic = await card();

      expect(civic.getByText('Publicado em 01/12/2026')).toBeInTheDocument();
    });

    it('no anúncio ativo, "Ver anúncio" leva ao detalhe público', async () => {
      open();

      const civic = await card();

      expect(civic.getByRole('link', { name: 'Ver anúncio' })).toHaveAttribute(
        'href',
        `/anuncios/${CIVIC.id}`,
      );
    });

    it.each(['PAUSED', 'SOLD', 'ARCHIVED', 'SUSPENDED'])(
      'no status %s, não tem "Ver anúncio"',
      async (status) => {
        open(
          myListingsPage([
            myListing({ status: status as MyListing['status'] }),
          ]),
        );

        const civic = await card();

        expect(civic.queryByRole('link', { name: 'Ver anúncio' })).toBeNull();
      },
    );

    it.each(['ACTIVE', 'PAUSED', 'SOLD'] as const)(
      'no status %s, "Editar" leva à edição',
      async (status) => {
        open(myListingsPage([myListing({ status })]));

        const civic = await card();

        const link = civic.queryByRole('link', { name: 'Editar' });
        expect(link).not.toBeNull();
        expect(link).toHaveAttribute(
          'href',
          `/meus-anuncios/${CIVIC.id}/editar`,
        );
      },
    );

    it.each(['ARCHIVED', 'SUSPENDED'])(
      'no status %s, não tem "Editar"',
      async (status) => {
        open(
          myListingsPage([
            myListing({ status: status as MyListing['status'] }),
          ]),
        );

        const civic = await card();

        expect(civic.queryByRole('link', { name: 'Editar' })).toBeNull();
      },
    );

    it('com fotos, mostra a primeira como capa, com alt vazio', async () => {
      open(myListingsPage([myListing({ photos: [photo(1), photo(2)] })]));

      await card();

      const images = document.querySelectorAll('article img');
      expect(images).toHaveLength(1);
      expect(images[0]).toHaveAttribute('src', photo(1).cardUrl);
      expect(images[0]).toHaveAttribute('alt', '');
    });

    it('sem foto, mostra o ícone de carro no lugar da capa', async () => {
      open();

      await card();

      expect(document.querySelector('article img')).toBeNull();
      expect(document.querySelector('article svg')).not.toBeNull();
    });

    it.each(['ACTIVE', 'PAUSED', 'SOLD'] as const)(
      'no status %s, "Fotos" leva às fotos do anúncio',
      async (status) => {
        open(myListingsPage([myListing({ status })]));

        const civic = await card();

        const link = civic.queryByRole('link', { name: 'Fotos' });
        expect(link).not.toBeNull();
        expect(link).toHaveAttribute(
          'href',
          `/meus-anuncios/${CIVIC.id}/fotos`,
        );
      },
    );

    it('numa visita direta, não mostra "Anúncio publicado."', async () => {
      open();

      await card();

      expect(screen.queryByText('Anúncio publicado.')).toBeNull();
    });

    it('numa visita direta, não mostra "Anúncio atualizado."', async () => {
      open();

      await card();

      expect(screen.queryByText('Anúncio atualizado.')).toBeNull();
    });
  });
});
