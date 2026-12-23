import { onlineManager } from '@tanstack/react-query';
import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { delay, HttpResponse } from 'msw';
import { tokenStore } from '../api/tokenStore';
import { loginPathFrom } from '../features/auth/safeRedirect';
import {
  errorBody,
  listing,
  listingsPage,
  MARIA,
  myListingsPage,
  photo,
  respondListing,
  respondListings,
  respondMe,
  respondMyListings,
  type ListingsRequest,
} from '../test/api';
import { renderApp } from '../test/renderApp';
import { server } from '../test/server';

const CIVIC = listing();
const ARGO = listing({
  id: '0b8f2d4a-1c3e-4f5a-9b6c-7d8e9f0a1b2c',
  title: 'Fiat Argo Drive 1.0',
  priceCents: 7450000,
  vehicle: {
    brand: 'Fiat',
    model: 'Argo',
    year: 2021,
    mileageKm: 31000,
    fuel: 'FLEX',
    transmission: 'MANUAL',
  },
});
const UNO = listing({
  id: '5d6e7f80-9a1b-4c2d-8e3f-4a5b6c7d8e9f',
  title: 'Fiat Uno Way 1.0',
  priceCents: 3500050,
  city: 'Tatuí',
  vehicle: null,
});

/** Registra o GET /listings no servidor do teste. */
function serve(...args: Parameters<typeof respondListings>) {
  const listings = respondListings(...args);
  server.use(listings.handler);
  return listings;
}

/** Página 1 com o Civic e a 2 com o Argo, com o total dado. */
function pagesOf(total: number) {
  return (request: ListingsRequest) => {
    const page = Number(request.page);
    return listingsPage([page === 2 ? ARGO : CIVIC], total, page);
  };
}

function pagesRequested(requests: ListingsRequest[]): (string | null)[] {
  return [...new Set(requests.map((request) => request.page))];
}

function pagination() {
  return screen.queryByRole('navigation', { name: 'Páginas' });
}

describe('ListingsPage', () => {
  beforeEach(() => {
    tokenStore.clear();
  });

  describe('lista', () => {
    it('sem login, mostra título, contagem, detalhes e preço, e pede Boituva, SP, página 1, limite 12', async () => {
      const { requests } = serve(listingsPage([CIVIC], 24));

      renderApp('/anuncios');

      expect(await screen.findByText(CIVIC.title)).toBeInTheDocument();
      expect(
        screen.getByRole('heading', { level: 1, name: 'Carros em Boituva' }),
      ).toBeInTheDocument();
      expect(screen.getByText('24 anúncios')).toBeInTheDocument();
      expect(
        screen.getByText('2019 · 54.000 km · Boituva'),
      ).toBeInTheDocument();
      expect(screen.getByText('R$ 98.900')).toBeInTheDocument();
      expect(requests).toEqual([
        {
          city: 'Boituva',
          state: 'SP',
          page: '1',
          limit: '12',
          authorization: null,
        },
      ]);
    });

    it('mostra só a cidade nos detalhes de um anúncio sem veículo e os centavos do preço', async () => {
      serve(listingsPage([UNO], 1));

      renderApp('/anuncios?cidade=tatui');

      expect(await screen.findByText(UNO.title)).toBeInTheDocument();
      expect(
        within(screen.getByRole('article')).getByText('Tatuí'),
      ).toBeInTheDocument();
      expect(screen.getByText('R$ 35.000,50')).toBeInTheDocument();
    });

    it('usa o singular na contagem de um anúncio só', async () => {
      serve(listingsPage([CIVIC], 1));

      renderApp('/anuncios');

      expect(await screen.findByText('1 anúncio')).toBeInTheDocument();
    });

    it('mostra "Carregando…" no lugar da lista enquanto ela não chega', async () => {
      serve(async () => {
        await delay('infinite');
        return listingsPage([CIVIC], 1);
      });

      const { queryClient } = renderApp('/anuncios');

      expect(await screen.findByText('Carregando…')).toBeInTheDocument();
      expect(
        screen.getByRole('heading', { level: 1, name: 'Carros em Boituva' }),
      ).toBeInTheDocument();
      expect(pagination()).not.toBeInTheDocument();
      // A resposta nunca chega: cancela a busca para o fim do teste não
      // esperar por ela (src/test/pendingQueries.ts).
      await queryClient.cancelQueries();
    });

    it('mostra a mensagem de cidade sem anúncio, em qualquer página', async () => {
      const { requests } = serve(listingsPage([], 0, 3));

      renderApp('/anuncios?cidade=ipero&pagina=3');

      expect(
        await screen.findByText('Nenhum anúncio em Iperó por enquanto.'),
      ).toBeInTheDocument();
      expect(requests[0]).toMatchObject({ city: 'Iperó', page: '3' });
      expect(screen.queryByText('Esta página não existe mais.')).toBeNull();
      expect(pagination()).not.toBeInTheDocument();
    });

    it('mostra "Esta página não existe mais." depois do fim, sem a navegação de páginas', async () => {
      serve((request) =>
        listingsPage(
          request.page === '1' ? [CIVIC] : [],
          24,
          Number(request.page),
        ),
      );

      const { user, currentPath } = renderApp('/anuncios?pagina=9');

      expect(
        await screen.findByText('Esta página não existe mais.'),
      ).toBeInTheDocument();
      expect(pagination()).not.toBeInTheDocument();
      expect(screen.queryByText(/Nenhum anúncio em/)).toBeNull();

      await user.click(
        screen.getByRole('link', { name: 'Voltar à primeira página' }),
      );

      expect(await screen.findByText(CIVIC.title)).toBeInTheDocument();
      expect(currentPath()).toBe('/anuncios?cidade=boituva');
    });
  });

  describe('cartão', () => {
    it('clicar no título abre o detalhe do anúncio, e o nome do link é só o título', async () => {
      serve(listingsPage([CIVIC], 1));
      server.use(respondListing(CIVIC).handler);
      const { user, currentPath } = renderApp('/anuncios');
      const link = await screen.findByRole('link', { name: CIVIC.title });
      expect(link).toHaveAttribute('href', `/anuncios/${CIVIC.id}`);

      await user.click(link);

      expect(currentPath()).toBe(`/anuncios/${CIVIC.id}`);
    });

    const WITH_PHOTOS = listing({ photos: [photo(1), photo(2)] });

    /** O cartão do anúncio, depois que a lista chega. */
    async function findCard() {
      await screen.findByRole('link', { name: CIVIC.title });
      return screen.getByRole('article');
    }

    /** A capa do cartão, falhando por asserção quando não há. */
    function cover(card: HTMLElement): HTMLImageElement {
      const img = card.querySelector('img');
      expect(img).not.toBeNull();
      return img!;
    }

    it('mostra como capa a primeira foto, com o cardUrl, sem texto alternativo', async () => {
      serve(listingsPage([WITH_PHOTOS], 1));
      renderApp('/anuncios');

      const img = cover(await findCard());

      expect(img).toHaveAttribute('src', photo(1).cardUrl);
      expect(img).toHaveAttribute('alt', '');
      expect(img.parentElement).toHaveClass('h-45');
    });

    it('sem foto, mostra o ícone de carro no lugar da capa', async () => {
      serve(listingsPage([CIVIC], 1));
      renderApp('/anuncios');

      const card = await findCard();

      expect(card.querySelector('img')).toBeNull();
      expect(card.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    });

    it('quando a capa não carrega, mostra o ícone de carro no mesmo espaço', async () => {
      serve(listingsPage([WITH_PHOTOS], 1));
      renderApp('/anuncios');
      const card = await findCard();

      fireEvent.error(cover(card));

      expect(card.querySelector('img')).toBeNull();
      expect(card.querySelector('svg')).not.toBeNull();
      expect(card.querySelector('svg')?.parentElement).toHaveClass('h-45');
    });

    it('com capa, o nome do link continua só o título', async () => {
      serve(listingsPage([WITH_PHOTOS], 1));
      renderApp('/anuncios');

      const card = await findCard();

      cover(card);
      expect(within(card).getByRole('link')).toHaveAccessibleName(CIVIC.title);
    });
  });

  describe('cidade', () => {
    it('escolher Tatuí muda a URL, pede "Tatuí" e marca a cidade', async () => {
      const { requests } = serve((request) =>
        listingsPage([request.city === 'Tatuí' ? UNO : CIVIC], 24),
      );
      const { user, currentPath } = renderApp('/anuncios');
      expect(await screen.findByText(CIVIC.title)).toBeInTheDocument();
      const cities = screen.getByRole('navigation', { name: 'Cidade' });
      expect(
        within(cities).getByRole('link', { name: 'Boituva' }),
      ).toHaveAttribute('aria-current', 'true');

      await user.click(within(cities).getByRole('link', { name: 'Tatuí' }));

      expect(await screen.findByText(UNO.title)).toBeInTheDocument();
      expect(currentPath()).toBe('/anuncios?cidade=tatui');
      expect(requests.at(-1)).toMatchObject({ city: 'Tatuí', state: 'SP' });
      expect(
        within(cities).getByRole('link', { name: 'Tatuí' }),
      ).toHaveAttribute('aria-current', 'true');
      expect(
        within(cities).getByRole('link', { name: 'Boituva' }),
      ).not.toHaveAttribute('aria-current');
      expect(
        screen.getByRole('heading', { level: 1, name: 'Carros em Tatuí' }),
      ).toBeInTheDocument();
    });

    it('trata uma cidade desconhecida como Boituva', async () => {
      const { requests } = serve(listingsPage([CIVIC], 24));

      renderApp('/anuncios?cidade=sorocaba');

      expect(await screen.findByText(CIVIC.title)).toBeInTheDocument();
      expect(
        screen.getByRole('heading', { level: 1, name: 'Carros em Boituva' }),
      ).toBeInTheDocument();
      expect(requests.map((request) => request.city)).toEqual(['Boituva']);
    });

    it('volta para a página 1 ao trocar de cidade', async () => {
      const { requests } = serve(pagesOf(30));
      const { user, currentPath } = renderApp(
        '/anuncios?cidade=tatui&pagina=2',
      );
      expect(await screen.findByText(ARGO.title)).toBeInTheDocument();
      expect(requests[0]).toMatchObject({ city: 'Tatuí', page: '2' });

      await user.click(screen.getByRole('link', { name: 'Cerquilho' }));

      expect(await screen.findByText(CIVIC.title)).toBeInTheDocument();
      expect(currentPath()).toBe('/anuncios?cidade=cerquilho');
      expect(requests.at(-1)).toMatchObject({ city: 'Cerquilho', page: '1' });
    });
  });

  describe('páginas', () => {
    it('"Próxima" pede a página 2, e "Anterior" não aparece na primeira', async () => {
      const { requests } = serve(pagesOf(30));
      const { user, currentPath } = renderApp('/anuncios');
      expect(await screen.findByText(CIVIC.title)).toBeInTheDocument();
      expect(screen.getByText('Página 1 de 3')).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Próxima' })).toBeInTheDocument();
      expect(screen.queryByRole('link', { name: 'Anterior' })).toBeNull();

      await user.click(screen.getByRole('link', { name: 'Próxima' }));

      expect(await screen.findByText(ARGO.title)).toBeInTheDocument();
      expect(currentPath()).toBe('/anuncios?cidade=boituva&pagina=2');
      expect(requests.at(-1)).toMatchObject({ city: 'Boituva', page: '2' });
      expect(screen.getByText('Página 2 de 3')).toBeInTheDocument();
      expect(
        screen.getByRole('link', { name: 'Anterior' }),
      ).toBeInTheDocument();
    });

    it('"Anterior" volta uma página, e "Próxima" não aparece na última', async () => {
      serve(pagesOf(30));
      const { user, currentPath } = renderApp('/anuncios?pagina=3');
      expect(await screen.findByText('Página 3 de 3')).toBeInTheDocument();
      expect(screen.queryByRole('link', { name: 'Próxima' })).toBeNull();

      await user.click(screen.getByRole('link', { name: 'Anterior' }));

      expect(await screen.findByText(ARGO.title)).toBeInTheDocument();
      expect(currentPath()).toBe('/anuncios?cidade=boituva&pagina=2');
    });

    it('calcula o número de páginas pelo total e pelo limit da resposta', async () => {
      serve(listingsPage([CIVIC], 25, 1, 10));

      renderApp('/anuncios');

      expect(await screen.findByText('Página 1 de 3')).toBeInTheDocument();
    });

    it('não mostra a navegação de páginas quando só há uma', async () => {
      serve(listingsPage([CIVIC], 5));

      renderApp('/anuncios');

      expect(await screen.findByText(CIVIC.title)).toBeInTheDocument();
      expect(pagination()).not.toBeInTheDocument();
      expect(screen.queryByRole('link', { name: 'Próxima' })).toBeNull();
      expect(screen.queryByRole('link', { name: 'Anterior' })).toBeNull();
    });

    it('pede a página 200, o limite do back, e não passa dela na navegação', async () => {
      const { requests } = serve(pagesOf(3000));

      renderApp('/anuncios?pagina=200');

      // 3000 anúncios em páginas de 12 dariam 250, mas o back só aceita
      // page até 200.
      expect(await screen.findByText('Página 200 de 200')).toBeInTheDocument();
      expect(requests[0]).toMatchObject({ page: '200' });
      expect(screen.queryByRole('link', { name: 'Próxima' })).toBeNull();
      expect(
        screen.getByRole('link', { name: 'Anterior' }),
      ).toBeInTheDocument();
    });

    it.each(['0', '201', '1.5', 'abc', '1e2', '01', '+2', '1.0', ' 2', ''])(
      'trata pagina=%j como a página 1',
      async (value) => {
        const { requests } = serve(listingsPage([CIVIC], 24));

        renderApp(`/anuncios?pagina=${encodeURIComponent(value)}`);

        expect(await screen.findByText(CIVIC.title)).toBeInTheDocument();
        expect(pagesRequested(requests)).toEqual(['1']);
      },
    );

    it('mostra "Carregando…" no lugar da lista e da navegação ao trocar de página sem cache', async () => {
      serve(async (request) => {
        if (request.page === '2') await delay('infinite');
        return listingsPage([CIVIC], 30);
      });
      const { user, queryClient } = renderApp('/anuncios');
      expect(await screen.findByText(CIVIC.title)).toBeInTheDocument();

      await user.click(screen.getByRole('link', { name: 'Próxima' }));

      expect(await screen.findByText('Carregando…')).toBeInTheDocument();
      expect(screen.queryByText(CIVIC.title)).toBeNull();
      expect(pagination()).not.toBeInTheDocument();
      expect(
        screen.getByRole('heading', { level: 1, name: 'Carros em Boituva' }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole('navigation', { name: 'Cidade' }),
      ).toBeInTheDocument();
      await queryClient.cancelQueries();
    });
  });

  describe('rolagem', () => {
    it('"Próxima" leva a rolagem ao topo', async () => {
      serve(pagesOf(30));
      const { user } = renderApp('/anuncios');
      expect(await screen.findByText(CIVIC.title)).toBeInTheDocument();
      const scrollTo = vi.spyOn(window, 'scrollTo');
      onTestFinished(() => scrollTo.mockRestore());
      scrollTo.mockClear();

      await user.click(screen.getByRole('link', { name: 'Próxima' }));

      expect(await screen.findByText(ARGO.title)).toBeInTheDocument();
      expect(scrollTo).toHaveBeenCalledWith(0, 0);
    });
  });

  describe('foco', () => {
    it('não leva o foco ao título na primeira montagem', async () => {
      serve(pagesOf(30));

      renderApp('/anuncios');

      expect(await screen.findByText(CIVIC.title)).toBeInTheDocument();
      expect(
        screen.getByRole('heading', { level: 1, name: 'Carros em Boituva' }),
      ).not.toHaveFocus();
    });

    it('leva o foco ao título ao mudar de página na mesma cidade', async () => {
      serve(pagesOf(30));
      const { user } = renderApp('/anuncios');
      expect(await screen.findByText(CIVIC.title)).toBeInTheDocument();

      await user.click(screen.getByRole('link', { name: 'Próxima' }));

      expect(await screen.findByText(ARGO.title)).toBeInTheDocument();
      expect(
        screen.getByRole('heading', { level: 1, name: 'Carros em Boituva' }),
      ).toHaveFocus();
    });

    it('mantém o foco no chip ao trocar de cidade', async () => {
      serve((request) =>
        listingsPage([request.city === 'Tatuí' ? UNO : CIVIC], 24),
      );
      // Na página 2: a troca de cidade muda a página (volta para a 1), e o
      // foco só fica no chip se a tela distinguir isso de uma troca de página.
      const { user } = renderApp('/anuncios?pagina=2');
      expect(await screen.findByText(CIVIC.title)).toBeInTheDocument();

      await user.click(screen.getByRole('link', { name: 'Tatuí' }));

      expect(await screen.findByText(UNO.title)).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Tatuí' })).toHaveFocus();
      expect(
        screen.getByRole('heading', { level: 1, name: 'Carros em Tatuí' }),
      ).not.toHaveFocus();
    });
  });

  describe('erro', () => {
    const BACK_MESSAGE = 'Texto do back que a tela não deve mostrar';

    it.each([
      {
        caso: '429 TOO_MANY_REQUESTS',
        status: 429,
        code: 'TOO_MANY_REQUESTS',
        mensagem: 'Muitas buscas seguidas. Aguarde um minuto e tente de novo.',
      },
      {
        caso: '500 INTERNAL_ERROR',
        status: 500,
        code: 'INTERNAL_ERROR',
        mensagem: 'O servidor está com problemas. Tente de novo em instantes.',
      },
      {
        caso: 'code desconhecido com 429',
        status: 429,
        code: 'CODIGO_QUE_O_FRONT_NAO_CONHECE',
        mensagem: 'Muitas buscas seguidas. Aguarde um minuto e tente de novo.',
      },
      {
        caso: 'code desconhecido com 503',
        status: 503,
        code: 'CODIGO_QUE_O_FRONT_NAO_CONHECE',
        mensagem: 'O servidor está com problemas. Tente de novo em instantes.',
      },
      {
        caso: 'code desconhecido com 400',
        status: 400,
        code: 'CODIGO_QUE_O_FRONT_NAO_CONHECE',
        mensagem: 'Não foi possível carregar os anúncios. Tente de novo.',
      },
    ])('mostra a mensagem certa num $caso', async (item) => {
      // O code pode ser desconhecido: o corpo não é tipado pelo contrato.
      serve(() =>
        HttpResponse.json(
          {
            ...errorBody(item.status, 'INTERNAL_ERROR', BACK_MESSAGE),
            code: item.code,
          },
          { status: item.status },
        ),
      );

      renderApp('/anuncios');

      expect(await screen.findByRole('alert')).toHaveTextContent(item.mensagem);
      expect(screen.queryByText(BACK_MESSAGE)).toBeNull();
      expect(
        screen.getByRole('button', { name: 'Tentar de novo' }),
      ).toBeInTheDocument();
    });

    it('mostra a mensagem de falta de conexão numa falha de rede', async () => {
      serve(() => HttpResponse.error());

      renderApp('/anuncios');

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Sem conexão com o servidor. Verifique sua internet e tente de novo.',
      );
    });

    it('"Tentar de novo" recupera a lista', async () => {
      let calls = 0;
      serve(() => {
        calls += 1;
        return calls === 1
          ? HttpResponse.json(errorBody(500, 'INTERNAL_ERROR', BACK_MESSAGE), {
              status: 500,
            })
          : listingsPage([CIVIC], 24);
      });
      const { user } = renderApp('/anuncios');

      await user.click(
        await screen.findByRole('button', { name: 'Tentar de novo' }),
      );

      expect(await screen.findByText(CIVIC.title)).toBeInTheDocument();
      expect(screen.queryByRole('alert')).toBeNull();
    });

    it('mostra o erro na hora quando está offline, sem ficar em "Carregando…"', async () => {
      onlineManager.setOnline(false);
      onTestFinished(() => onlineManager.setOnline(true));
      serve(() => HttpResponse.error());

      renderApp('/anuncios');

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Sem conexão com o servidor. Verifique sua internet e tente de novo.',
      );
      expect(screen.queryByText('Carregando…')).toBeNull();
    });

    it('carrega a lista sozinha quando a rede volta', async () => {
      onlineManager.setOnline(false);
      onTestFinished(() => onlineManager.setOnline(true));
      serve(() => HttpResponse.error());
      renderApp('/anuncios');
      expect(await screen.findByRole('alert')).toBeInTheDocument();
      serve(listingsPage([CIVIC], 24));

      act(() => onlineManager.setOnline(true));

      expect(await screen.findByText(CIVIC.title)).toBeInTheDocument();
      expect(screen.queryByRole('alert')).toBeNull();
    });

    it('mantém a lista em cache e mostra o alerta quando uma nova busca falha', async () => {
      serve(listingsPage([CIVIC], 24));
      renderApp('/anuncios');
      expect(await screen.findByText(CIVIC.title)).toBeInTheDocument();
      serve(() =>
        HttpResponse.json(errorBody(500, 'INTERNAL_ERROR', BACK_MESSAGE), {
          status: 500,
        }),
      );

      // A volta da rede busca de novo a lista que já está na tela.
      onTestFinished(() => onlineManager.setOnline(true));
      onlineManager.setOnline(false);
      act(() => onlineManager.setOnline(true));

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'O servidor está com problemas. Tente de novo em instantes.',
      );
      expect(screen.getByText(CIVIC.title)).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: 'Tentar de novo' }),
      ).toBeInTheDocument();
    });
  });

  describe('cabeçalho', () => {
    it('tem o logo ligado a /anuncios', async () => {
      serve(listingsPage([CIVIC], 24));

      renderApp('/anuncios');

      expect(await screen.findByText(CIVIC.title)).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'CarCheck' })).toHaveAttribute(
        'href',
        '/anuncios',
      );
    });

    it('sem token, "Entrar" leva ao login com o from da URL atual', async () => {
      serve(listingsPage([CIVIC], 24));
      const { user, currentPath } = renderApp(
        '/anuncios?cidade=tatui&pagina=2',
      );
      expect(await screen.findByText(CIVIC.title)).toBeInTheDocument();
      expect(screen.queryByRole('link', { name: 'Minha conta' })).toBeNull();

      await user.click(screen.getByRole('link', { name: 'Entrar' }));

      expect(currentPath()).toBe(
        loginPathFrom('/anuncios?cidade=tatui&pagina=2'),
      );
    });

    it('com token, mostra "Minha conta" e não chama o /auth/me', async () => {
      tokenStore.set(MARIA.token);
      const me = respondMe(MARIA.user);
      server.use(me.handler);
      serve(listingsPage([CIVIC], 24));

      renderApp('/anuncios');

      expect(await screen.findByText(CIVIC.title)).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Minha conta' })).toHaveAttribute(
        'href',
        '/',
      );
      expect(screen.queryByRole('link', { name: 'Entrar' })).toBeNull();
      expect(me.calls()).toBe(0);
    });

    it('com token, tem o link "Meus agendamentos" antes de "Minha conta"', async () => {
      tokenStore.set(MARIA.token);
      serve(listingsPage([CIVIC], 24));

      renderApp('/anuncios');

      expect(await screen.findByText(CIVIC.title)).toBeInTheDocument();
      const link = screen.getByRole('link', { name: 'Meus agendamentos' });
      expect(link).toHaveAttribute('href', '/agendamentos');
      expect(
        link.compareDocumentPosition(
          screen.getByRole('link', { name: 'Minha conta' }),
        ),
      ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    });

    it('em /anuncios, não marca "Meus agendamentos" como a página atual', async () => {
      tokenStore.set(MARIA.token);
      serve(listingsPage([CIVIC], 24));

      renderApp('/anuncios');

      expect(await screen.findByText(CIVIC.title)).toBeInTheDocument();
      expect(
        screen.getByRole('link', { name: 'Meus agendamentos' }),
      ).not.toHaveAttribute('aria-current');
    });

    it('sem token, não tem o link "Meus agendamentos"', async () => {
      serve(listingsPage([CIVIC], 24));

      renderApp('/anuncios');

      expect(await screen.findByText(CIVIC.title)).toBeInTheDocument();
      expect(
        screen.queryByRole('link', { name: 'Meus agendamentos' }),
      ).toBeNull();
    });

    it('com token, tem o link "Anunciar" antes de "Meus agendamentos"', async () => {
      tokenStore.set(MARIA.token);
      serve(listingsPage([CIVIC], 24));

      renderApp('/anuncios');

      expect(await screen.findByText(CIVIC.title)).toBeInTheDocument();
      const link = screen.queryByRole('link', { name: 'Anunciar' });
      expect(link).not.toBeNull();
      expect(link).toHaveAttribute('href', '/meus-anuncios');
      expect(
        link!.compareDocumentPosition(
          screen.getByRole('link', { name: 'Meus agendamentos' }),
        ),
      ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    });

    it('sem token, também tem o link "Anunciar"', async () => {
      serve(listingsPage([CIVIC], 24));

      renderApp('/anuncios');

      expect(await screen.findByText(CIVIC.title)).toBeInTheDocument();
      const link = screen.queryByRole('link', { name: 'Anunciar' });
      expect(link).not.toBeNull();
      expect(link).toHaveAttribute('href', '/meus-anuncios');
    });

    it('sem token, "Anunciar" leva ao login com o from de Meus anúncios', async () => {
      serve(listingsPage([CIVIC], 24));
      const { user, currentPath } = renderApp('/anuncios');
      expect(await screen.findByText(CIVIC.title)).toBeInTheDocument();
      const link = screen.queryByRole('link', { name: 'Anunciar' });
      expect(link).not.toBeNull();

      await user.click(link!);

      await waitFor(() =>
        expect(currentPath()).toBe(loginPathFrom('/meus-anuncios')),
      );
    });

    it('em /meus-anuncios, marca "Anunciar" como a página atual', async () => {
      tokenStore.set(MARIA.token);
      server.use(
        respondMe(MARIA.user).handler,
        respondMyListings(myListingsPage([])).handler,
      );

      renderApp('/meus-anuncios');

      await waitFor(() =>
        expect(screen.queryByRole('link', { name: 'Anunciar' })).not.toBeNull(),
      );
      expect(screen.getByRole('link', { name: 'Anunciar' })).toHaveAttribute(
        'aria-current',
        'page',
      );
    });

    it('em /meus-anuncios/novo, não marca "Anunciar" como a página atual', async () => {
      tokenStore.set(MARIA.token);
      server.use(respondMe(MARIA.user).handler);

      renderApp('/meus-anuncios/novo');

      await waitFor(() =>
        expect(screen.queryByRole('link', { name: 'Anunciar' })).not.toBeNull(),
      );
      const link = screen.getByRole('link', { name: 'Anunciar' });
      expect(link.getAttribute('aria-current')).toBeNull();
    });
  });
});
