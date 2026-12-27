import { onlineManager } from '@tanstack/react-query';
import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { HttpResponse } from 'msw';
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
  respondCreateListing,
  respondMe,
  respondMyListing,
  respondMyListings,
  respondRequestVerification,
  type MyListing,
} from '../test/api';
import { renderApp } from '../test/renderApp';
import { server } from '../test/server';

const PATH = '/meus-anuncios/novo';
const LIST_PATH = '/meus-anuncios';
const PUBLISH = 'Publicar anúncio';
const PUBLISHED = 'Anúncio publicado. Agora adicione as fotos.';
const VALIDATION = 'Confira os dados do anúncio e tente de novo.';
const DESCRIPTION = 'Único dono, revisões em dia e pneus novos.';
const CITY_HELP = 'Por enquanto, Boituva e cidades vizinhas.';
const DESCRIPTION_HELP = 'Seja honesto: o avaliador vai conferir o carro.';
const CITY_NAMES = ['Boituva', 'Tatuí', 'Cerquilho', 'Iperó'];
const PREVIEW = 'Como vai aparecer na busca';

const CREATED = myListing({ title: 'Honda Civic', city: 'Tatuí' });

type User = ReturnType<typeof renderApp>['user'];

function open(
  respond: Parameters<typeof respondCreateListing>[0] = CREATED,
  path = PATH,
) {
  openSession(MARIA);
  const items: MyListing[] = [];
  const create = respondCreateListing(async (request) => {
    const result =
      typeof respond === 'function' ? await respond(request) : respond;
    if (!(result instanceof Response)) items.push(result);
    return result;
  });
  const mine = respondMyListings(() => myListingsPage(items));
  // A tela de fotos, para onde a publicação leva.
  const detail = respondMyListing(CREATED);
  server.use(
    respondMe(MARIA.user).handler,
    create.handler,
    mine.handler,
    detail.handler,
  );
  return { ...renderApp(path), create };
}

/** Espera o elemento aparecer, falhando por asserção quando ele não vem. */
async function present(query: () => HTMLElement | null): Promise<HTMLElement> {
  await waitFor(() => {
    expect(query()).not.toBeNull();
    expect(query()).toBeInTheDocument();
  });
  return query()!;
}

const publishButton = () =>
  present(() => screen.queryByRole('button', { name: PUBLISH }));
const textbox = (name: string) => screen.getByRole('textbox', { name });
const select = (name: string) => screen.getByRole('combobox', { name });
const chip = (name: string) => screen.getByRole('button', { name });
const cityGroup = () => screen.getByRole('group', { name: 'Cidade' });
const preview = () => screen.getByRole('region', { name: PREVIEW });
const alertBox = () => present(() => screen.queryByRole('alert'));

/**
 * Cola o texto no campo: digitar tecla por tecla o formulário inteiro passava
 * do tempo limite com a suíte toda rodando.
 */
async function paste(user: User, field: string, text: string) {
  await user.click(textbox(field));
  await user.paste(text);
}

/** Preenche o formulário com valores válidos; `city: null` não escolhe. */
async function fill(
  user: User,
  {
    city = 'Tatuí',
    year = '2019',
  }: { city?: string | null; year?: string } = {},
) {
  await publishButton();
  await paste(user, 'Marca', '  Honda ');
  await paste(user, 'Modelo', ' Civic ');
  await paste(user, 'Ano', year);
  await paste(user, 'Quilometragem', '54.000');
  await user.selectOptions(select('Câmbio'), 'Automático');
  await user.selectOptions(select('Combustível'), 'Flex');
  await paste(user, 'Preço', '98.900,50');
  if (city !== null) await user.click(chip(city));
  await paste(user, 'Descrição', ` ${DESCRIPTION} `);
}

async function publish(user: User) {
  await user.click(await publishButton());
}

function errorResponse(
  status: number,
  code: Parameters<typeof errorBody>[1],
  errors?: string[],
) {
  return HttpResponse.json(
    { ...errorBody(status, code, 'texto do back'), errors },
    { status },
  );
}

describe('tela Novo anúncio', () => {
  beforeEach(() => {
    clearSession();
  });

  afterEach(() => {
    vi.useRealTimers();
    clearSession();
  });

  describe('acesso e estrutura', () => {
    it('sem sessão, vai para o login com o from', async () => {
      const { currentPath } = renderApp(PATH);

      await waitFor(() => expect(currentPath()).toBe(loginPathFrom(PATH)));
    });

    it('mostra a trilha, o título e os campos com rótulo e ajuda', async () => {
      open();

      await present(() =>
        screen.queryByRole('heading', { level: 1, name: 'Novo anúncio' }),
      );
      const trail = screen.getByRole('navigation', { name: 'Trilha' });
      expect(
        within(trail).getByRole('link', { name: 'Meus anúncios' }),
      ).toHaveAttribute('href', LIST_PATH);
      for (const name of [
        'Marca',
        'Modelo',
        'Título do anúncio',
        'Ano',
        'Quilometragem',
        'Preço',
        'Descrição',
      ]) {
        expect(textbox(name)).toBeInTheDocument();
      }
      expect(textbox('Descrição')).toHaveAccessibleDescription(
        DESCRIPTION_HELP,
      );
      expect(cityGroup()).toHaveAccessibleDescription(CITY_HELP);
    });

    it('começa sem cidade escolhida e com "Selecione" no câmbio e no combustível', async () => {
      open();
      await publishButton();

      for (const name of CITY_NAMES) {
        expect(chip(name)).toHaveAttribute('aria-pressed', 'false');
      }
      const options = (name: string) =>
        within(select(name))
          .getAllByRole('option')
          .map((option) => option.textContent);
      expect(select('Câmbio')).toHaveValue('');
      expect(select('Combustível')).toHaveValue('');
      expect(options('Câmbio')).toEqual([
        'Selecione',
        'Manual',
        'Automático',
        'CVT',
        'Automatizado',
      ]);
      expect(options('Combustível')).toEqual([
        'Selecione',
        'Gasolina',
        'Etanol',
        'Flex',
        'Diesel',
        'Elétrico',
        'Híbrido',
      ]);
    });
  });

  describe('validação', () => {
    it('ao enviar vazio, mostra a mensagem ligada a cada campo e não envia', async () => {
      const { user, create } = open();

      await publish(user);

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
      expect(cityGroup()).not.toHaveAttribute('aria-invalid');
      expect(create.requests).toEqual([]);
    });

    it('leva o foco ao primeiro campo com erro', async () => {
      const { user } = open();

      await publish(user);

      expect(textbox('Marca')).toHaveFocus();
    });

    it('quando só a cidade falta, leva o foco ao primeiro chip', async () => {
      const { user } = open();
      await fill(user, { city: null });

      await publish(user);

      expect(chip('Boituva')).toHaveFocus();
    });

    it('apaga só o erro do campo editado', async () => {
      const { user } = open();
      await publish(user);

      await user.type(textbox('Marca'), 'H');

      expect(textbox('Marca')).toHaveAttribute('aria-invalid', 'false');
      expect(textbox('Modelo')).toHaveAttribute('aria-invalid', 'true');
    });
  });

  describe('título automático', () => {
    it('preenche o título com a marca e o modelo', async () => {
      const { user } = open();
      await publishButton();

      await user.type(textbox('Marca'), ' Honda ');
      await user.type(textbox('Modelo'), ' Civic ');

      expect(textbox('Título do anúncio')).toHaveValue('Honda Civic');
    });

    it('para de preencher depois que a pessoa edita o título', async () => {
      const { user } = open();
      await publishButton();
      await user.type(textbox('Marca'), 'Honda');

      await user.type(textbox('Título do anúncio'), ' impecável');
      await user.type(textbox('Modelo'), 'Civic');

      expect(textbox('Título do anúncio')).toHaveValue('Honda impecável');
    });

    it('não volta a preencher quando o título editado é apagado', async () => {
      const { user } = open();
      await publishButton();
      await user.type(textbox('Marca'), 'Honda');

      await user.clear(textbox('Título do anúncio'));
      await user.type(textbox('Modelo'), 'Civic');

      expect(textbox('Título do anúncio')).toHaveValue('');
    });
  });

  describe('envio', () => {
    it('envia o corpo do contrato, sem espaços nas pontas e sem o Authorization', async () => {
      const { user, create } = open();
      await fill(user);

      await publish(user);

      await waitFor(() =>
        expect(create.requests).toEqual([
          {
            body: {
              title: 'Honda Civic',
              description: DESCRIPTION,
              priceCents: 9890050,
              city: 'Tatuí',
              state: 'SP',
              vehicle: {
                brand: 'Honda',
                model: 'Civic',
                year: 2019,
                mileageKm: 54000,
                fuel: 'FLEX',
                transmission: 'AUTOMATIC',
              },
            },
            authorization: null,
          },
        ]),
      );
    });

    it('depois de publicar, vai para as fotos do anúncio com o aviso e o foco nele', async () => {
      const { user, currentPath } = open();
      await fill(user);

      await publish(user);

      const notice = await present(() => screen.queryByText(PUBLISHED));
      expect(notice).toHaveAttribute('role', 'status');
      expect(notice).toHaveFocus();
      expect(currentPath()).toBe(`${LIST_PATH}/${CREATED.id}/fotos`);
    });

    it('depois de publicar, o anúncio novo aparece na lista', async () => {
      const { user } = open();
      await fill(user);

      await publish(user);
      await user.click(
        await present(() =>
          screen.queryByRole('link', { name: 'Ir para Meus anúncios' }),
        ),
      );

      await present(() =>
        screen.queryByRole('heading', { level: 2, name: 'Honda Civic' }),
      );
    });

    it('depois de publicar, voltar não retorna ao formulário', async () => {
      const { user, router, currentPath } = open(CREATED, LIST_PATH);
      const links = () =>
        screen.queryAllByRole('link', { name: 'Novo anúncio' })[0] ?? null;
      await user.click(await present(links));
      await fill(user);
      await publish(user);
      await present(() => screen.queryByText(PUBLISHED));

      await act(async () => {
        await router.navigate(-1);
      });

      expect(currentPath()).toBe(LIST_PATH);
    });

    it('usa o ano do momento do envio no limite do ano', async () => {
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(new Date('2026-06-15T12:00:00.000Z'));
      const { user, create } = open();
      await fill(user, { year: '2028' });
      vi.setSystemTime(new Date('2027-06-15T12:00:00.000Z'));

      await publish(user);

      await waitFor(() =>
        expect(create.requests.map((r) => r.body.vehicle.year)).toEqual([2028]),
      );
    });

    it('durante o envio, mostra "Publicando…" e desabilita campos e botões', async () => {
      let release: (listing: MyListing) => void = () => {};
      const pending = new Promise<MyListing>((resolve) => {
        release = resolve;
      });
      const { user } = open(() => pending);
      await fill(user);

      await publish(user);

      const sending = await present(() =>
        screen.queryByRole('button', { name: 'Publicando…' }),
      );
      expect(sending).toBeDisabled();
      expect(textbox('Marca')).toBeDisabled();
      expect(select('Câmbio')).toBeDisabled();
      expect(textbox('Descrição')).toBeDisabled();
      expect(chip('Boituva')).toBeDisabled();
      expect(chip('Cancelar')).toBeDisabled();
      release(CREATED);
      await present(() => screen.queryByText(PUBLISHED));
    });

    it('quem abre Meus anúncios durante o envio vê o anúncio novo quando ele chega', async () => {
      let release: (listing: MyListing) => void = () => {};
      const pending = new Promise<MyListing>((resolve) => {
        release = resolve;
      });
      const { user } = open(() => pending);
      await fill(user);
      await publish(user);
      await present(() =>
        screen.queryByRole('button', { name: 'Publicando…' }),
      );
      await user.click(screen.getByRole('link', { name: 'Anunciar' }));
      await present(() => screen.queryByText('Você ainda não tem anúncios.'));

      release(CREATED);

      await present(() =>
        screen.queryByRole('heading', { level: 2, name: 'Honda Civic' }),
      );
    });

    it('quem saiu da tela durante o envio não é levado para as fotos', async () => {
      let release: (listing: MyListing) => void = () => {};
      const pending = new Promise<MyListing>((resolve) => {
        release = resolve;
      });
      const { user, currentPath } = open(() => pending);
      await fill(user);
      await publish(user);
      await present(() =>
        screen.queryByRole('button', { name: 'Publicando…' }),
      );
      await user.click(screen.getByRole('link', { name: 'Anunciar' }));

      release(CREATED);
      await present(() =>
        screen.queryByRole('heading', { level: 2, name: 'Honda Civic' }),
      );

      expect(currentPath()).toBe(LIST_PATH);
    });

    it('dois envios seguidos fazem um POST só', async () => {
      const { user, create } = open();
      await fill(user);
      const form = screen.getByRole('form', { name: 'Novo anúncio' });

      act(() => {
        fireEvent.submit(form);
        fireEvent.submit(form);
      });

      await present(() => screen.queryByText(PUBLISHED));
      expect(create.requests).toHaveLength(1);
    });
  });

  describe('erros do envio', () => {
    it('num 400, pede para conferir os dados sem mostrar o errors do back', async () => {
      const { user } = open(() =>
        errorResponse(400, 'VALIDATION_FAILED', ['title must be longer']),
      );
      await fill(user);

      await publish(user);

      expect(await alertBox()).toHaveTextContent(VALIDATION);
      expect(screen.queryByText(/title must be longer/)).toBeNull();
    });

    it('num 429, pede para aguardar', async () => {
      const { user } = open(() => errorResponse(429, 'TOO_MANY_REQUESTS'));
      await fill(user);

      await publish(user);

      expect(await alertBox()).toHaveTextContent(TOO_MANY_ATTEMPTS_MESSAGE);
    });

    it('num 500, avisa que o servidor está com problemas', async () => {
      const { user } = open(() => errorResponse(500, 'INTERNAL_ERROR'));
      await fill(user);

      await publish(user);

      expect(await alertBox()).toHaveTextContent(SERVER_MESSAGE);
    });

    it('offline, falha na hora e não envia de novo quando a rede volta', async () => {
      const { user, create } = open(() => HttpResponse.error());
      await fill(user);
      onTestFinished(() => onlineManager.setOnline(true));
      act(() => onlineManager.setOnline(false));

      await publish(user);

      expect(await alertBox()).toHaveTextContent(NETWORK_MESSAGE);
      act(() => onlineManager.setOnline(true));
      expect(create.requests).toHaveLength(1);
    });

    it('num 401, a sessão cai e vai para o login com o from', async () => {
      const { user, currentPath } = open(() =>
        errorResponse(401, 'UNAUTHENTICATED'),
      );
      await fill(user);

      await publish(user);

      await waitFor(() => expect(currentPath()).toBe(loginPathFrom(PATH)));
      expect(hasSession()).toBe(false);
    });

    it('um novo envio inválido tira o erro do envio anterior', async () => {
      const { user } = open(() => errorResponse(500, 'INTERNAL_ERROR'));
      await fill(user);
      await publish(user);
      await alertBox();
      await user.clear(textbox('Marca'));

      await publish(user);

      expect(screen.queryByRole('alert')).toBeNull();
    });

    it('depois de um erro, dá para enviar de novo', async () => {
      let failed = false;
      const { user, create } = open(() => {
        if (failed) return CREATED;
        failed = true;
        return errorResponse(500, 'INTERNAL_ERROR');
      });
      await fill(user);
      await publish(user);
      await alertBox();

      await publish(user);

      await present(() => screen.queryByText(PUBLISHED));
      expect(create.requests).toHaveLength(2);
    });
  });

  describe('cancelar', () => {
    it('volta para Meus anúncios sem confirmação e sem enviar', async () => {
      const { user, currentPath, create } = open();
      await fill(user);

      await user.click(chip('Cancelar'));

      expect(currentPath()).toBe(LIST_PATH);
      expect(create.requests).toEqual([]);
    });
  });

  describe('lateral', () => {
    it('com o formulário vazio, a prévia mostra "Título do anúncio" sem preço nem link', async () => {
      open();
      await publishButton();

      const area = within(preview());
      expect(
        area.getByRole('heading', { level: 3, name: 'Título do anúncio' }),
      ).toBeInTheDocument();
      expect(area.queryByText(/R\$/)).toBeNull();
      expect(area.queryByRole('link')).toBeNull();
    });

    it('a prévia mostra o ícone de carro no lugar da foto', async () => {
      open();
      await publishButton();

      expect(preview().querySelector('img')).toBeNull();
      expect(preview().querySelector('svg')).not.toBeNull();
    });

    it('a prévia acompanha o título, o resumo e o preço', async () => {
      const { user } = open();

      await fill(user);

      const area = within(preview());
      expect(
        area.getByRole('heading', { level: 3, name: 'Honda Civic' }),
      ).toBeInTheDocument();
      expect(area.getByText('2019 · 54.000 km · Tatuí')).toBeInTheDocument();
      expect(area.getByText('R$ 98.900,50')).toBeInTheDocument();
      expect(area.queryByRole('link')).toBeNull();
    });

    it('a prévia tira o preço quando ele fica inválido', async () => {
      const { user } = open();
      await publishButton();
      await user.type(textbox('Preço'), '98.900');
      expect(within(preview()).getByText('R$ 98.900')).toBeInTheDocument();

      await user.type(textbox('Preço'), ',999');

      expect(within(preview()).queryByText(/R\$/)).toBeNull();
    });

    it('a prévia mostra só as partes válidas do resumo, sem teto de ano', async () => {
      const { user } = open();
      await publishButton();
      const area = within(preview());

      await user.type(textbox('Ano'), '1949');
      await user.click(chip('Iperó'));
      expect(area.getByText('Iperó')).toBeInTheDocument();
      await user.clear(textbox('Ano'));
      await user.type(textbox('Ano'), '2099');

      expect(area.getByText('2099 · Iperó')).toBeInTheDocument();
    });

    it('mostra as duas dicas para vender', async () => {
      open();
      await publishButton();

      const tips = within(
        screen.getByRole('region', {
          name: 'Dicas para vender mais rápido',
        }),
      );
      expect(
        tips.getAllByRole('listitem').map((item) => item.textContent),
      ).toEqual([
        'Conte revisões, troca de peças e detalhes de lataria.',
        'Carro com avaliação inspira confiança: aprove os pedidos de avaliação dos compradores.',
      ]);
    });
  });

  describe('aviso de e-mail não confirmado', () => {
    const NOTICE_TITLE = 'Confirme o seu e-mail';
    const NOTICE_LINK = `Enviamos um link para ${MARIA.user.email}. Abra o e-mail e confirme.`;
    const NOTICE_TEXT =
      'Só dá para publicar depois da confirmação. Se você já confirmou, pode continuar.';
    const REFUSED =
      'Confirme o seu e-mail para publicar o anúncio. Veja o aviso no topo da página.';
    const RESEND = 'Enviar o link de novo';

    const noticeTitle = () =>
      screen.queryByRole('heading', { name: NOTICE_TITLE });
    const resendButton = () =>
      present(() => screen.queryByRole('button', { name: RESEND }));
    const refusal = () => errorResponse(403, 'EMAIL_NOT_VERIFIED');

    function openAs(
      emailVerified: boolean,
      respond: Parameters<typeof respondCreateListing>[0] = CREATED,
      link?: Parameters<typeof respondRequestVerification>[0],
    ) {
      openSession(MARIA);
      const me = respondMe({ ...MARIA.user, emailVerified });
      const create = respondCreateListing(respond);
      const resend = respondRequestVerification(link);
      server.use(
        me.handler,
        create.handler,
        resend.handler,
        respondMyListing(CREATED).handler,
      );
      return { ...renderApp(PATH), me, create, resend };
    }

    it('com emailVerified false, mostra o aviso abaixo do título, fora do formulário, sem travar o botão', async () => {
      openAs(false);

      const heading = await present(noticeTitle);

      expect(screen.queryByText(NOTICE_LINK)).toBeInTheDocument();
      expect(screen.queryByText(NOTICE_TEXT)).toBeInTheDocument();
      await resendButton();
      expect(
        screen
          .getByRole('heading', { level: 1, name: 'Novo anúncio' })
          .compareDocumentPosition(heading),
      ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
      const form = screen.getByRole('form', { name: 'Novo anúncio' });
      expect(form).not.toContainElement(heading);
      expect(heading.compareDocumentPosition(form)).toBe(
        Node.DOCUMENT_POSITION_FOLLOWING,
      );
      expect(await publishButton()).toBeEnabled();
    });

    it('com emailVerified true, não mostra o aviso', async () => {
      openAs(true);

      await publishButton();

      expect(noticeTitle()).toBeNull();
    });

    it('no 403, mostra a mensagem, mantém o preenchido e não busca o usuário de novo', async () => {
      const { user, me, queryClient } = openAs(false, refusal);
      await fill(user);
      const before = me.calls();

      await publish(user);

      expect(await alertBox()).toHaveTextContent(REFUSED);
      await waitFor(() => expect(queryClient.isFetching()).toBe(0));
      expect(me.calls()).toBe(before);
      expect(textbox('Marca')).toHaveValue('  Honda ');
      expect(textbox('Preço')).toHaveValue('98.900,50');
      expect(textbox('Descrição')).toHaveValue(` ${DESCRIPTION} `);
      expect(select('Câmbio')).toHaveValue('AUTOMATIC');
      expect(chip('Tatuí')).toHaveAttribute('aria-pressed', 'true');
    });

    it('com o usuário em cache confirmado, o 403 traz o aviso', async () => {
      const { user } = openAs(true, refusal);
      await fill(user);
      expect(noticeTitle()).toBeNull();

      await publish(user);

      await present(noticeTitle);
    });

    it('o aviso do 403 continua quando a mensagem do envio sai', async () => {
      const { user } = openAs(true, refusal);
      await fill(user);
      await publish(user);
      await present(noticeTitle);
      await user.clear(textbox('Marca'));

      await publish(user);

      expect(screen.queryByRole('alert')).toBeNull();
      expect(noticeTitle()).toBeInTheDocument();
    });

    it('o aviso do 403 sai quando o envio seguinte falha por outro motivo', async () => {
      let calls = 0;
      const { user } = openAs(true, () =>
        calls++ === 0 ? refusal() : errorResponse(500, 'INTERNAL_ERROR'),
      );
      await fill(user);
      await publish(user);
      await present(noticeTitle);

      await publish(user);

      await waitFor(() =>
        expect(screen.queryByRole('alert')).toHaveTextContent(SERVER_MESSAGE),
      );
      expect(noticeTitle()).toBeNull();
    });

    it('com o aviso na tela e o back aceitando, publica como sempre', async () => {
      const { user } = openAs(false);
      await present(noticeTitle);
      await fill(user);

      await publish(user);

      await present(() => screen.queryByText(PUBLISHED));
    });

    it('"Enviar o link de novo" pede o link e não envia o formulário', async () => {
      const { user, create, resend } = openAs(false);
      await fill(user);

      await user.click(await resendButton());

      await present(() =>
        screen.queryByText('Enviamos um link novo. Ele chega em instantes.'),
      );
      expect(resend.requests).toHaveLength(1);
      expect(create.requests).toEqual([]);
    });

    it('com o e-mail já confirmado no pedido do link, avisa sem buscar o usuário de novo', async () => {
      const { user, me, queryClient } = openAs(false, CREATED, () =>
        errorResponse(409, 'EMAIL_ALREADY_VERIFIED'),
      );
      const resend = await resendButton();
      const before = me.calls();

      await user.click(resend);

      await present(() =>
        screen.queryByText('O seu e-mail já está confirmado.'),
      );
      await waitFor(() => expect(queryClient.isFetching()).toBe(0));
      expect(me.calls()).toBe(before);
      expect(noticeTitle()).toBeInTheDocument();
    });
  });
});
