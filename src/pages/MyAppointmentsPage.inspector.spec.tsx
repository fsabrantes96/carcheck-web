import { onlineManager } from '@tanstack/react-query';
import { act, screen, waitFor, within } from '@testing-library/react';
import { HttpResponse } from 'msw';
import {
  NETWORK_MESSAGE,
  SERVER_MESSAGE,
  TOO_MANY_ATTEMPTS_MESSAGE,
} from '../api/commonMessages';
import { tokenStore } from '../api/tokenStore';
import {
  appointmentsPage,
  buyerAppointment,
  errorBody,
  inspectorAppointment,
  JOAO,
  MARIA,
  respondAppointments,
  respondInspectorAction,
  respondMe,
  type AppointmentsPage,
  type InspectorAppointment,
} from '../test/api';
import { renderApp } from '../test/renderApp';
import { server } from '../test/server';

const PATH = '/agendamentos';
const INSPECTOR_PATH = '/agendamentos?visao=avaliador';

const BUYER_TAB = 'Meus pedidos';
const SELLER_TAB = 'Pedidos nos meus anúncios';
const INSPECTOR_TAB = 'Pedidos para avaliar';
const BUYER_SUBTITLE =
  'Seus pedidos de avaliação, dos próximos aos anteriores.';
const INSPECTOR_SUBTITLE =
  'Pedidos de avaliação em que você é o avaliador, dos próximos aos anteriores.';
const EMPTY = 'Nenhum pedido para você avaliar ainda.';
const WARNING = 'Mostrando os 50 pedidos mais recentes.';
const AREA = { neighborhood: 'Centro', city: 'Boituva', state: 'SP' } as const;

const ACCEPT = 'Aceitar';
const DECLINE = 'Recusar';
const CANCEL = 'Cancelar avaliação';
const DECLINE_QUESTION = 'Quer mesmo recusar este pedido?';
const DECLINE_NO = 'Não, voltar';
const DECLINE_YES = 'Sim, recusar';
const CANCEL_QUESTION = 'Quer mesmo cancelar esta avaliação?';
const CANCEL_NO = 'Não, manter';
const CANCEL_YES = 'Sim, cancelar';
const ACCEPTING = 'Aceitando…';
const ACCEPTED_NOTICE = 'Pedido aceito. A avaliação está confirmada.';
const DECLINED_NOTICE = 'Pedido recusado.';
const ACCEPT_GENERIC = 'Não foi possível aceitar o pedido. Tente de novo.';
const STILL_AVAILABLE =
  'Este pedido mudou. A lista foi atualizada; confira e tente de novo.';

function order(
  title: string,
  startsAt: string,
  overrides: Partial<InspectorAppointment> = {},
): InspectorAppointment {
  return inspectorAppointment({
    id: title,
    listing: { id: 'l', title, city: 'Boituva', state: 'SP' },
    startsAt,
    endsAt: new Date(Date.parse(startsAt) + 3_600_000).toISOString(),
    ...overrides,
  });
}

const CIVIC = order('Honda Civic', '2030-01-15T17:00:00.000Z', { id: 'civic' });
const GOL = order('VW Gol', '2030-02-01T17:00:00.000Z', { id: 'gol' });

const ACCEPTED: InspectorAppointment = {
  ...CIVIC,
  status: 'ACCEPTED',
  expiresAt: null,
  meetingAddress: 'Rua A, 10',
  availableActions: ['CANCEL'],
};
const DECLINED: InspectorAppointment = {
  ...CIVIC,
  status: 'DECLINED',
  endedBy: 'INSPECTOR',
  availableActions: [],
};
const CANCELLED: InspectorAppointment = {
  ...CIVIC,
  status: 'CANCELLED',
  endedBy: 'INSPECTOR',
  availableActions: [],
};

function failure(status: number, code: Parameters<typeof errorBody>[1]) {
  return HttpResponse.json(errorBody(status, code, 'Texto do back'), {
    status,
  });
}

/** Promessa que só resolve quando o teste chamar `release`. */
function hold() {
  let release = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { held, release };
}

/**
 * Espera o elemento aparecer, falhando por asserção (e não pelo erro do
 * findBy) quando ele não vem.
 */
async function present(query: () => HTMLElement | null): Promise<HTMLElement> {
  await waitFor(() => {
    expect(query()).not.toBeNull();
    expect(query()).toBeInTheDocument();
  });
  return query()!;
}

const byText = (text: string) => present(() => screen.queryByText(text));
const tab = (name: string) =>
  present(() => screen.queryByRole('link', { name }));
const alertBox = () => present(() => screen.queryByRole('alert'));

function queryCard(title: string) {
  return (
    screen
      .queryByRole('heading', { level: 3, name: title })
      ?.closest('article') ?? null
  );
}

async function card(title: string) {
  return within(await present(() => queryCard(title)));
}

function buttonIn(title: string, name: string) {
  return present(() => {
    const article = queryCard(title);
    return article && within(article).queryByRole('button', { name });
  });
}

function titles(section: string) {
  const region = screen.queryByRole('region', { name: section });
  if (region === null) return [];
  return within(region)
    .queryAllByRole('heading', { level: 3 })
    .map((heading) => heading.textContent);
}

async function tabNames() {
  const nav = await present(() =>
    screen.queryByRole('navigation', { name: 'Visão dos agendamentos' }),
  );
  return within(nav)
    .getAllByRole('link')
    .map((link) => link.textContent);
}

type ListAnswer = () => AppointmentsPage | Response | Promise<AppointmentsPage>;

function open(
  path: string,
  respond: Parameters<typeof respondAppointments>[0] = appointmentsPage([
    CIVIC,
  ]),
  account: typeof MARIA | typeof JOAO = JOAO,
) {
  tokenStore.set(account.token);
  const appointments = respondAppointments(respond);
  server.use(respondMe(account.user).handler, appointments.handler);
  return { ...renderApp(path), appointments };
}

/**
 * A aba do avaliador com o Civic e o Gol aguardando resposta (ou os itens
 * dados). `list` troca o que o GET devolve a partir da próxima busca.
 */
async function openInspector(
  items: InspectorAppointment[] = [CIVIC, GOL],
  posts: {
    accept?: Parameters<typeof respondInspectorAction>[1];
    decline?: Parameters<typeof respondInspectorAction>[1];
    cancel?: Parameters<typeof respondInspectorAction>[1];
  } = {},
) {
  const accept = respondInspectorAction('accept', posts.accept ?? ACCEPTED);
  const decline = respondInspectorAction('decline', posts.decline ?? DECLINED);
  const cancel = respondInspectorAction('cancel', posts.cancel ?? CANCELLED);
  server.use(accept.handler, decline.handler, cancel.handler);
  let answer: ListAnswer = () => appointmentsPage(items);
  const page = open(INSPECTOR_PATH, () => answer());
  await card(items[0]!.listing.title);
  return {
    ...page,
    accept,
    decline,
    cancel,
    list: (next: ListAnswer) => {
      answer = next;
    },
  };
}

type User = ReturnType<typeof open>['user'];

async function click(user: User, title: string, name: string) {
  await user.click(await buttonIn(title, name));
}

async function confirmDecline(user: User, title = 'Honda Civic') {
  await click(user, title, DECLINE);
  await click(user, title, DECLINE_YES);
}

describe('tela Meus agendamentos: avaliador', () => {
  beforeEach(() => {
    tokenStore.clear();
  });

  afterEach(() => {
    tokenStore.clear();
  });

  describe('abas', () => {
    const request = (as: string, token: string = JOAO.token) => ({
      as,
      page: '1',
      limit: '50',
      status: null,
      authorization: `Bearer ${token}`,
    });

    it('com o papel INSPECTOR, mostra a aba "Pedidos para avaliar" depois das outras duas', async () => {
      open(PATH);
      await tab(SELLER_TAB);

      await waitFor(async () =>
        expect(await tabNames()).toEqual([
          BUYER_TAB,
          SELLER_TAB,
          INSPECTOR_TAB,
        ]),
      );
    });

    it('sem o papel INSPECTOR, mostra só as duas abas', async () => {
      open(PATH, appointmentsPage([]), MARIA);

      expect(await tabNames()).toEqual([BUYER_TAB, SELLER_TAB]);
    });

    it('com visao=avaliador e o papel, marca a aba, mostra o subtítulo e só consulta como avaliador', async () => {
      const { appointments } = open(INSPECTOR_PATH);

      expect(await tab(INSPECTOR_TAB)).toHaveAttribute('aria-current', 'page');
      expect(await tab(BUYER_TAB)).not.toHaveAttribute('aria-current');
      expect(await tab(SELLER_TAB)).not.toHaveAttribute('aria-current');
      await byText(INSPECTOR_SUBTITLE);
      await card('Honda Civic');
      expect(appointments.requests).toEqual([request('INSPECTOR')]);
    });

    it('com visao=avaliador sem o papel, vale a do comprador, sem reescrever a URL', async () => {
      const { appointments, currentPath } = open(
        INSPECTOR_PATH,
        appointmentsPage([]),
        MARIA,
      );

      expect(await tab(BUYER_TAB)).toHaveAttribute('aria-current', 'page');
      await byText(BUYER_SUBTITLE);
      await waitFor(() =>
        expect(appointments.requests).toEqual([request('BUYER', MARIA.token)]),
      );
      expect(currentPath()).toBe(INSPECTOR_PATH);
    });

    it('quem é avaliador começa na aba do comprador, e clicar na terceira muda a URL e a consulta', async () => {
      const { appointments, user, currentPath } = open(PATH);
      expect(await tab(BUYER_TAB)).toHaveAttribute('aria-current', 'page');

      await user.click(await tab(INSPECTOR_TAB));

      await card('Honda Civic');
      expect(currentPath()).toBe(INSPECTOR_PATH);
      expect(appointments.requests.map((r) => r.as)).toEqual([
        'BUYER',
        'INSPECTOR',
      ]);
    });
  });

  describe('agenda', () => {
    it('a aba do avaliador tem o link "Ver minha agenda"', async () => {
      open(INSPECTOR_PATH);
      await card('Honda Civic');

      const agenda = await present(() =>
        screen.queryByRole('link', { name: 'Ver minha agenda' }),
      );
      expect(agenda).toHaveAttribute('href', '/agenda');
    });

    it.each([
      ['do comprador', PATH],
      ['do vendedor', '/agendamentos?visao=vendedor'],
    ])('a aba %s não tem o link "Ver minha agenda"', async (_, path) => {
      open(path, appointmentsPage([]));

      await tab(INSPECTOR_TAB);

      expect(
        screen.queryByRole('link', { name: 'Ver minha agenda' }),
      ).not.toBeInTheDocument();
    });
  });

  describe('perfil de avaliador', () => {
    const PROFILE_LINK = 'Meu perfil de avaliador';

    it('a aba do avaliador tem o link "Meu perfil de avaliador"', async () => {
      open(INSPECTOR_PATH);
      await card('Honda Civic');

      const profile = await present(() =>
        screen.queryByRole('link', { name: PROFILE_LINK }),
      );
      expect(profile).toHaveAttribute('href', '/perfil-avaliador');
    });

    it.each([
      ['do comprador', PATH],
      ['do vendedor', '/agendamentos?visao=vendedor'],
    ])('a aba %s não tem o link do perfil', async (_, path) => {
      open(path, appointmentsPage([]));

      await tab(INSPECTOR_TAB);

      expect(
        screen.queryByRole('link', { name: PROFILE_LINK }),
      ).not.toBeInTheDocument();
    });
  });

  describe('lista', () => {
    it('descarta o item de outro papel', async () => {
      open(
        INSPECTOR_PATH,
        appointmentsPage([CIVIC, buyerAppointment({ id: 'x' })]),
      );

      await card('Honda Civic');
      expect(
        screen.queryByRole('heading', { name: 'Honda Civic EXL 2.0' }),
      ).not.toBeInTheDocument();
    });

    it('separa em Próximos (mais cedo primeiro) e Anteriores (mais tarde primeiro)', async () => {
      await openInspector([
        order('Próximo 2', '2030-03-01T12:00:00.000Z'),
        order('Anterior 2', '2020-01-01T12:00:00.000Z'),
        order('Próximo 1', '2030-02-01T12:00:00.000Z'),
        order('Anterior 1', '2020-05-01T12:00:00.000Z'),
      ]);

      expect(titles('Próximos')).toEqual(['Próximo 1', 'Próximo 2']);
      expect(titles('Anteriores')).toEqual(['Anterior 1', 'Anterior 2']);
    });

    it('não guarda os pedidos em cache e busca de novo a cada visita', async () => {
      const { queryClient, router, appointments } = await openInspector();
      expect(
        queryClient.getQueryData(['appointments', 'INSPECTOR']),
      ).toBeDefined();

      await act(() => router.navigate('/'));
      await waitFor(() =>
        expect(
          queryClient.getQueryData(['appointments', 'INSPECTOR']),
        ).toBeUndefined(),
      );
      await act(() => router.navigate(INSPECTOR_PATH));

      await card('Honda Civic');
      expect(appointments.requests).toHaveLength(2);
    });

    it('offline, falha na hora em vez de ficar carregando', async () => {
      const { router } = open('/', () => HttpResponse.error());
      await present(() =>
        screen.queryByRole('heading', { level: 1, name: 'CarCheck' }),
      );
      onTestFinished(() => onlineManager.setOnline(true));
      act(() => onlineManager.setOnline(false));

      await act(() => router.navigate(INSPECTOR_PATH));

      expect(await tab(INSPECTOR_TAB)).toHaveAttribute('aria-current', 'page');
      expect(await alertBox()).toHaveTextContent(NETWORK_MESSAGE);
    });

    it('com total maior que os itens recebidos, avisa', async () => {
      open(INSPECTOR_PATH, appointmentsPage([CIVIC], 51));

      await card('Honda Civic');
      await byText(WARNING);
    });

    it('sem nenhum pedido, diz que não há pedidos para avaliar', async () => {
      open(INSPECTOR_PATH, appointmentsPage([]));

      await byText(EMPTY);
    });

    it('com erro ao carregar, "Tentar de novo" refaz a consulta', async () => {
      let calls = 0;
      const { user } = open(INSPECTOR_PATH, (): AppointmentsPage | Response => {
        calls += 1;
        return calls === 1
          ? failure(500, 'INTERNAL_ERROR')
          : appointmentsPage([CIVIC]);
      });
      expect(await tab(INSPECTOR_TAB)).toHaveAttribute('aria-current', 'page');
      expect(await alertBox()).toHaveTextContent(SERVER_MESSAGE);

      await user.click(
        await present(() =>
          screen.queryByRole('button', { name: 'Tentar de novo' }),
        ),
      );

      await card('Honda Civic');
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
  });

  describe('cartão', () => {
    it('mostra selo, dia e hora, título, comprador, vendedor e situação', async () => {
      await openInspector([ACCEPTED]);

      const civic = await card('Honda Civic');
      for (const text of [
        'Confirmado',
        'Ter 15/01 · 14:00',
        'Comprador: Maria Souza',
        'Vendedor: Carlos Vendedor',
        'Avaliação confirmada. O comprador e o vendedor levam o carro ao seu endereço no dia e horário marcados.',
      ]) {
        expect(civic.queryByText(text)).toBeInTheDocument();
      }
    });

    it('com meetingAddress, mostra o local', async () => {
      await openInspector([{ ...ACCEPTED, meetingArea: AREA }]);

      const civic = await card('Honda Civic');
      expect(civic.queryByText('Local: Rua A, 10')).toBeInTheDocument();
      expect(civic.queryByText(/Bairro da avaliação/)).not.toBeInTheDocument();
    });

    it('em Próximos sem meetingAddress, mostra o bairro', async () => {
      await openInspector([{ ...CIVIC, meetingArea: AREA }]);

      const civic = await card('Honda Civic');
      expect(
        civic.queryByText('Bairro da avaliação: Centro, Boituva - SP'),
      ).toBeInTheDocument();
    });

    it('mostra o valor pago pelo comprador no dia', async () => {
      await openInspector([CIVIC]);

      const civic = await card('Honda Civic');
      expect(
        civic.queryByText('R$ 150, pago pelo comprador no dia'),
      ).toBeInTheDocument();
    });

    it('não mostra a comissão nem o repasse', async () => {
      await openInspector([CIVIC]);

      const text = queryCard('Honda Civic')!.textContent;
      // Só o preço: comissão R$ 15 (10%) e repasse R$ 135 não aparecem.
      expect(text.match(/R\$/g)).toHaveLength(1);
      expect(text).not.toMatch(/135|10\s?%|1\.000/);
    });

    it('usa o dia, a hora e o prazo de Brasília, e não os da máquina', async () => {
      onTestFinished(() => {
        vi.unstubAllEnvs();
      });
      vi.stubEnv('TZ', 'Asia/Tokyo');

      await openInspector([
        order('Honda Civic', '2030-12-24T02:30:00.000Z', {
          expiresAt: '2030-12-21T02:00:00.000Z',
        }),
      ]);

      const civic = await card('Honda Civic');
      expect(civic.queryByText('Seg 23/12 · 23:30')).toBeInTheDocument();
      expect(
        civic.queryByText('Você tem até 20/12 às 23:00 para responder.'),
      ).toBeInTheDocument();
    });

    it('com status desconhecido, mostra "Situação não reconhecida" em Anteriores', async () => {
      // O tipo gerado do status é fechado; o cast é só no teste.
      await openInspector([
        { ...CIVIC, status: 'ON_HOLD' as never, availableActions: [] },
      ]);

      const civic = await card('Honda Civic');
      expect(civic.queryByText('Situação não reconhecida')).toBeInTheDocument();
      expect(titles('Anteriores')).toEqual(['Honda Civic']);
    });
  });

  describe('como funciona', () => {
    it('lista os cinco passos do avaliador em ordem', async () => {
      open(INSPECTOR_PATH);
      await card('Honda Civic');

      const panel = await present(() =>
        screen.queryByRole('region', { name: 'Como funciona' }),
      );
      expect(
        within(panel)
          .getAllByRole('listitem')
          .map((item) => item.textContent),
      ).toEqual([
        'O vendedor aprova o pedido primeiro.',
        'Depois, você tem até 24 h para aceitar ou recusar.',
        'Com a avaliação confirmada, o comprador e o vendedor levam o carro ao seu endereço.',
        'O comprador paga direto a você no dia.',
        'Depois da avaliação, você envia o laudo por aqui.',
      ]);
    });
  });

  describe('botões', () => {
    it('com ACCEPT, DECLINE e CANCEL, tem Aceitar e Recusar, sem Cancelar avaliação', async () => {
      await openInspector([CIVIC]);

      await buttonIn('Honda Civic', ACCEPT);
      await buttonIn('Honda Civic', DECLINE);
      expect(screen.queryByRole('button', { name: CANCEL })).toBeNull();
    });

    it('com DECLINE e CANCEL, mostra Recusar e não mostra Cancelar avaliação', async () => {
      await openInspector([
        { ...CIVIC, availableActions: ['DECLINE', 'CANCEL'] },
      ]);

      await buttonIn('Honda Civic', DECLINE);
      expect(screen.queryByRole('button', { name: CANCEL })).toBeNull();
    });

    it('com CANCEL sem DECLINE, mostra Cancelar avaliação', async () => {
      await openInspector([{ ...CIVIC, availableActions: ['CANCEL'] }]);

      await buttonIn('Honda Civic', CANCEL);
    });

    it('em AWAITING_SELLER só com CANCEL, tem só "Cancelar avaliação"', async () => {
      await openInspector([
        { ...CIVIC, status: 'AWAITING_SELLER', availableActions: ['CANCEL'] },
      ]);

      await buttonIn('Honda Civic', CANCEL);
      expect((await card('Honda Civic')).getAllByRole('button')).toHaveLength(
        1,
      );
    });

    it('com ACCEPT, tem Aceitar mesmo em outro status', async () => {
      await openInspector([
        { ...CIVIC, status: 'AWAITING_SELLER', availableActions: ['ACCEPT'] },
      ]);

      await buttonIn('Honda Civic', ACCEPT);
    });

    it('em REQUESTED sem ACCEPT, não tem Aceitar', async () => {
      await openInspector([{ ...CIVIC, availableActions: ['DECLINE'] }]);

      await buttonIn('Honda Civic', DECLINE);
      expect(
        screen.queryByRole('button', { name: ACCEPT }),
      ).not.toBeInTheDocument();
    });

    it('um valor desconhecido sozinho nas ações não mostra botão', async () => {
      await openInspector([
        {
          ...CIVIC,
          status: 'AWAITING_SELLER',
          availableActions: ['NOVA' as never],
        },
      ]);

      const civic = await card('Honda Civic');
      expect(civic.queryByRole('button')).not.toBeInTheDocument();
    });
  });

  describe('aceitar', () => {
    it('envia sem confirmação, busca a lista de novo e avisa', async () => {
      const { user, accept, appointments, list } = await openInspector();
      list(() => appointmentsPage([ACCEPTED, GOL]));

      await click(user, 'Honda Civic', ACCEPT);

      const notice = await byText(ACCEPTED_NOTICE);
      expect(notice).toHaveAttribute('role', 'status');
      expect(notice).toHaveFocus();
      expect(accept.requests).toEqual([
        { id: 'civic', body: '', authorization: `Bearer ${JOAO.token}` },
      ]);
      expect(appointments.requests).toHaveLength(2);
    });

    it('com a nova busca falhando, o cartão fica como aceito', async () => {
      const { user, list } = await openInspector();
      list(() => failure(500, 'INTERNAL_ERROR'));

      await click(user, 'Honda Civic', ACCEPT);

      await byText(ACCEPTED_NOTICE);
      const civic = await card('Honda Civic');
      expect(civic.queryByText('Confirmado')).toBeInTheDocument();
      expect(civic.queryByRole('button', { name: ACCEPT })).toBeNull();
    });

    it('durante o envio, desabilita os botões e mostra "Aceitando…"', async () => {
      const { held, release } = hold();
      const uno = order('Fiat Uno', '2030-03-01T17:00:00.000Z', {
        status: 'ACCEPTED',
        availableActions: ['CANCEL'],
      });
      const { user } = await openInspector([CIVIC, GOL, uno], {
        accept: async () => {
          await held;
          return ACCEPTED;
        },
      });

      await click(user, 'Honda Civic', ACCEPT);

      expect(await buttonIn('Honda Civic', ACCEPTING)).toBeDisabled();
      expect(await buttonIn('Honda Civic', DECLINE)).toBeDisabled();
      expect(await buttonIn('VW Gol', ACCEPT)).toBeDisabled();
      expect(await buttonIn('VW Gol', DECLINE)).toBeDisabled();
      expect(await buttonIn('Fiat Uno', CANCEL)).toBeDisabled();
      release();
      await byText(ACCEPTED_NOTICE);
      expect(await buttonIn('VW Gol', ACCEPT)).toBeEnabled();
      const gol = await card('VW Gol');
      expect(gol.queryByRole('button', { name: CANCEL })).toBeNull();
    });

    it('dois cliques antes de a tela redesenhar mandam um aceite só', async () => {
      const { accept } = await openInspector();
      const button = await buttonIn('Honda Civic', ACCEPT);

      act(() => {
        button.click();
        button.click();
      });

      await byText(ACCEPTED_NOTICE);
      expect(accept.requests).toHaveLength(1);
    });

    it('o aceite não muda o dataUpdatedAt da lista', async () => {
      const { user, queryClient, list } = await openInspector();
      const updatedAt = () =>
        queryClient.getQueryState(['appointments', 'INSPECTOR'])?.dataUpdatedAt;
      const before = updatedAt();
      // Com a busca nova falhando, só o pedido devolvido mexe no cache.
      list(() => failure(500, 'INTERNAL_ERROR'));

      await click(user, 'Honda Civic', ACCEPT);

      await byText(ACCEPTED_NOTICE);
      expect(updatedAt()).toBe(before);
    });

    it('offline, falha na hora e não aceita quando a rede volta', async () => {
      const { user, accept } = await openInspector([CIVIC], {
        accept: () => HttpResponse.error(),
      });
      onTestFinished(() => onlineManager.setOnline(true));
      act(() => onlineManager.setOnline(false));

      await click(user, 'Honda Civic', ACCEPT);

      expect(await alertBox()).toHaveTextContent(NETWORK_MESSAGE);
      act(() => onlineManager.setOnline(true));
      expect(accept.requests).toHaveLength(1);
    });

    it('a mutation sai do cache quando a tela fecha', async () => {
      const { user, router, queryClient } = await openInspector();
      await click(user, 'Honda Civic', ACCEPT);
      await byText(ACCEPTED_NOTICE);

      await act(() => router.navigate('/'));

      await waitFor(() =>
        expect(queryClient.getMutationCache().getAll()).toHaveLength(0),
      );
    });
  });

  describe('recusar', () => {
    it('pede a confirmação no cartão, com o foco em "Não, voltar"', async () => {
      const { user, decline } = await openInspector();

      await click(user, 'Honda Civic', DECLINE);

      const no = await buttonIn('Honda Civic', DECLINE_NO);
      expect(no).toHaveFocus();
      expect(no).toHaveAccessibleDescription(DECLINE_QUESTION);
      expect(
        await buttonIn('Honda Civic', DECLINE_YES),
      ).toHaveAccessibleDescription(DECLINE_QUESTION);
      const civic = await card('Honda Civic');
      expect(civic.queryByRole('button', { name: DECLINE })).toBeNull();
      expect(civic.queryByRole('button', { name: ACCEPT })).toBeNull();
      expect(civic.queryByRole('button', { name: CANCEL })).toBeNull();
      expect(decline.requests).toHaveLength(0);
    });

    it('"Não, voltar" desfaz e devolve o foco a "Recusar"', async () => {
      const { user, decline } = await openInspector();
      await click(user, 'Honda Civic', DECLINE);

      await click(user, 'Honda Civic', DECLINE_NO);

      expect(await buttonIn('Honda Civic', DECLINE)).toHaveFocus();
      expect(screen.queryByText(DECLINE_QUESTION)).toBeNull();
      expect(decline.requests).toHaveLength(0);
    });

    it('"Sim, recusar" envia, busca a lista de novo e avisa', async () => {
      const { user, decline, appointments, list } = await openInspector();
      list(() => appointmentsPage([DECLINED, GOL]));

      await confirmDecline(user);

      const notice = await byText(DECLINED_NOTICE);
      expect(notice).toHaveAttribute('role', 'status');
      expect(notice).toHaveFocus();
      expect(decline.requests).toEqual([
        { id: 'civic', body: '', authorization: `Bearer ${JOAO.token}` },
      ]);
      expect(appointments.requests).toHaveLength(2);
      expect(titles('Anteriores')).toEqual(['Honda Civic']);
    });

    it('só uma confirmação aberta por vez, entre recusar e cancelar', async () => {
      const { user } = await openInspector([
        CIVIC,
        { ...GOL, status: 'ACCEPTED', availableActions: ['CANCEL'] },
      ]);
      await click(user, 'Honda Civic', DECLINE);

      await click(user, 'VW Gol', CANCEL);

      await byText(CANCEL_QUESTION);
      expect(screen.queryByText(DECLINE_QUESTION)).toBeNull();
      await buttonIn('Honda Civic', DECLINE);
    });

    it('dois cliques antes de a tela redesenhar mandam uma recusa só', async () => {
      const { user, decline } = await openInspector();
      await click(user, 'Honda Civic', DECLINE);
      const yes = await buttonIn('Honda Civic', DECLINE_YES);

      act(() => {
        yes.click();
        yes.click();
      });

      await byText(DECLINED_NOTICE);
      expect(decline.requests).toHaveLength(1);
    });
  });

  describe('cancelar avaliação', () => {
    it('pede a confirmação no cartão, com o foco em "Não, manter"', async () => {
      const { user, cancel } = await openInspector([ACCEPTED]);

      await click(user, 'Honda Civic', CANCEL);

      const no = await buttonIn('Honda Civic', CANCEL_NO);
      expect(no).toHaveFocus();
      expect(no).toHaveAccessibleDescription(CANCEL_QUESTION);
      await buttonIn('Honda Civic', CANCEL_YES);
      expect(cancel.requests).toHaveLength(0);
    });

    it('"Não, manter" desfaz e devolve o foco a "Cancelar avaliação"', async () => {
      const { user, cancel } = await openInspector([ACCEPTED]);
      await click(user, 'Honda Civic', CANCEL);

      await click(user, 'Honda Civic', CANCEL_NO);

      expect(await buttonIn('Honda Civic', CANCEL)).toHaveFocus();
      expect(cancel.requests).toHaveLength(0);
    });

    it('"Sim, cancelar" envia e avisa "Avaliação cancelada."', async () => {
      const { user, cancel, list } = await openInspector([ACCEPTED]);
      list(() => appointmentsPage([CANCELLED]));

      await click(user, 'Honda Civic', CANCEL);
      await click(user, 'Honda Civic', CANCEL_YES);

      expect(await byText('Avaliação cancelada.')).toHaveFocus();
      expect(cancel.requests).toEqual([
        { id: 'civic', body: '', authorization: `Bearer ${JOAO.token}` },
      ]);
    });
  });

  describe('erros', () => {
    it.each([
      [409, 'INVALID_STATE'],
      [409, 'APPOINTMENT_EXPIRED'],
      [409, 'STATE_CHANGED'],
      [404, 'APPOINTMENT_NOT_FOUND'],
    ] as const)(
      'com %s %s, só mostra o erro depois de a lista chegar de novo',
      async (status, code) => {
        const { held, release } = hold();
        const { user, appointments, list } = await openInspector([CIVIC, GOL], {
          accept: () => failure(status, code),
        });
        list(async () => {
          await held;
          return appointmentsPage([CIVIC, GOL]);
        });

        await click(user, 'Honda Civic', ACCEPT);

        await waitFor(() => expect(appointments.requests).toHaveLength(2));
        expect(screen.queryByRole('alert')).toBeNull();
        expect(await buttonIn('Honda Civic', ACCEPTING)).toBeDisabled();
        release();
        const alert = await alertBox();
        expect(alert).toHaveTextContent(STILL_AVAILABLE);
        expect(alert).toHaveFocus();
        expect(queryCard('Honda Civic')).toContainElement(alert);
        expect(await buttonIn('Honda Civic', ACCEPT)).toBeEnabled();
      },
    );

    it('se o pedido volta sem DECLINE, diz que não dá mais recusar', async () => {
      const { user, list } = await openInspector([CIVIC, GOL], {
        decline: () => failure(409, 'INVALID_STATE'),
      });
      list(() => appointmentsPage([ACCEPTED, GOL]));

      await confirmDecline(user);

      const alert = await alertBox();
      expect(alert).toHaveTextContent(
        'Este pedido mudou e não pode mais ser recusado. A lista foi atualizada.',
      );
      expect(queryCard('Honda Civic')).toContainElement(alert);
    });

    it('se o pedido sai da lista, o erro aparece no topo, com o foco', async () => {
      const { user, list } = await openInspector([CIVIC, GOL], {
        accept: () => failure(404, 'APPOINTMENT_NOT_FOUND'),
      });
      list(() => appointmentsPage([GOL]));

      await click(user, 'Honda Civic', ACCEPT);

      const alert = await alertBox();
      expect(alert).toHaveTextContent(
        'Não encontramos este pedido. A lista foi atualizada.',
      );
      expect(alert).toHaveFocus();
      expect(alert.closest('article')).toBeNull();
    });

    it.each([
      [
        'SLOT_UNAVAILABLE',
        'Você já tem uma avaliação confirmada neste horário.',
      ],
      [
        'INSPECTOR_NOT_VERIFIED',
        'Seu perfil precisa estar verificado para aceitar pedidos.',
      ],
      [
        'TRANSACTION_CONFLICT',
        'Não foi possível aceitar agora. Tente de novo em instantes.',
      ],
    ] as const)(
      'ao aceitar com %s, mostra a mensagem própria no cartão sem buscar a lista',
      async (code, message) => {
        const { user, appointments } = await openInspector([CIVIC, GOL], {
          accept: () => failure(409, code),
        });

        await click(user, 'Honda Civic', ACCEPT);

        const alert = await alertBox();
        expect(alert).toHaveTextContent(message);
        expect(alert).toHaveFocus();
        expect(queryCard('Honda Civic')).toContainElement(alert);
        expect(await buttonIn('Honda Civic', ACCEPT)).toBeEnabled();
        expect(appointments.requests).toHaveLength(1);
      },
    );

    it.each([
      ['403', () => failure(403, 'FORBIDDEN'), ACCEPT_GENERIC],
      ['rede caindo', () => HttpResponse.error(), NETWORK_MESSAGE],
      [
        '429',
        () => failure(429, 'TOO_MANY_REQUESTS'),
        TOO_MANY_ATTEMPTS_MESSAGE,
      ],
      ['500', () => failure(500, 'INTERNAL_ERROR'), SERVER_MESSAGE],
      ['code novo', () => failure(409, 'NOVO' as never), ACCEPT_GENERIC],
    ])(
      'ao aceitar com %s, mostra o erro no cartão sem buscar a lista',
      async (_, respond, message) => {
        const { user, appointments } = await openInspector([CIVIC, GOL], {
          accept: respond,
        });

        await click(user, 'Honda Civic', ACCEPT);

        const alert = await alertBox();
        expect(alert).toHaveTextContent(message);
        expect(queryCard('Honda Civic')).toContainElement(alert);
        expect(appointments.requests).toHaveLength(1);
      },
    );

    it.each([
      ['recusar', CIVIC, DECLINE, DECLINE_YES],
      ['cancelar', ACCEPTED, CANCEL, CANCEL_YES],
    ])(
      'ao %s com 500, mostra o erro no cartão sem buscar a lista',
      async (_, item, ask, yes) => {
        const respond = () => failure(500, 'INTERNAL_ERROR');
        const { user, appointments } = await openInspector([item], {
          decline: respond,
          cancel: respond,
        });

        await click(user, 'Honda Civic', ask);
        await click(user, 'Honda Civic', yes);

        expect(await alertBox()).toHaveTextContent(SERVER_MESSAGE);
        expect(await buttonIn('Honda Civic', ask)).toBeEnabled();
        expect(appointments.requests).toHaveLength(1);
      },
    );

    it('trocar de aba descarta a confirmação e os avisos', async () => {
      const { user } = await openInspector();
      const leaveAndReturn = async () => {
        await user.click(await tab(BUYER_TAB));
        await byText(BUYER_SUBTITLE);
        await user.click(await tab(INSPECTOR_TAB));
        await card('Honda Civic');
      };
      await click(user, 'Honda Civic', DECLINE);
      await byText(DECLINE_QUESTION);

      await leaveAndReturn();

      expect(screen.queryByText(DECLINE_QUESTION)).toBeNull();
      await confirmDecline(user);
      await byText(DECLINED_NOTICE);
      await leaveAndReturn();
      expect(screen.queryByText(DECLINED_NOTICE)).toBeNull();
    });

    it('o aviso some ao clicar numa ação de outro cartão', async () => {
      const { user, list } = await openInspector();
      list(() => appointmentsPage([DECLINED, GOL]));
      await confirmDecline(user);
      await byText(DECLINED_NOTICE);

      await click(user, 'VW Gol', DECLINE);

      expect(screen.queryByText(DECLINED_NOTICE)).toBeNull();
    });
  });
});
