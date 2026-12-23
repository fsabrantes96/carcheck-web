import { onlineManager } from '@tanstack/react-query';
import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { HttpResponse } from 'msw';
import { NETWORK_MESSAGE, SERVER_MESSAGE } from '../api/commonMessages';
import { clearSession, openSession } from '../test/session';
import { loginPathFrom } from '../features/auth/safeRedirect';
import { PUBLISHED_STATE } from '../features/listings/myListingsPaths';
import {
  errorBody,
  listingsPage,
  MARIA,
  myListing,
  myListingsPage,
  photo,
  respondDeletePhoto,
  respondListings,
  respondLogout,
  respondMe,
  respondMyListing,
  respondMyListings,
  respondReorderPhotos,
  type MyListing,
} from '../test/api';
import { renderApp } from '../test/renderApp';
import { server } from '../test/server';

const ID = '7c9e6679-7425-40de-944b-e07fc1f90ae7';
const PATH = `/meus-anuncios/${ID}/fotos`;
const TITLE = 'Honda Civic EXL 2.0';
const DETAIL_KEY = ['listings', 'mine', ID];
const NOT_FOUND = 'Anúncio não encontrado.';
const PUBLISHED = 'Anúncio publicado. Agora adicione as fotos.';
const QUESTION = 'Quer mesmo apagar esta foto?';
const REFRESH_FAILED = 'Não foi possível atualizar as fotos. Tente de novo.';

const LISTING = myListing({ photos: [photo(1), photo(2), photo(3)] });

function failure(status: number, code: string): Response {
  return HttpResponse.json(
    { ...errorBody(status, 'CONFLICT', 'texto do back'), code },
    { status },
  );
}

function deferred() {
  let release: () => void = () => undefined;
  const promise = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { promise, release };
}

interface Options {
  listing?: MyListing;
  path?: string;
  /** Resposta do GET no lugar do anúncio do "servidor"; null usa o dele. */
  read?: () => Response | null | Promise<Response | null>;
  reorder?: (server: Server, ids: string[]) => Promise<Response | MyListing>;
  remove?: (server: Server, id: string) => Promise<Response | undefined>;
}

/** O anúncio como o servidor o tem. */
interface Server {
  listing: MyListing;
}

function applyOrder(listing: MyListing, ids: string[]): MyListing {
  return {
    ...listing,
    photos: ids.map((id) => listing.photos.find((item) => item.id === id)!),
  };
}

function without(listing: MyListing, id: string): MyListing {
  return {
    ...listing,
    photos: listing.photos.filter((item) => item.id !== id),
  };
}

function open({
  listing = LISTING,
  path = PATH,
  read,
  reorder,
  remove,
}: Options = {}) {
  openSession(MARIA);
  const state: Server = { listing };
  const detail = respondMyListing(
    async () => (await read?.()) ?? state.listing,
  );
  const order = respondReorderPhotos(async (ids) => {
    if (reorder) return reorder(state, ids);
    state.listing = applyOrder(state.listing, ids);
    return state.listing;
  });
  const deletion = respondDeletePhoto(async (id) => {
    if (remove) return remove(state, id);
    state.listing = without(state.listing, id);
    return undefined;
  });
  const mine = respondMyListings(() => myListingsPage([state.listing]));
  server.use(
    respondMe(MARIA.user).handler,
    detail.handler,
    order.handler,
    deletion.handler,
    mine.handler,
  );
  return {
    ...renderApp(path),
    detail,
    orders: order.requests,
    deletions: deletion.requests,
    state,
  };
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
const button = (name: string) =>
  present(() => screen.queryByRole('button', { name }));
const alertBox = () => present(() => screen.queryByRole('alert'));
const cover = (n: number) => button(`Usar como capa (foto ${n})`);
const remove = (n: number) => button(`Apagar foto ${n}`);
const picker = () => present(() => screen.queryByLabelText('Adicionar fotos'));

/** As URLs das fotos, na ordem da grade. */
function sources(): (string | null)[] {
  return screen
    .queryAllByRole('img', { name: /^Foto \d+ de \d+/ })
    .map((img) => img.getAttribute('src'));
}

const urls = (...numbers: number[]) => numbers.map((n) => photo(n).cardUrl);

async function shows(...numbers: number[]) {
  await waitFor(() => expect(sources()).toEqual(urls(...numbers)));
}

type User = ReturnType<typeof open>['user'];

async function confirmDelete(user: User, n: number) {
  await user.click(await remove(n));
  await user.click(await button('Sim, apagar'));
}

describe('tela Fotos do anúncio', () => {
  beforeEach(() => {
    clearSession();
  });

  afterEach(() => {
    clearSession();
  });

  describe('carga', () => {
    it('sem sessão, vai para o login com o from', async () => {
      const { currentPath } = renderApp(PATH);

      await waitFor(() => expect(currentPath()).toBe(loginPathFrom(PATH)));
    });

    it('com um id que não é uuid, diz que não encontrou e não busca', async () => {
      const { detail } = open({ path: '/meus-anuncios/nao-e-uuid/fotos' });

      await byText(NOT_FOUND);

      expect(detail.requests).toEqual([]);
    });

    it.each([
      [404, 'LISTING_NOT_FOUND'],
      [400, 'INVALID_ID'],
    ])('num %i %s, diz que não encontrou', async (status, code) => {
      open({ read: () => failure(status, code) });

      await byText(NOT_FOUND);

      expect(
        screen.getByRole('link', { name: 'Voltar para Meus anúncios' }),
      ).toHaveAttribute('href', '/meus-anuncios');
    });

    it('noutro erro, mostra o alerta e "Tentar de novo" carrega as fotos', async () => {
      let failed = false;
      const { user } = open({
        read: () => {
          if (failed) return null;
          failed = true;
          return failure(500, 'INTERNAL_ERROR');
        },
      });
      expect(await alertBox()).toHaveTextContent(SERVER_MESSAGE);

      await user.click(await button('Tentar de novo'));

      await shows(1, 2, 3);
    });

    it('com o anúncio em mãos, uma busca nova que falha não tira a tela', async () => {
      let broken = false;
      const { queryClient, detail } = open({
        read: () => (broken ? failure(404, 'LISTING_NOT_FOUND') : null),
      });
      await shows(1, 2, 3);
      broken = true;
      const before = detail.requests.length;

      await act(() => queryClient.invalidateQueries({ queryKey: DETAIL_KEY }));

      expect(detail.requests.length).toBeGreaterThan(before);
      expect(sources()).toEqual(urls(1, 2, 3));
      expect(screen.queryByText(NOT_FOUND)).toBeNull();
    });
  });

  describe('estrutura', () => {
    it('mostra a trilha, o título, a contagem, a ajuda e o link', async () => {
      open();

      await byText('3 de 10 fotos');

      const trail = screen.getByRole('navigation', { name: 'Trilha' });
      expect(within(trail).getByText('Fotos do anúncio')).toHaveAttribute(
        'aria-current',
        'page',
      );
      expect(
        screen.getByRole('heading', { level: 1, name: 'Fotos do anúncio' }),
      ).toBeInTheDocument();
      expect(screen.getByText(TITLE)).toBeInTheDocument();
      expect(
        screen.getByText(
          'Até 10 fotos em JPEG, PNG ou WebP, de até 10 MB cada. A primeira é a capa.',
        ),
      ).toBeInTheDocument();
      expect(
        screen.getByText(
          'Mostre frente, traseira, laterais, painel, bancos, motor e os defeitos. Se quiser, cubra a placa antes de fotografar.',
        ),
      ).toBeInTheDocument();
      expect(
        screen.getByRole('link', { name: 'Ir para Meus anúncios' }),
      ).toHaveAttribute('href', '/meus-anuncios');
    });

    it('sem fotos, avisa', async () => {
      open({ listing: myListing() });

      await byText('Este anúncio ainda não tem fotos.');

      expect(screen.getByText('0 de 10 fotos')).toBeInTheDocument();
    });

    it('mostra as fotos na ordem, com alt, e o selo "Capa" só na primeira', async () => {
      open();

      await shows(1, 2, 3);

      const images = screen.getAllByRole('img', { name: /^Foto / });
      expect(images.map((img) => img.getAttribute('alt'))).toEqual([
        `Foto 1 de 3 de ${TITLE}`,
        `Foto 2 de 3 de ${TITLE}`,
        `Foto 3 de 3 de ${TITLE}`,
      ]);
      const seal = screen.getByText('Capa');
      expect(seal.closest('li')).toContainElement(images[0]!);
    });

    it('cada botão tem o número da foto, e a primeira não tem "Usar como capa"', async () => {
      open();

      await shows(1, 2, 3);

      const names = screen
        .getAllByRole('listitem')
        .flatMap((item) => within(item).queryAllByRole('button'))
        .map((el) => el.getAttribute('aria-label'));
      expect(names).toEqual([
        'Apagar foto 1',
        'Usar como capa (foto 2)',
        'Apagar foto 2',
        'Usar como capa (foto 3)',
        'Apagar foto 3',
      ]);
    });
  });

  describe('aviso de quem publicou', () => {
    async function arrive(options: Options = {}) {
      const page = open(options);
      await present(() =>
        screen.queryByRole('heading', { level: 1, name: 'Fotos do anúncio' }),
      );
      await act(() =>
        page.router.navigate(PATH, { state: PUBLISHED_STATE, replace: true }),
      );
      return page;
    }

    it('aparece com o foco', async () => {
      await arrive();

      const notice = await byText(PUBLISHED);

      expect(notice).toHaveAttribute('role', 'status');
      expect(notice).toHaveFocus();
    });

    it('some na primeira ação', async () => {
      const { user } = await arrive();
      await byText(PUBLISHED);

      await user.click(await remove(2));

      await byText(QUESTION);
      expect(screen.queryByText(PUBLISHED)).toBeNull();
    });

    it('aparece mesmo se a busca do anúncio falhar', async () => {
      await arrive({ read: () => failure(500, 'INTERNAL_ERROR') });

      await alertBox();

      expect(screen.queryByText(PUBLISHED)).not.toBeNull();
    });

    it('numa visita direta, não mostra o aviso de publicação', async () => {
      open();

      await shows(1, 2, 3);

      expect(screen.queryByText(PUBLISHED)).toBeNull();
    });
  });

  describe('o que o leitor de tela ouve na capa e no apagar', () => {
    const live = () => present(() => screen.queryByRole('status'));

    it('diz "Trocando a capa…" na região já montada, só para o leitor', async () => {
      const gate = deferred();
      const { user } = open({
        reorder: async (state, ids) => {
          await gate.promise;
          state.listing = applyOrder(state.listing, ids);
          return state.listing;
        },
      });
      await shows(1, 2, 3);
      const region = await live();
      expect(region).toBeEmptyDOMElement();

      await user.click(await cover(2));

      await waitFor(() => expect(region).toHaveTextContent('Trocando a capa…'));
      expect(region).toHaveClass('sr-only');
      gate.release();
      await byText('Capa trocada.');
      // O aviso com foco fica fora da região, para não ser lido duas vezes.
      expect(region).toBeEmptyDOMElement();
    });

    it('diz "Apagando a foto…" na região já montada, só para o leitor', async () => {
      const gate = deferred();
      const { user } = open({
        remove: async (state, id) => {
          await gate.promise;
          state.listing = without(state.listing, id);
          return undefined;
        },
      });
      await shows(1, 2, 3);
      const region = await live();

      await confirmDelete(user, 2);

      await waitFor(() => expect(region).toHaveTextContent('Apagando a foto…'));
      expect(region).toHaveClass('sr-only');
      gate.release();
      await byText('Foto apagada.');
    });
  });

  describe('sessão durante a capa e o apagar', () => {
    const ACTIONS = [
      ['a capa', async (user: User) => user.click(await cover(2))],
      ['o apagar', (user: User) => confirmDelete(user, 2)],
    ] as const;

    it.each(ACTIONS)(
      'num 401 n%s, vai para o login e não sobra dado privado',
      async (_, start) => {
        const unauthorized = () =>
          Promise.resolve(failure(401, 'UNAUTHENTICATED'));
        const { user, queryClient, currentPath } = open({
          reorder: unauthorized,
          remove: unauthorized,
        });
        await shows(1, 2, 3);
        queryClient.setQueryData(
          ['listings', 'mine'],
          myListingsPage([LISTING]),
        );
        queryClient.setQueryData(DETAIL_KEY, LISTING);

        await start(user);

        await waitFor(() => expect(currentPath()).toBe(loginPathFrom(PATH)));
        expect(queryClient.getQueryData(DETAIL_KEY)).toBeUndefined();
        expect(queryClient.getQueryData(['listings', 'mine'])).toBeUndefined();
      },
    );

    it.each(ACTIONS)(
      'quem sai da conta durante %s não dispara busca nova no sucesso',
      async (_, start) => {
        const gate = deferred();
        let done = false;
        const { user, router, currentPath } = open({
          reorder: async (state, ids) => {
            await gate.promise;
            done = true;
            return applyOrder(state.listing, ids);
          },
          remove: async () => {
            await gate.promise;
            done = true;
            return undefined;
          },
        });
        const list = respondListings(listingsPage([], 0));
        server.use(list.handler, respondLogout().handler);
        await start(user);
        await user.click(screen.getByRole('link', { name: 'Minha conta' }));
        await user.click(await button('Sair'));
        await waitFor(() => expect(currentPath()).toBe('/login'));
        await act(() => router.navigate('/anuncios?cidade=tatui'));
        await waitFor(() => expect(list.requests).toHaveLength(1));

        gate.release();
        await waitFor(() => expect(done).toBe(true));
        await new Promise((resolve) => setTimeout(resolve, 50));

        expect(list.requests).toHaveLength(1);
      },
    );
  });

  describe('um DELETE por vez', () => {
    it('dois cliques em "Sim, apagar" mandam um DELETE só', async () => {
      const { user, deletions } = open();
      await user.click(await remove(2));
      const yes = await button('Sim, apagar');

      act(() => {
        fireEvent.click(yes);
        fireEvent.click(yes);
      });

      await byText('Foto apagada.');
      expect(deletions).toHaveLength(1);
    });
  });

  describe('capa', () => {
    it('manda a foto para o começo e mantém a ordem das outras', async () => {
      const { user, orders } = open();

      await user.click(await cover(3));

      await shows(3, 1, 2);
      expect(orders).toEqual([[photo(3).id, photo(1).id, photo(2).id]]);
    });

    it('avisa "Capa trocada." com o foco', async () => {
      const { user } = open();

      await user.click(await cover(2));

      const notice = await byText('Capa trocada.');
      expect(notice).toHaveAttribute('role', 'status');
      expect(notice).toHaveFocus();
    });

    it('fecha a confirmação aberta ao começar', async () => {
      const gate = deferred();
      const { user } = open({
        reorder: async (state, ids) => {
          await gate.promise;
          state.listing = applyOrder(state.listing, ids);
          return state.listing;
        },
      });
      await user.click(await remove(2));
      await byText(QUESTION);

      await user.click(await cover(3));

      await button('Trocando… (foto 3)');
      expect(screen.queryByText(QUESTION)).toBeNull();
      gate.release();
      await byText('Capa trocada.');
    });

    it('dois cliques no mesmo instante enviam uma vez só', async () => {
      const { orders } = open();
      const target = await cover(2);

      act(() => {
        fireEvent.click(target);
        fireEvent.click(target);
      });

      await byText('Capa trocada.');
      expect(orders).toHaveLength(1);
    });

    it('durante o envio, desabilita os outros botões e a escolha de fotos', async () => {
      const gate = deferred();
      const { user } = open({
        reorder: async (state, ids) => {
          await gate.promise;
          state.listing = applyOrder(state.listing, ids);
          return state.listing;
        },
      });

      await user.click(await cover(2));

      await button('Trocando… (foto 2)');
      const buttons = screen.getAllByRole('button', { name: /foto \d/ });
      expect(buttons).toHaveLength(5);
      for (const el of buttons) expect(el).toBeDisabled();
      expect(await picker()).toBeDisabled();
      gate.release();
      await byText('Capa trocada.');
    });

    it('offline, falha na hora e não envia de novo quando a rede volta', async () => {
      const { user, orders } = open({
        reorder: () => Promise.resolve(HttpResponse.error()),
      });
      await shows(1, 2, 3);
      onTestFinished(() => onlineManager.setOnline(true));
      act(() => onlineManager.setOnline(false));

      await user.click(await cover(2));

      expect(await alertBox()).toHaveTextContent(NETWORK_MESSAGE);
      act(() => onlineManager.setOnline(true));
      expect(orders).toHaveLength(1);
    });

    it('depois de uma falha, a próxima troca funciona', async () => {
      let failed = false;
      const { user } = open({
        reorder: (state, ids) => {
          if (!failed) {
            failed = true;
            return Promise.resolve(failure(409, 'TRANSACTION_CONFLICT'));
          }
          state.listing = applyOrder(state.listing, ids);
          return Promise.resolve(state.listing);
        },
      });
      await user.click(await cover(2));
      await alertBox();

      await user.click(await cover(3));

      await byText('Capa trocada.');
    });

    it('num 5xx com a capa já trocada na busca nova, diz "Capa trocada."', async () => {
      const { user } = open({
        reorder: (state, ids) => {
          state.listing = applyOrder(state.listing, ids);
          return Promise.resolve(failure(500, 'INTERNAL_ERROR'));
        },
      });

      await user.click(await cover(2));

      await byText('Capa trocada.');
      expect(screen.queryByRole('alert')).toBeNull();
    });

    it('remove o cache do anúncio público', async () => {
      const { user, queryClient } = open();
      await shows(1, 2, 3);
      queryClient.setQueryData(['listing', ID], LISTING);

      await user.click(await cover(2));

      await byText('Capa trocada.');
      expect(queryClient.getQueryData(['listing', ID])).toBeUndefined();
    });
  });

  describe('apagar', () => {
    it('pergunta no lugar dos botões, com o foco em "Não, manter"', async () => {
      const { user, deletions } = open();

      await user.click(await remove(2));

      const no = await button('Não, manter');
      const yes = await button('Sim, apagar');
      expect(no).toHaveFocus();
      expect(no).toHaveAccessibleDescription(QUESTION);
      expect(yes).toHaveAccessibleDescription(QUESTION);
      expect(
        screen.queryByRole('button', { name: 'Apagar foto 2' }),
      ).toBeNull();
      expect(deletions).toEqual([]);
    });

    it('"Não, manter" fecha, devolve o foco ao "Apagar" e não envia', async () => {
      const { user, deletions } = open();
      await user.click(await remove(2));

      await user.click(await button('Não, manter'));

      expect(await remove(2)).toHaveFocus();
      expect(screen.queryByText(QUESTION)).toBeNull();
      expect(deletions).toEqual([]);
    });

    // fireEvent.click não dá foco ao botão clicado, como o Safari.
    it('sem o clique dar foco, "Apagar" leva o foco a "Não, manter"', async () => {
      open();

      fireEvent.click(await remove(2));

      const no = await button('Não, manter');
      expect(document.activeElement).toBe(no);
    });

    it('sem o clique dar foco, "Não, manter" devolve o foco ao "Apagar"', async () => {
      open();
      fireEvent.click(await remove(2));

      fireEvent.click(await button('Não, manter'));

      const again = await remove(2);
      expect(document.activeElement).toBe(again);
    });

    it('com o 204 e a busca nova falhando, tira a foto e diz "Foto apagada."', async () => {
      let broken = false;
      const { user } = open({
        read: () => (broken ? HttpResponse.error() : null),
        remove: (state, id) => {
          broken = true;
          state.listing = without(state.listing, id);
          return Promise.resolve(undefined);
        },
      });

      await confirmDelete(user, 2);

      await byText('Foto apagada.');
      expect(sources()).toEqual(urls(1, 3));
    });

    it('depois de apagar, a lista pública em cache fica invalidada', async () => {
      const { user, queryClient } = open();
      await shows(1, 2, 3);
      const publicKey = ['listings', { city: 'Tatuí', page: 1 }];
      queryClient.setQueryData(publicKey, myListingsPage([LISTING]));

      await confirmDelete(user, 2);

      await byText('Foto apagada.');
      expect(queryClient.getQueryState(publicKey)?.isInvalidated).toBe(true);
    });

    it('só tem uma confirmação aberta por vez', async () => {
      const { user } = open();
      await user.click(await remove(2));

      await user.click(await remove(3));

      expect(screen.getAllByText(QUESTION)).toHaveLength(1);
      expect(await remove(2)).toBeInTheDocument();
    });

    it('apaga a foto confirmada e avisa "Foto apagada." com o foco', async () => {
      const { user, deletions } = open();

      await confirmDelete(user, 2);

      const notice = await byText('Foto apagada.');
      expect(notice).toHaveAttribute('role', 'status');
      expect(notice).toHaveFocus();
      expect(sources()).toEqual(urls(1, 3));
      expect(deletions).toEqual([photo(2).id]);
    });

    it('fecha a confirmação ao começar o envio', async () => {
      const gate = deferred();
      const { user } = open({
        remove: async (state, id) => {
          await gate.promise;
          state.listing = without(state.listing, id);
          return undefined;
        },
      });

      await confirmDelete(user, 2);

      await button('Apagando… (foto 2)');
      expect(screen.queryByText(QUESTION)).toBeNull();
      gate.release();
      await byText('Foto apagada.');
    });

    it('depois de uma falha, o próximo apagar funciona', async () => {
      let failed = false;
      const { user } = open({
        remove: (state, id) => {
          if (!failed) {
            failed = true;
            return Promise.resolve(failure(409, 'TRANSACTION_CONFLICT'));
          }
          state.listing = without(state.listing, id);
          return Promise.resolve(undefined);
        },
      });
      await confirmDelete(user, 2);
      await alertBox();

      await confirmDelete(user, 3);

      await byText('Foto apagada.');
    });

    it('num 5xx com a foto já apagada na busca nova, diz "Foto apagada."', async () => {
      const { user } = open({
        remove: (state, id) => {
          state.listing = without(state.listing, id);
          return Promise.resolve(failure(500, 'INTERNAL_ERROR'));
        },
      });

      await confirmDelete(user, 2);

      await byText('Foto apagada.');
      expect(screen.queryByRole('alert')).toBeNull();
      expect(sources()).toEqual(urls(1, 3));
    });

    it('sem resposta e com a foto ainda lá, mostra a falta de conexão', async () => {
      const { user } = open({
        remove: () => Promise.resolve(HttpResponse.error()),
      });

      await confirmDelete(user, 2);

      const alert = await alertBox();
      expect(alert).toHaveTextContent(NETWORK_MESSAGE);
      expect(alert).toHaveFocus();
      expect(sources()).toEqual(urls(1, 2, 3));
    });
  });

  describe('erros da capa e do apagar', () => {
    it.each([
      [409, 'STATE_CHANGED', 'As fotos mudaram. Confira e tente de novo.'],
      [404, 'PHOTO_NOT_FOUND', 'Esta foto já tinha sido apagada.'],
    ])(
      'num %i %s, busca de novo e avisa sem tirar a tela',
      async (status, code, message) => {
        const { user } = open({
          remove: (state) => {
            state.listing = without(state.listing, photo(2).id);
            return Promise.resolve(failure(status, code));
          },
        });

        await confirmDelete(user, 2);

        expect(await alertBox()).toHaveTextContent(message);
        expect(sources()).toEqual(urls(1, 3));
        expect(screen.queryByText(NOT_FOUND)).toBeNull();
      },
    );

    it('se a busca nova falhar, não diz que a tela foi atualizada', async () => {
      let broken = false;
      const { user } = open({
        read: () => (broken ? HttpResponse.error() : null),
        remove: () => {
          broken = true;
          return Promise.resolve(failure(409, 'STATE_CHANGED'));
        },
      });

      await confirmDelete(user, 2);

      expect(await alertBox()).toHaveTextContent(REFRESH_FAILED);
    });

    it.each([
      [404, 'LISTING_NOT_FOUND'],
      [403, 'FORBIDDEN'],
    ])(
      'num %i %s, troca a tela por "Anúncio não encontrado."',
      async (status, code) => {
        const { user } = open({
          reorder: () => Promise.resolve(failure(status, code)),
        });

        await user.click(await cover(2));

        const message = await byText(NOT_FOUND);
        expect(message).toHaveFocus();
        expect(sources()).toEqual([]);
      },
    );
  });
});
