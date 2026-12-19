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
  MARIA,
  respondAppointments,
  respondMe,
  respondSellerAction,
  sellerAppointment,
  type AppointmentsPage,
  type SellerAppointment,
} from '../test/api';
import { renderApp } from '../test/renderApp';
import { server } from '../test/server';

const PATH = '/agendamentos';
const SELLER_PATH = '/agendamentos?visao=vendedor';

const BUYER_TAB = 'Meus pedidos';
const SELLER_TAB = 'Pedidos nos meus anúncios';
const BUYER_SUBTITLE =
  'Seus pedidos de avaliação, dos próximos aos anteriores.';
const SELLER_SUBTITLE =
  'Pedidos de avaliação nos seus anúncios, dos próximos aos anteriores.';
const EMPTY = 'Nenhum pedido de avaliação nos seus anúncios ainda.';
const WARNING = 'Mostrando os 50 pedidos mais recentes.';
const AREA = { neighborhood: 'Centro', city: 'Boituva', state: 'SP' } as const;

const APPROVE = 'Aprovar';
const DECLINE = 'Recusar';
const CANCEL = 'Cancelar avaliação';
const DECLINE_QUESTION = 'Quer mesmo recusar este pedido?';
const DECLINE_NO = 'Não, voltar';
const DECLINE_YES = 'Sim, recusar';
const CANCEL_QUESTION = 'Quer mesmo cancelar esta avaliação?';
const CANCEL_NO = 'Não, manter';
const CANCEL_YES = 'Sim, cancelar';
const APPROVING = 'Aprovando…';
const DECLINING = 'Recusando…';
const DECLINED_NOTICE = 'Pedido recusado.';
const APPROVED_NOTICE =
  'Pedido aprovado. Agora o avaliador tem até 18/01 às 09:00 para responder.';
const STILL_AVAILABLE =
  'Este pedido mudou. A lista foi atualizada; confira e tente de novo.';

function order(
  title: string,
  startsAt: string,
  overrides: Partial<SellerAppointment> = {},
): SellerAppointment {
  return sellerAppointment({
    id: title,
    listing: { id: 'l', title, city: 'Boituva', state: 'SP' },
    startsAt,
    endsAt: new Date(Date.parse(startsAt) + 3_600_000).toISOString(),
    ...overrides,
  });
}

const CIVIC = order('Honda Civic', '2030-01-15T17:00:00.000Z', { id: 'civic' });
const GOL = order('VW Gol', '2030-02-01T17:00:00.000Z', { id: 'gol' });

const APPROVED: SellerAppointment = {
  ...CIVIC,
  status: 'REQUESTED',
  expiresAt: '2030-01-18T12:00:00.000Z',
  availableActions: ['CANCEL'],
};
const DECLINED: SellerAppointment = {
  ...CIVIC,
  status: 'DECLINED',
  endedBy: 'SELLER',
  availableActions: [],
};
const CONFIRMED: SellerAppointment = {
  ...CIVIC,
  status: 'ACCEPTED',
  expiresAt: null,
  availableActions: ['CANCEL'],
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
  return within(screen.getByRole('region', { name: section }))
    .getAllByRole('heading', { level: 3 })
    .map((heading) => heading.textContent);
}

type ListAnswer = () => AppointmentsPage | Response | Promise<AppointmentsPage>;

function serve(respond: Parameters<typeof respondAppointments>[0]) {
  const appointments = respondAppointments(respond);
  server.use(respondMe(MARIA.user).handler, appointments.handler);
  return appointments;
}

function open(
  path: string,
  respond: Parameters<typeof respondAppointments>[0] = appointmentsPage([
    CIVIC,
  ]),
) {
  const appointments = serve(respond);
  return { ...renderApp(path), appointments };
}

/**
 * A aba do vendedor com o Civic e o Gol aguardando resposta (ou os itens
 * dados). `list` troca o que o GET devolve a partir da próxima busca.
 */
async function openSeller(
  items: SellerAppointment[] = [CIVIC, GOL],
  posts: {
    accept?: Parameters<typeof respondSellerAction>[1];
    decline?: Parameters<typeof respondSellerAction>[1];
    cancel?: Parameters<typeof respondSellerAction>[1];
  } = {},
) {
  const accept = respondSellerAction('seller-accept', posts.accept ?? APPROVED);
  const decline = respondSellerAction(
    'seller-decline',
    posts.decline ?? DECLINED,
  );
  const cancel = respondSellerAction('cancel', posts.cancel ?? DECLINED);
  server.use(accept.handler, decline.handler, cancel.handler);
  let answer: ListAnswer = () => appointmentsPage(items);
  const page = open(SELLER_PATH, () => answer());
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

describe('tela Meus agendamentos: vendedor', () => {
  beforeEach(() => {
    tokenStore.clear();
    tokenStore.set(MARIA.token);
  });

  afterEach(() => {
    tokenStore.clear();
  });

  describe('abas', () => {
    const request = (as: string) => ({
      as,
      page: '1',
      limit: '50',
      status: null,
      authorization: `Bearer ${MARIA.token}`,
    });

    it('sem visao, marca "Meus pedidos" e só consulta como comprador', async () => {
      const { appointments } = open(PATH);

      expect(await tab(BUYER_TAB)).toHaveAttribute('aria-current', 'page');
      expect(await tab(SELLER_TAB)).not.toHaveAttribute('aria-current');
      await waitFor(() =>
        expect(appointments.requests).toEqual([request('BUYER')]),
      );
    });

    it('com visao=vendedor, marca a aba do vendedor e só consulta como vendedor', async () => {
      const { appointments } = open(SELLER_PATH);

      expect(await tab(SELLER_TAB)).toHaveAttribute('aria-current', 'page');
      expect(await tab(BUYER_TAB)).not.toHaveAttribute('aria-current');
      await byText(SELLER_SUBTITLE);
      await card('Honda Civic');
      expect(appointments.requests).toEqual([request('SELLER')]);
    });

    it('com visao=comprador, mostra a aba do comprador', async () => {
      const { appointments } = open(`${PATH}?visao=comprador`);

      expect(await tab(BUYER_TAB)).toHaveAttribute('aria-current', 'page');
      await byText(BUYER_SUBTITLE);
      await waitFor(() =>
        expect(appointments.requests).toEqual([request('BUYER')]),
      );
    });

    it('com visao desconhecida, vale a do comprador', async () => {
      const { appointments, currentPath } = open(`${PATH}?visao=admin`);

      expect(await tab(BUYER_TAB)).toHaveAttribute('aria-current', 'page');
      await waitFor(() =>
        expect(appointments.requests).toEqual([request('BUYER')]),
      );
      expect(currentPath()).toBe(`${PATH}?visao=admin`);
    });

    it('clicar na aba muda a URL e a consulta', async () => {
      const { appointments, user, currentPath } = open(PATH);

      await user.click(await tab(SELLER_TAB));

      await card('Honda Civic');
      expect(currentPath()).toBe(SELLER_PATH);
      await user.click(await tab(BUYER_TAB));
      expect(currentPath()).toBe(`${PATH}?visao=comprador`);
      await waitFor(() =>
        expect(appointments.requests.map((r) => r.as)).toEqual([
          'BUYER',
          'SELLER',
          'BUYER',
        ]),
      );
    });
  });

  describe('lista', () => {
    it('descarta o item de outro papel', async () => {
      open(
        SELLER_PATH,
        appointmentsPage([CIVIC, buyerAppointment({ id: 'x' })]),
      );

      await card('Honda Civic');
      expect(
        screen.queryByRole('heading', { name: 'Honda Civic EXL 2.0' }),
      ).not.toBeInTheDocument();
    });

    it('separa em Próximos (mais cedo primeiro) e Anteriores (mais tarde primeiro)', async () => {
      await openSeller([
        order('Próximo 2', '2030-03-01T12:00:00.000Z'),
        order('Anterior 2', '2020-01-01T12:00:00.000Z'),
        order('Próximo 1', '2030-02-01T12:00:00.000Z'),
        order('Anterior 1', '2020-05-01T12:00:00.000Z'),
      ]);

      expect(titles('Próximos')).toEqual(['Próximo 1', 'Próximo 2']);
      expect(titles('Anteriores')).toEqual(['Anterior 1', 'Anterior 2']);
    });

    it('não guarda os pedidos em cache e busca de novo a cada visita', async () => {
      const { queryClient, router, appointments } = await openSeller();
      expect(
        queryClient.getQueryData(['appointments', 'SELLER']),
      ).toBeDefined();

      await act(() => router.navigate('/'));
      await waitFor(() =>
        expect(
          queryClient.getQueryData(['appointments', 'SELLER']),
        ).toBeUndefined(),
      );
      await act(() => router.navigate(SELLER_PATH));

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

      await act(() => router.navigate(SELLER_PATH));

      expect(await tab(SELLER_TAB)).toHaveAttribute('aria-current', 'page');
      expect(await alertBox()).toHaveTextContent(NETWORK_MESSAGE);
    });

    it('com total maior que os itens recebidos, avisa', async () => {
      open(SELLER_PATH, appointmentsPage([CIVIC], 51));

      await card('Honda Civic');
      await byText(WARNING);
    });

    it('sem nenhum pedido, diz que não há pedidos nos anúncios', async () => {
      open(SELLER_PATH, appointmentsPage([]));

      await byText(EMPTY);
      expect(
        screen.queryByRole('link', { name: 'Ver anúncios' }),
      ).not.toBeInTheDocument();
    });

    it('com erro ao carregar, "Tentar de novo" refaz a consulta', async () => {
      let calls = 0;
      const { user } = open(SELLER_PATH, (): AppointmentsPage | Response => {
        calls += 1;
        return calls === 1
          ? failure(500, 'INTERNAL_ERROR')
          : appointmentsPage([CIVIC]);
      });
      expect(await tab(SELLER_TAB)).toHaveAttribute('aria-current', 'page');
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
    it('mostra selo, dia e hora, título, avaliador, comprador e situação, sem valor', async () => {
      await openSeller([
        { ...CONFIRMED, availableActions: [], meetingAddress: 'Rua A, 10' },
      ]);

      const civic = await card('Honda Civic');
      for (const text of [
        'Confirmado',
        'Ter 15/01 · 14:00',
        'Avaliador: Ana Lima',
        'Comprador: Maria Souza',
        'Avaliação confirmada. Leve o carro ao endereço abaixo no dia e horário marcados e acompanhe a avaliação.',
      ]) {
        expect(civic.queryByText(text)).toBeInTheDocument();
      }
      expect(civic.queryByText(/R\$/)).not.toBeInTheDocument();
      expect(civic.queryByRole('button')).not.toBeInTheDocument();
    });

    it('com meetingAddress, mostra o local', async () => {
      await openSeller([
        { ...CONFIRMED, meetingAddress: 'Rua A, 10', meetingArea: AREA },
      ]);

      const civic = await card('Honda Civic');
      expect(civic.queryByText('Local: Rua A, 10')).toBeInTheDocument();
      expect(civic.queryByText(/Bairro da avaliação/)).not.toBeInTheDocument();
    });

    it('em Próximos sem meetingAddress, mostra o bairro', async () => {
      await openSeller([{ ...CIVIC, meetingArea: AREA }]);

      const civic = await card('Honda Civic');
      expect(
        civic.queryByText('Bairro da avaliação: Centro, Boituva - SP'),
      ).toBeInTheDocument();
    });

    it('em Anteriores sem meetingAddress, não mostra o bairro', async () => {
      await openSeller([{ ...DECLINED, meetingArea: AREA }]);

      const civic = await card('Honda Civic');
      expect(civic.queryByText(/Bairro da avaliação/)).not.toBeInTheDocument();
    });

    it('usa o dia, a hora e o prazo de Brasília, e não os da máquina', async () => {
      onTestFinished(() => {
        vi.unstubAllEnvs();
      });
      vi.stubEnv('TZ', 'Asia/Tokyo');

      await openSeller([
        order('Honda Civic', '2030-12-24T02:30:00.000Z', {
          expiresAt: '2030-12-21T02:00:00.000Z',
        }),
      ]);

      const civic = await card('Honda Civic');
      expect(civic.queryByText('Seg 23/12 · 23:30')).toBeInTheDocument();
      expect(
        civic.queryByText(
          'Você tem até 20/12 às 23:00 para aprovar ou recusar.',
        ),
      ).toBeInTheDocument();
    });
  });

  describe('status que o front não conhece', () => {
    it('mostra o cartão em Anteriores com "Situação não reconhecida"', async () => {
      // O tipo gerado do status é fechado; o cast é só no teste.
      await openSeller([
        { ...CIVIC, status: 'ON_HOLD' as never, availableActions: [] },
      ]);

      const civic = await card('Honda Civic');
      expect(civic.queryByText('Situação não reconhecida')).toBeInTheDocument();
      expect(titles('Anteriores')).toEqual(['Honda Civic']);
    });
  });

  describe('como funciona', () => {
    it('lista os quatro passos do vendedor em ordem', async () => {
      open(SELLER_PATH);

      const panel = await present(() =>
        screen.queryByRole('region', { name: 'Como funciona' }),
      );
      expect(
        within(panel)
          .getAllByRole('listitem')
          .map((item) => item.textContent),
      ).toEqual([
        'Você aprova ou recusa o pedido em até 24 h.',
        'Depois, o avaliador tem até 24 h para confirmar.',
        'Com a avaliação confirmada, você leva o carro ao endereço do avaliador no dia e horário marcados e acompanha a avaliação.',
        'O pagamento é feito pelo comprador direto ao avaliador.',
      ]);
    });
  });

  describe('botões', () => {
    it('com SELLER_ACCEPT e SELLER_DECLINE, tem Aprovar e Recusar', async () => {
      await openSeller([CIVIC]);

      await buttonIn('Honda Civic', APPROVE);
      await buttonIn('Honda Civic', DECLINE);
      expect(
        screen.queryByRole('button', { name: CANCEL }),
      ).not.toBeInTheDocument();
    });

    it('em AWAITING_SELLER sem SELLER_ACCEPT, não tem Aprovar', async () => {
      await openSeller([{ ...CIVIC, availableActions: ['SELLER_DECLINE'] }]);

      await buttonIn('Honda Civic', DECLINE);
      expect(
        screen.queryByRole('button', { name: APPROVE }),
      ).not.toBeInTheDocument();
    });

    it('com SELLER_ACCEPT, tem Aprovar mesmo em outro status', async () => {
      await openSeller([
        { ...CIVIC, status: 'REQUESTED', availableActions: ['SELLER_ACCEPT'] },
      ]);

      await buttonIn('Honda Civic', APPROVE);
    });

    it('com CANCEL, tem só "Cancelar avaliação"', async () => {
      await openSeller([CONFIRMED]);

      await buttonIn('Honda Civic', CANCEL);
      expect((await card('Honda Civic')).getAllByRole('button')).toHaveLength(
        1,
      );
    });

    it('um valor desconhecido sozinho nas ações não mostra botão', async () => {
      await openSeller([{ ...CIVIC, availableActions: ['NOVA' as never] }]);

      const civic = await card('Honda Civic');
      expect(civic.queryByRole('button')).not.toBeInTheDocument();
    });
  });

  describe('recusar', () => {
    it('pede a confirmação no cartão, com o foco em "Não, voltar"', async () => {
      const { user, decline } = await openSeller();

      await click(user, 'Honda Civic', DECLINE);

      const no = await buttonIn('Honda Civic', DECLINE_NO);
      expect(no).toHaveFocus();
      expect(no).toHaveAccessibleDescription(DECLINE_QUESTION);
      expect(
        await buttonIn('Honda Civic', DECLINE_YES),
      ).toHaveAccessibleDescription(DECLINE_QUESTION);
      const civic = await card('Honda Civic');
      expect(civic.queryByRole('button', { name: DECLINE })).toBeNull();
      expect(civic.queryByRole('button', { name: APPROVE })).toBeNull();
      expect(decline.requests).toHaveLength(0);
    });

    it('"Não, voltar" desfaz e devolve o foco a "Recusar"', async () => {
      const { user, decline } = await openSeller();
      await click(user, 'Honda Civic', DECLINE);

      await click(user, 'Honda Civic', DECLINE_NO);

      expect(await buttonIn('Honda Civic', DECLINE)).toHaveFocus();
      expect(screen.queryByText(DECLINE_QUESTION)).toBeNull();
      expect(decline.requests).toHaveLength(0);
    });

    it('"Sim, recusar" envia, busca a lista de novo e avisa', async () => {
      const { user, decline, appointments, list } = await openSeller();
      list(() => appointmentsPage([DECLINED, GOL]));

      await confirmDecline(user);

      const notice = await byText(DECLINED_NOTICE);
      expect(notice).toHaveAttribute('role', 'status');
      expect(notice).toHaveFocus();
      expect(decline.requests).toEqual([
        { id: 'civic', body: '', authorization: `Bearer ${MARIA.token}` },
      ]);
      expect(appointments.requests).toHaveLength(2);
      expect(titles('Anteriores')).toEqual(['Honda Civic']);
      const civic = await card('Honda Civic');
      expect(civic.queryByText('Você recusou o pedido.')).toBeInTheDocument();
      expect(civic.queryByRole('button')).toBeNull();
    });

    it('só uma confirmação aberta por vez, entre recusar e cancelar', async () => {
      const { user } = await openSeller([
        CIVIC,
        { ...GOL, status: 'ACCEPTED', availableActions: ['CANCEL'] },
      ]);
      await click(user, 'Honda Civic', DECLINE);

      await click(user, 'VW Gol', CANCEL);

      await byText(CANCEL_QUESTION);
      expect(screen.queryByText(DECLINE_QUESTION)).toBeNull();
      await buttonIn('Honda Civic', DECLINE);
    });
  });

  describe('aprovar', () => {
    it('envia sem confirmação e avisa o prazo do avaliador', async () => {
      const { user, accept, appointments, list } = await openSeller();
      list(() => appointmentsPage([APPROVED, GOL]));

      await click(user, 'Honda Civic', APPROVE);

      const notice = await byText(APPROVED_NOTICE);
      expect(notice).toHaveAttribute('role', 'status');
      expect(notice).toHaveFocus();
      expect(accept.requests).toEqual([
        { id: 'civic', body: '', authorization: `Bearer ${MARIA.token}` },
      ]);
      expect(appointments.requests).toHaveLength(2);
      const civic = await card('Honda Civic');
      expect(civic.queryByText('Aguardando o avaliador')).toBeInTheDocument();
    });

    it('sem expiresAt na resposta, avisa só "Pedido aprovado."', async () => {
      const { user } = await openSeller([CIVIC], {
        accept: { ...APPROVED, expiresAt: null },
      });

      await click(user, 'Honda Civic', APPROVE);

      expect((await byText('Pedido aprovado.')).textContent).toBe(
        'Pedido aprovado.',
      );
    });

    it('com a nova busca falhando, o cartão fica como aprovado', async () => {
      const { user, list } = await openSeller();
      list(() => failure(500, 'INTERNAL_ERROR'));

      await click(user, 'Honda Civic', APPROVE);

      await byText(APPROVED_NOTICE);
      const civic = await card('Honda Civic');
      expect(civic.queryByText('Aguardando o avaliador')).toBeInTheDocument();
      expect(civic.queryByRole('button', { name: APPROVE })).toBeNull();
    });

    it('durante o envio, desabilita os botões e mostra "Aprovando…"', async () => {
      const { held, release } = hold();
      const { user } = await openSeller([CIVIC, GOL], {
        accept: async () => {
          await held;
          return APPROVED;
        },
      });

      await click(user, 'Honda Civic', APPROVE);

      expect(await buttonIn('Honda Civic', APPROVING)).toBeDisabled();
      expect(await buttonIn('Honda Civic', DECLINE)).toBeDisabled();
      expect(await buttonIn('VW Gol', APPROVE)).toBeDisabled();
      expect(await buttonIn('VW Gol', DECLINE)).toBeDisabled();
      release();
      await byText(APPROVED_NOTICE);
      expect(await buttonIn('VW Gol', APPROVE)).toBeEnabled();
    });

    it('durante a recusa, desabilita os botões e mostra "Recusando…"', async () => {
      const { held, release } = hold();
      const { user } = await openSeller([CIVIC, GOL], {
        decline: async () => {
          await held;
          return DECLINED;
        },
      });

      await confirmDecline(user);

      expect(await buttonIn('Honda Civic', DECLINING)).toBeDisabled();
      expect(await buttonIn('Honda Civic', DECLINE_NO)).toBeDisabled();
      expect(await buttonIn('VW Gol', APPROVE)).toBeDisabled();
      expect(await buttonIn('VW Gol', DECLINE)).toBeDisabled();
      release();
      await byText(DECLINED_NOTICE);
    });

    it('dois cliques antes de a tela redesenhar mandam uma aprovação só', async () => {
      const { accept } = await openSeller();
      const approve = await buttonIn('Honda Civic', APPROVE);

      act(() => {
        approve.click();
        approve.click();
      });

      await byText(APPROVED_NOTICE);
      expect(accept.requests).toHaveLength(1);
    });

    it('dois cliques antes de a tela redesenhar mandam uma recusa só', async () => {
      const { user, decline } = await openSeller();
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
    const CANCELLED: SellerAppointment = {
      ...CIVIC,
      status: 'CANCELLED',
      endedBy: 'SELLER',
      availableActions: [],
    };

    it('pede a confirmação no cartão, com o foco em "Não, manter"', async () => {
      const { user, cancel } = await openSeller([CONFIRMED]);

      await click(user, 'Honda Civic', CANCEL);

      const no = await buttonIn('Honda Civic', CANCEL_NO);
      expect(no).toHaveFocus();
      expect(no).toHaveAccessibleDescription(CANCEL_QUESTION);
      await buttonIn('Honda Civic', CANCEL_YES);
      expect(cancel.requests).toHaveLength(0);
    });

    it('"Sim, cancelar" envia e avisa "Avaliação cancelada."', async () => {
      const { user, cancel, list } = await openSeller([CONFIRMED], {
        cancel: CANCELLED,
      });
      list(() => appointmentsPage([CANCELLED]));

      await click(user, 'Honda Civic', CANCEL);
      await click(user, 'Honda Civic', CANCEL_YES);

      expect(await byText('Avaliação cancelada.')).toHaveFocus();
      expect(cancel.requests).toHaveLength(1);
      const civic = await card('Honda Civic');
      expect(
        civic.queryByText('Você cancelou a avaliação.'),
      ).toBeInTheDocument();
    });

    it('"Não, manter" desfaz e devolve o foco a "Cancelar avaliação"', async () => {
      const { user, cancel } = await openSeller([CONFIRMED]);
      await click(user, 'Honda Civic', CANCEL);

      await click(user, 'Honda Civic', CANCEL_NO);

      expect(await buttonIn('Honda Civic', CANCEL)).toHaveFocus();
      expect(cancel.requests).toHaveLength(0);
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
        const { user, appointments, list } = await openSeller([CIVIC, GOL], {
          accept: () => failure(status, code),
        });
        list(async () => {
          await held;
          return appointmentsPage([CIVIC, GOL]);
        });

        await click(user, 'Honda Civic', APPROVE);

        await waitFor(() => expect(appointments.requests).toHaveLength(2));
        expect(screen.queryByRole('alert')).toBeNull();
        expect(await buttonIn('Honda Civic', APPROVING)).toBeDisabled();
        release();
        const alert = await alertBox();
        expect(alert).toHaveTextContent(STILL_AVAILABLE);
        expect(alert).toHaveFocus();
        expect(queryCard('Honda Civic')).toContainElement(alert);
        expect(await buttonIn('Honda Civic', APPROVE)).toBeEnabled();
      },
    );

    it('se o pedido volta sem SELLER_DECLINE, diz que não dá mais recusar', async () => {
      const { user, list } = await openSeller([CIVIC, GOL], {
        decline: () => failure(409, 'INVALID_STATE'),
      });
      list(() => appointmentsPage([APPROVED, GOL]));

      await confirmDecline(user);

      const alert = await alertBox();
      expect(alert).toHaveTextContent(
        'Este pedido mudou e não pode mais ser recusado. A lista foi atualizada.',
      );
      expect(queryCard('Honda Civic')).toContainElement(alert);
    });

    it('se o pedido sai da lista, o erro aparece no topo, com o foco', async () => {
      const { user, list } = await openSeller([CIVIC, GOL], {
        accept: () => failure(404, 'APPOINTMENT_NOT_FOUND'),
      });
      list(() => appointmentsPage([GOL]));

      await click(user, 'Honda Civic', APPROVE);

      const alert = await alertBox();
      expect(alert).toHaveTextContent(
        'Não encontramos este pedido. A lista foi atualizada.',
      );
      expect(alert).toHaveFocus();
      expect(alert.closest('article')).toBeNull();
    });

    it.each([
      ['rede caindo', () => HttpResponse.error(), NETWORK_MESSAGE],
      [
        '429',
        () => failure(429, 'TOO_MANY_REQUESTS'),
        TOO_MANY_ATTEMPTS_MESSAGE,
      ],
      ['500', () => failure(500, 'INTERNAL_ERROR'), SERVER_MESSAGE],
    ])(
      'ao aprovar com %s, mostra o erro no cartão sem buscar a lista',
      async (_, respond, message) => {
        const { user, appointments } = await openSeller([CIVIC, GOL], {
          accept: respond,
        });

        await click(user, 'Honda Civic', APPROVE);

        const alert = await alertBox();
        expect(alert).toHaveTextContent(message);
        expect(alert).toHaveFocus();
        expect(queryCard('Honda Civic')).toContainElement(alert);
        expect(await buttonIn('Honda Civic', APPROVE)).toBeEnabled();
        expect(appointments.requests).toHaveLength(1);
      },
    );

    it.each([
      ['recusar', CIVIC, DECLINE, DECLINE_YES],
      ['cancelar', CONFIRMED, CANCEL, CANCEL_YES],
    ])(
      'ao %s com 500, mostra o erro no cartão sem buscar a lista',
      async (_, item, ask, yes) => {
        const respond = () => failure(500, 'INTERNAL_ERROR');
        const { user, appointments } = await openSeller([item], {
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

    it('com 409 de code novo, mostra o erro genérico sem buscar a lista', async () => {
      const { user, appointments } = await openSeller([CIVIC, GOL], {
        accept: () => failure(409, 'NOVO' as never),
      });

      await click(user, 'Honda Civic', APPROVE);

      const alert = await alertBox();
      expect(alert).toHaveTextContent(
        'Não foi possível aprovar o pedido. Tente de novo.',
      );
      expect(queryCard('Honda Civic')).toContainElement(alert);
      expect(appointments.requests).toHaveLength(1);
    });

    it('trocar de aba descarta a confirmação e os avisos', async () => {
      const { user } = await openSeller();
      const leaveAndReturn = async () => {
        await user.click(await tab(BUYER_TAB));
        await byText(BUYER_SUBTITLE);
        await user.click(await tab(SELLER_TAB));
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

    it('a aprovação não muda o dataUpdatedAt da lista', async () => {
      const { user, queryClient, list } = await openSeller();
      const updatedAt = () =>
        queryClient.getQueryState(['appointments', 'SELLER'])?.dataUpdatedAt;
      const before = updatedAt();
      // Com a busca nova falhando, só o pedido devolvido mexe no cache.
      list(() => failure(500, 'INTERNAL_ERROR'));

      await click(user, 'Honda Civic', APPROVE);

      await byText(APPROVED_NOTICE);
      const civic = await card('Honda Civic');
      expect(civic.queryByText('Aguardando o avaliador')).toBeInTheDocument();
      expect(updatedAt()).toBe(before);
    });

    it('offline, falha na hora e não aprova quando a rede volta', async () => {
      const { user, accept } = await openSeller([CIVIC], {
        accept: () => HttpResponse.error(),
      });
      onTestFinished(() => onlineManager.setOnline(true));
      act(() => onlineManager.setOnline(false));

      await click(user, 'Honda Civic', APPROVE);

      expect(await alertBox()).toHaveTextContent(NETWORK_MESSAGE);
      act(() => onlineManager.setOnline(true));
      expect(accept.requests).toHaveLength(1);
    });

    it('a mutation sai do cache quando a tela fecha', async () => {
      const { user, router, queryClient } = await openSeller();
      await click(user, 'Honda Civic', APPROVE);
      await byText(APPROVED_NOTICE);

      await act(() => router.navigate('/'));

      await waitFor(() =>
        expect(queryClient.getMutationCache().getAll()).toHaveLength(0),
      );
    });

    it('o aviso some ao clicar numa ação de outro cartão', async () => {
      const { user, list } = await openSeller();
      list(() => appointmentsPage([DECLINED, GOL]));
      await confirmDecline(user);
      await byText(DECLINED_NOTICE);

      await click(user, 'VW Gol', DECLINE);

      expect(screen.queryByText(DECLINED_NOTICE)).toBeNull();
    });
  });
});
