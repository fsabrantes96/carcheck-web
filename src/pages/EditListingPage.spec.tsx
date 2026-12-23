import { onlineManager } from '@tanstack/react-query';
import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { delay, HttpResponse } from 'msw';
import {
  NETWORK_MESSAGE,
  SERVER_MESSAGE,
  TOO_MANY_ATTEMPTS_MESSAGE,
} from '../api/commonMessages';
import { clearSession, hasSession, openSession } from '../test/session';
import { loginPathFrom } from '../features/auth/safeRedirect';
import {
  errorBody,
  MARIA,
  myListing,
  myListingsPage,
  photo,
  respondMe,
  respondMyListing,
  respondMyListings,
  respondUpdateListing,
  type MyListing,
} from '../test/api';
import { renderApp } from '../test/renderApp';
import { server } from '../test/server';

const LISTING = myListing();
const PATH = `/meus-anuncios/${LISTING.id}/editar`;
const LIST_PATH = '/meus-anuncios';
const QUERY_KEY = ['listings', 'mine', LISTING.id];
const SAVE = 'Salvar alterações';
const SAVING = 'Salvando…';
const UPDATED = 'Anúncio atualizado.';
const NOT_FOUND = 'Anúncio não encontrado.';
const BACK = 'Voltar para Meus anúncios';
const LOAD_ERROR = 'Não foi possível carregar o anúncio. Tente de novo.';
const VALIDATION = 'Confira os dados do anúncio e tente de novo.';
const GENERIC = 'Não foi possível salvar o anúncio. Tente de novo.';
const INVALID_STATE = 'Este anúncio não pode mais ser editado.';
const CITY_NAMES = ['Boituva', 'Tatuí', 'Cerquilho', 'Iperó'];

interface Options {
  listing?: MyListing;
  load?: Parameters<typeof respondMyListing>[0];
  update?: Parameters<typeof respondUpdateListing>[0];
  path?: string;
}

/** O servidor guarda o anúncio: o PATCH aceito muda o que os GETs devolvem. */
function open({ listing = LISTING, load, update, path = PATH }: Options = {}) {
  openSession(MARIA);
  let stored = listing;
  const read = respondMyListing(load ?? (() => stored));
  const save = respondUpdateListing(async (request) => {
    const result =
      typeof update === 'function'
        ? await update(request)
        : (update ?? { ...stored, title: request.body.title ?? stored.title });
    if (!(result instanceof Response)) stored = result;
    return result;
  });
  const mine = respondMyListings(() => myListingsPage([stored]));
  server.use(
    respondMe(MARIA.user).handler,
    read.handler,
    save.handler,
    mine.handler,
  );
  return { ...renderApp(path), read, save };
}

/** Espera o elemento aparecer, falhando por asserção quando ele não vem. */
async function present(query: () => HTMLElement | null): Promise<HTMLElement> {
  await waitFor(() => {
    expect(query()).not.toBeNull();
    expect(query()).toBeInTheDocument();
  });
  return query()!;
}

const button = (name: string) =>
  present(() => screen.queryByRole('button', { name }));
/** O formulário está na tela. */
const ready = () => button(SAVE);
const textbox = (name: string) => screen.getByRole('textbox', { name });
const select = (name: string) => screen.getByRole('combobox', { name });
const chip = (name: string) => screen.getByRole('button', { name });
const cityGroup = () => screen.getByRole('group', { name: 'Cidade' });
const alertBox = () => present(() => screen.queryByRole('alert'));
const byText = (text: string) => present(() => screen.queryByText(text));

type User = ReturnType<typeof renderApp>['user'];

async function save(user: User) {
  await user.click(await ready());
}

async function replace(user: User, field: string, text: string) {
  await user.clear(textbox(field));
  await user.click(textbox(field));
  await user.paste(text);
}

function errorResponse(status: number, code: string) {
  return HttpResponse.json(
    {
      ...errorBody(status, 'INTERNAL_ERROR', 'texto do back'),
      code,
    },
    { status },
  );
}

/** Uma resposta que só chega quando o teste quiser. */
function deferred() {
  let release: (listing: MyListing) => void = () => {};
  const promise = new Promise<MyListing>((resolve) => {
    release = resolve;
  });
  return { promise, release };
}

/** Derruba e devolve a rede: a consulta do anúncio busca de novo. */
function reconnect() {
  onTestFinished(() => onlineManager.setOnline(true));
  act(() => onlineManager.setOnline(false));
  act(() => onlineManager.setOnline(true));
}

describe('tela Editar anúncio', () => {
  beforeEach(() => {
    clearSession();
  });

  afterEach(() => {
    clearSession();
  });

  describe('carregamento', () => {
    it('sem token, vai para o login com o from', async () => {
      const { currentPath } = renderApp(PATH);

      await waitFor(() => expect(currentPath()).toBe(loginPathFrom(PATH)));
    });

    it('pede o anúncio pelo id com o Authorization', async () => {
      const { read } = open();

      await ready();

      expect(read.requests[0]).toEqual({
        id: LISTING.id,
        authorization: `Bearer ${MARIA.token}`,
      });
    });

    it('mostra "Carregando…" enquanto a resposta não vem', async () => {
      const { queryClient, read } = open({
        load: async () => {
          await delay('infinite');
          return LISTING;
        },
      });
      // Antes disso, o "Carregando…" na tela é o da sessão (RequireAuth).
      await waitFor(() => expect(read.requests).toHaveLength(1));

      const loading = await byText('Carregando…');

      expect(loading).toHaveAttribute('role', 'status');
      await queryClient.cancelQueries();
    });

    it('num erro, mostra o alerta, e "Tentar de novo" busca outra vez', async () => {
      let failed = false;
      const { user } = open({
        load: () => {
          if (failed) return LISTING;
          failed = true;
          return errorResponse(400, 'VALIDATION_FAILED');
        },
      });

      expect(await alertBox()).toHaveTextContent(LOAD_ERROR);
      await user.click(await button('Tentar de novo'));

      await ready();
    });

    it.each([
      [404, 'LISTING_NOT_FOUND'],
      [400, 'INVALID_ID'],
    ])(
      'num %i %s, mostra "Anúncio não encontrado." com link para Meus anúncios',
      async (status, code) => {
        open({ load: () => errorResponse(status, code) });

        await byText(NOT_FOUND);

        expect(screen.getByRole('link', { name: BACK })).toHaveAttribute(
          'href',
          LIST_PATH,
        );
        expect(
          screen.queryByRole('button', { name: 'Tentar de novo' }),
        ).toBeNull();
        expect(screen.queryByRole('button', { name: SAVE })).toBeNull();
      },
    );

    it('com um id que não é uuid, mostra "Anúncio não encontrado." sem consultar o anúncio', async () => {
      const { read } = open({ path: '/meus-anuncios/nao-e-uuid/editar' });

      await byText(NOT_FOUND);

      expect(screen.getByRole('link', { name: BACK })).toHaveAttribute(
        'href',
        LIST_PATH,
      );
      expect(read.requests).toEqual([]);
    });
  });

  describe('formulário preenchido', () => {
    it('mostra a trilha e o título "Editar anúncio"', async () => {
      open();
      await ready();

      expect(
        screen.getByRole('heading', { level: 1, name: 'Editar anúncio' }),
      ).toBeInTheDocument();
      const trail = within(screen.getByRole('navigation', { name: 'Trilha' }));
      expect(
        trail.getByRole('link', { name: 'Meus anúncios' }),
      ).toHaveAttribute('href', LIST_PATH);
      expect(trail.getByText('Editar anúncio')).toHaveAttribute(
        'aria-current',
        'page',
      );
    });

    it('preenche cada campo com o anúncio', async () => {
      open();
      await ready();

      expect(textbox('Marca')).toHaveValue('Honda');
      expect(textbox('Modelo')).toHaveValue('Civic');
      expect(textbox('Título do anúncio')).toHaveValue(LISTING.title);
      expect(textbox('Ano')).toHaveValue('2019');
      expect(textbox('Quilometragem')).toHaveValue('54.000');
      expect(select('Câmbio')).toHaveValue('AUTOMATIC');
      expect(select('Combustível')).toHaveValue('FLEX');
      expect(textbox('Preço')).toHaveValue('98.900');
      expect(textbox('Descrição')).toHaveValue(LISTING.description);
    });

    it('preenche o preço com centavos', async () => {
      open({ listing: myListing({ priceCents: 9890050 }) });
      await ready();

      expect(textbox('Preço')).toHaveValue('98.900,50');
    });

    it('marca o chip da cidade do anúncio', async () => {
      open({ listing: myListing({ city: 'Cerquilho' }) });
      await ready();

      for (const name of CITY_NAMES) {
        expect(chip(name)).toHaveAttribute(
          'aria-pressed',
          String(name === 'Cerquilho'),
        );
      }
      expect(within(cityGroup()).getAllByRole('button')).toHaveLength(4);
    });

    it('numa cidade fora das quatro, mostra um chip extra marcado', async () => {
      open({ listing: myListing({ city: 'Porto Feliz' }) });
      await ready();

      expect(chip('Porto Feliz')).toHaveAttribute('aria-pressed', 'true');
      expect(within(cityGroup()).getAllByRole('button')).toHaveLength(5);
    });

    it('com vehicle null, deixa os campos do veículo vazios e não envia', async () => {
      const { user, save: patch } = open({
        listing: myListing({ vehicle: null }),
      });
      await ready();

      for (const name of ['Marca', 'Modelo', 'Ano', 'Quilometragem']) {
        expect(textbox(name)).toHaveValue('');
      }
      expect(select('Câmbio')).toHaveValue('');
      expect(select('Combustível')).toHaveValue('');
      await save(user);

      expect(textbox('Marca')).toHaveAttribute('aria-invalid', 'true');
      expect(patch.requests).toEqual([]);
    });

    it('com câmbio e combustível desconhecidos, mostra "Selecione"', async () => {
      open({
        listing: myListing({
          vehicle: {
            ...LISTING.vehicle!,
            transmission: 'NOVO' as 'MANUAL',
            fuel: 'NOVO' as 'FLEX',
          },
        }),
      });
      await ready();

      expect(select('Câmbio')).toHaveValue('');
      expect(select('Combustível')).toHaveValue('');
    });

    it('não preenche o título sozinho ao mudar marca ou modelo', async () => {
      const { user } = open();
      await ready();

      await replace(user, 'Marca', 'Toyota');
      await replace(user, 'Modelo', 'Corolla');

      expect(textbox('Título do anúncio')).toHaveValue(LISTING.title);
    });

    it('uma busca nova não sobrescreve o que foi digitado', async () => {
      let current = LISTING;
      const { user, queryClient } = open({ load: () => current });
      await ready();
      await replace(user, 'Título do anúncio', 'Meu título novo');
      current = myListing({ title: 'Título do servidor', priceCents: 100 });

      reconnect();
      await waitFor(() =>
        expect(queryClient.getQueryData(QUERY_KEY)).toEqual(current),
      );

      expect(textbox('Título do anúncio')).toHaveValue('Meu título novo');
      expect(textbox('Preço')).toHaveValue('98.900');
    });

    it.each([
      [404, 'LISTING_NOT_FOUND'],
      [500, 'INTERNAL_ERROR'],
    ])(
      'uma busca nova com erro %i %s não desmonta o formulário',
      async (status, code) => {
        let fail = false;
        const { user, queryClient } = open({
          load: () => (fail ? errorResponse(status, code) : LISTING),
        });
        await ready();
        await replace(user, 'Título do anúncio', 'Meu título novo');
        fail = true;

        reconnect();
        await waitFor(() =>
          expect(queryClient.getQueryState(QUERY_KEY)?.status).toBe('error'),
        );

        expect(textbox('Título do anúncio')).toHaveValue('Meu título novo');
        expect(screen.queryByText(NOT_FOUND)).toBeNull();
      },
    );

    it('uma busca nova com outra cidade não muda o chip extra nem a cidade e a UF enviadas', async () => {
      let current = myListing({ city: 'Porto Feliz', state: 'PR' });
      const {
        user,
        queryClient,
        save: patch,
      } = open({
        listing: current,
        load: () => current,
      });
      await ready();
      current = myListing({ city: 'Sorocaba', state: 'SP' });

      reconnect();
      await waitFor(() =>
        expect(queryClient.getQueryData(QUERY_KEY)).toEqual(current),
      );

      const extra = screen.queryByRole('button', { name: 'Porto Feliz' });
      expect(extra).not.toBeNull();
      expect(extra).toHaveAttribute('aria-pressed', 'true');
      expect(screen.queryByRole('button', { name: 'Sorocaba' })).toBeNull();
      await save(user);
      await waitFor(() =>
        expect(
          patch.requests.map(({ body }) => [body.city, body.state]),
        ).toEqual([['Porto Feliz', 'PR']]),
      );
    });

    it('numa cidade só com espaços, não cria chip extra e pede para escolher a cidade', async () => {
      const { user, save: patch } = open({
        listing: myListing({ city: '   ' }),
      });
      await ready();

      expect(within(cityGroup()).getAllByRole('button')).toHaveLength(4);
      for (const name of CITY_NAMES) {
        expect(chip(name)).toHaveAttribute('aria-pressed', 'false');
      }
      await save(user);

      expect(cityGroup()).toHaveAccessibleDescription('Escolha a cidade.');
      expect(patch.requests).toEqual([]);
    });

    it('mostra a prévia com os dados do anúncio e as dicas', async () => {
      open();
      await ready();

      const preview = within(
        screen.getByRole('region', { name: 'Como vai aparecer na busca' }),
      );
      expect(
        preview.getByRole('heading', { level: 3, name: LISTING.title }),
      ).toBeInTheDocument();
      expect(
        preview.getByText('2019 · 54.000 km · Boituva'),
      ).toBeInTheDocument();
      expect(preview.getByText('R$ 98.900')).toBeInTheDocument();
      expect(
        screen.getByRole('region', { name: 'Dicas para vender mais rápido' }),
      ).toBeInTheDocument();
    });

    const previewRegion = () =>
      screen.getByRole('region', { name: 'Como vai aparecer na busca' });

    it('a prévia mostra a capa atual, com o cardUrl da primeira foto', async () => {
      open({ listing: myListing({ photos: [photo(1), photo(2)] }) });
      await ready();

      const img = previewRegion().querySelector('img');

      expect(img).not.toBeNull();
      expect(img).toHaveAttribute('src', photo(1).cardUrl);
      expect(img).toHaveAttribute('alt', '');
    });

    it('uma busca nova com outra capa atualiza a prévia', async () => {
      let stored = myListing({ photos: [photo(1), photo(2)] });
      open({ load: () => stored });
      await ready();
      stored = myListing({ photos: [photo(2), photo(1)] });

      reconnect();

      await waitFor(() =>
        expect(previewRegion().querySelector('img')?.getAttribute('src')).toBe(
          photo(2).cardUrl,
        ),
      );
    });

    it('sem foto, a prévia mostra o ícone de carro', async () => {
      open();
      await ready();

      expect(previewRegion().querySelector('img')).toBeNull();
      expect(previewRegion().querySelector('svg')).not.toBeNull();
    });
  });

  describe('validação', () => {
    it('ao enviar vazio, mostra o erro de cada campo e não envia', async () => {
      const { user, save: patch } = open({
        listing: myListing({
          title: '',
          description: '',
          city: '',
          vehicle: null,
        }),
      });
      await ready();
      await user.clear(textbox('Preço'));

      await save(user);

      const nextYear = new Date().getFullYear() + 1;
      const fields: [() => HTMLElement, string][] = [
        [() => textbox('Marca'), 'A marca precisa ter de 2 a 100 caracteres.'],
        [
          () => textbox('Modelo'),
          'O modelo precisa ter de 1 a 100 caracteres.',
        ],
        [
          () => textbox('Título do anúncio'),
          'O título precisa ter de 5 a 120 caracteres.',
        ],
        [() => textbox('Ano'), `Informe um ano de 1950 a ${nextYear}.`],
        [
          () => textbox('Quilometragem'),
          'Informe a quilometragem de 0 a 2.000.000 km (ex.: 54.000).',
        ],
        [() => select('Câmbio'), 'Selecione o câmbio.'],
        [() => select('Combustível'), 'Selecione o combustível.'],
        [
          () => textbox('Preço'),
          'Informe um preço de R$ 0,01 a R$ 10.000.000,00 (ex.: 98.900 ou 98.900,50).',
        ],
        [
          () => textbox('Descrição'),
          'A descrição precisa ter de 20 a 2000 caracteres.',
        ],
      ];
      for (const [field, message] of fields) {
        expect(field()).toHaveAccessibleDescription(message);
        expect(field()).toHaveAttribute('aria-invalid', 'true');
      }
      expect(cityGroup()).toHaveAccessibleDescription('Escolha a cidade.');
      expect(patch.requests).toEqual([]);
    });

    it('leva o foco ao primeiro campo com erro', async () => {
      const { user } = open();
      await ready();
      await user.clear(textbox('Preço'));
      await user.clear(textbox('Marca'));
      await user.click(textbox('Descrição'));

      await save(user);

      expect(textbox('Marca')).toHaveFocus();
    });
  });

  describe('envio', () => {
    it('envia o formulário inteiro, sem espaços nas pontas e com o Authorization', async () => {
      const { user, save: patch } = open();
      await ready();
      await replace(user, 'Título do anúncio', '  Civic impecável ');
      await replace(user, 'Preço', ' 97.500,50 ');

      await save(user);

      await waitFor(() =>
        expect(patch.requests).toEqual([
          {
            id: LISTING.id,
            body: {
              title: 'Civic impecável',
              description: LISTING.description,
              priceCents: 9750050,
              city: 'Boituva',
              state: 'SP',
              vehicle: LISTING.vehicle,
            },
            authorization: `Bearer ${MARIA.token}`,
          },
        ]),
      );
    });

    it('sem trocar a cidade fora das quatro, envia a cidade e a UF originais', async () => {
      const { user, save: patch } = open({
        listing: myListing({ city: 'Porto Feliz', state: 'PR' }),
      });

      await save(user);

      await waitFor(() =>
        expect(
          patch.requests.map(({ body }) => [body.city, body.state]),
        ).toEqual([['Porto Feliz', 'PR']]),
      );
    });

    it('ao trocar para uma das quatro, envia a UF SP', async () => {
      const { user, save: patch } = open({
        listing: myListing({ city: 'Porto Feliz', state: 'PR' }),
      });
      await ready();
      await user.click(chip('Tatuí'));

      await save(user);

      await waitFor(() =>
        expect(
          patch.requests.map(({ body }) => [body.city, body.state]),
        ).toEqual([['Tatuí', 'SP']]),
      );
    });

    it('mostra "Salvando…" e desabilita campos e botões', async () => {
      const pending = deferred();
      const { user } = open({ update: () => pending.promise });

      await save(user);

      expect(await button(SAVING)).toBeDisabled();
      expect(textbox('Marca')).toBeDisabled();
      expect(select('Câmbio')).toBeDisabled();
      expect(textbox('Descrição')).toBeDisabled();
      expect(chip('Boituva')).toBeDisabled();
      expect(chip('Cancelar')).toBeDisabled();
      pending.release(LISTING);
      await byText(UPDATED);
    });

    it('dois envios seguidos fazem um PATCH só', async () => {
      const { save: patch } = open();
      await ready();
      const form = screen.getByRole('form', { name: 'Editar anúncio' });

      act(() => {
        fireEvent.submit(form);
        fireEvent.submit(form);
      });

      await byText(UPDATED);
      expect(patch.requests).toHaveLength(1);
    });

    it('depois de salvar, vai para Meus anúncios com o aviso e o foco nele', async () => {
      const { user, currentPath } = open();

      await save(user);

      const notice = await byText(UPDATED);
      expect(notice).toHaveAttribute('role', 'status');
      expect(notice).toHaveFocus();
      expect(currentPath()).toBe(LIST_PATH);
    });

    it('depois de salvar, voltar não retorna ao formulário', async () => {
      const { user, router, currentPath } = open({ path: LIST_PATH });
      await user.click(
        await present(() => screen.queryByRole('link', { name: 'Editar' })),
      );
      await save(user);
      await byText(UPDATED);

      await act(async () => {
        await router.navigate(-1);
      });

      expect(currentPath()).toBe(LIST_PATH);
    });

    it('quem sai da tela durante o envio não é levado para a lista', async () => {
      const pending = deferred();
      const { user, router, queryClient, currentPath } = open({
        update: () => pending.promise,
      });
      await save(user);
      await button(SAVING);
      await act(async () => {
        await router.navigate('/');
      });

      pending.release(LISTING);
      await waitFor(() => expect(queryClient.isMutating()).toBe(0));

      expect(currentPath()).toBe('/');
    });

    it('quem abre Meus anúncios durante o envio vê o anúncio atualizado quando a resposta chega', async () => {
      const pending = deferred();
      const { user } = open({ update: () => pending.promise });
      await save(user);
      await button(SAVING);
      await user.click(screen.getByRole('link', { name: 'Anunciar' }));
      await present(() =>
        screen.queryByRole('heading', { level: 2, name: LISTING.title }),
      );

      pending.release(myListing({ title: 'Civic atualizado' }));

      await present(() =>
        screen.queryByRole('heading', { level: 2, name: 'Civic atualizado' }),
      );
    });

    it('"Cancelar" volta para Meus anúncios sem confirmação e sem enviar', async () => {
      const { user, currentPath, save: patch } = open();
      await ready();

      await user.click(chip('Cancelar'));

      expect(currentPath()).toBe(LIST_PATH);
      expect(patch.requests).toEqual([]);
    });
  });

  describe('erros do envio', () => {
    it.each([
      [404, 'LISTING_NOT_FOUND', NOT_FOUND],
      [403, 'FORBIDDEN', NOT_FOUND],
      [409, 'INVALID_STATE', INVALID_STATE],
      [400, 'VALIDATION_FAILED', VALIDATION],
      [429, 'TOO_MANY_REQUESTS', TOO_MANY_ATTEMPTS_MESSAGE],
      [500, 'INTERNAL_ERROR', SERVER_MESSAGE],
      [418, 'CODE_NOVO', GENERIC],
    ])('num %i %s, avisa: %s', async (status, code, message) => {
      const { user } = open({ update: () => errorResponse(status, code) });

      await save(user);

      expect(await alertBox()).toHaveTextContent(message);
    });

    it('offline, falha na hora e não envia de novo quando a rede volta', async () => {
      const { user, save: patch } = open({
        update: () => HttpResponse.error(),
      });
      await ready();
      onTestFinished(() => onlineManager.setOnline(true));
      act(() => onlineManager.setOnline(false));

      await save(user);

      expect(await alertBox()).toHaveTextContent(NETWORK_MESSAGE);
      act(() => onlineManager.setOnline(true));
      expect(patch.requests).toHaveLength(1);
    });

    it('num 401, a sessão cai e vai para o login com o from', async () => {
      const { user, currentPath } = open({
        update: () => errorResponse(401, 'UNAUTHENTICATED'),
      });

      await save(user);

      await waitFor(() => expect(currentPath()).toBe(loginPathFrom(PATH)));
      expect(hasSession()).toBe(false);
    });

    it('depois de um erro, dá para enviar de novo', async () => {
      let failed = false;
      const { user, save: patch } = open({
        update: () => {
          if (failed) return LISTING;
          failed = true;
          return errorResponse(500, 'INTERNAL_ERROR');
        },
      });
      await save(user);
      await alertBox();

      await save(user);

      await byText(UPDATED);
      expect(patch.requests).toHaveLength(2);
    });
  });
});
