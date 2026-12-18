import { onlineManager } from '@tanstack/react-query';
import { act, screen, waitFor, within } from '@testing-library/react';
import { delay, HttpResponse } from 'msw';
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
  respondCancelAppointment,
  respondMe,
  type Appointment,
  type AppointmentsPage,
} from '../test/api';
import { renderApp } from '../test/renderApp';
import { server } from '../test/server';

const PATH = '/agendamentos';
const GENERIC = 'Não foi possível carregar seus agendamentos. Tente de novo.';
const EMPTY = 'Você ainda não pediu nenhuma avaliação.';
const WARNING = 'Mostrando os 50 pedidos mais recentes.';
const AREA = { neighborhood: 'Centro', city: 'Boituva', state: 'SP' } as const;

/**
 * Pedido com datas bem longe do presente (2020 ou 2030), para o relógio real
 * decidir sempre igual.
 */
function order(
  title: string,
  startsAt: string,
  overrides: Partial<Appointment> = {},
): Appointment {
  return buyerAppointment({
    id: title,
    status: 'ACCEPTED',
    listing: { id: 'l', title, city: 'Boituva', state: 'SP' },
    startsAt,
    endsAt: new Date(Date.parse(startsAt) + 3_600_000).toISOString(),
    ...overrides,
  });
}

const CIVIC = order('Honda Civic', '2030-01-15T17:00:00.000Z');

function serve(respond: Parameters<typeof respondAppointments>[0]) {
  const appointments = respondAppointments(respond);
  server.use(respondMe(MARIA.user).handler, appointments.handler);
  return appointments;
}

async function openPage(
  respond: Parameters<typeof respondAppointments>[0] = appointmentsPage([
    CIVIC,
  ]),
) {
  const appointments = serve(respond);
  const app = renderApp(PATH);
  await screen.findByRole('heading', {
    level: 1,
    name: 'Meus agendamentos',
  });
  return { ...app, appointments };
}

/** O cartão do pedido, achado pelo título do carro. */
async function card(title: string) {
  const heading = await screen.findByRole('heading', { level: 3, name: title });
  return within(heading.closest('article')!);
}

function titles(section: string) {
  return within(screen.getByRole('region', { name: section }))
    .getAllByRole('heading', { level: 3 })
    .map((heading) => heading.textContent);
}

function failure(status: number, code: Parameters<typeof errorBody>[1]) {
  return HttpResponse.json(errorBody(status, code, 'Texto do back'), {
    status,
  });
}

const CANCEL = 'Cancelar pedido';
const YES = 'Sim, cancelar';
const NO = 'Não, manter pedido';
const SENDING = 'Cancelando…';
const QUESTION = 'Quer mesmo cancelar este pedido?';
const CANCELLED_NOTICE = 'Pedido cancelado.';
const CANCEL_GENERIC = 'Não foi possível cancelar o pedido. Tente de novo.';
const STILL_CANCELLABLE =
  'Este pedido mudou. A lista foi atualizada; confira e tente de novo.';
const NOT_CANCELLABLE =
  'Este pedido mudou e não pode mais ser cancelado. A lista foi atualizada.';
const GONE = 'Não encontramos este pedido. A lista foi atualizada.';

const CIVIC_TO_CANCEL: Appointment = { ...CIVIC, id: 'civic' };
const GOL = order('VW Gol', '2030-02-01T17:00:00.000Z', { id: 'gol' });

function cancelled(appointment: Appointment): Appointment {
  return {
    ...appointment,
    status: 'CANCELLED',
    endedBy: 'BUYER',
    availableActions: [],
  };
}

/** Promessa que só resolve quando o teste chamar `release`. */
function hold() {
  let release = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { held, release };
}

type ListAnswer = () => AppointmentsPage | Response | Promise<AppointmentsPage>;

/**
 * A tela com o Civic e o Gol, os dois canceláveis. `list` troca o que o GET
 * devolve a partir da próxima busca.
 */
async function openToCancel(
  respond: Parameters<typeof respondCancelAppointment>[0] = cancelled(
    CIVIC_TO_CANCEL,
  ),
) {
  let answer: ListAnswer = () => appointmentsPage([CIVIC_TO_CANCEL, GOL]);
  const cancel = respondCancelAppointment(respond);
  server.use(cancel.handler);
  const page = await openPage(() => answer());
  await card('Honda Civic');
  return {
    ...page,
    cancel,
    list: (next: ListAnswer) => {
      answer = next;
    },
  };
}

/** O botão do cartão; confere que ele existe antes de devolver. */
async function buttonIn(title: string, name: string) {
  const button = (await card(title)).queryByRole('button', { name });
  expect(button).toBeInTheDocument();
  return button!;
}

type User = Awaited<ReturnType<typeof openPage>>['user'];

async function confirmCancel(user: User, title = 'Honda Civic') {
  await user.click(await buttonIn(title, CANCEL));
  await user.click(await buttonIn(title, YES));
}

describe('tela Meus agendamentos', () => {
  beforeEach(() => {
    tokenStore.clear();
    tokenStore.set(MARIA.token);
  });

  afterEach(() => {
    tokenStore.clear();
  });

  it('sem login, vai para o login levando o caminho da tela no from', async () => {
    tokenStore.clear();

    const { currentPath } = renderApp(PATH);

    await waitFor(() =>
      expect(currentPath()).toBe('/login?from=%2Fagendamentos'),
    );
  });

  it('tem o cabeçalho, o título e o subtítulo', async () => {
    await openPage();

    expect(screen.getByRole('link', { name: 'CarCheck' })).toBeInTheDocument();
    expect(
      screen.getByText(
        'Seus pedidos de avaliação, dos próximos aos anteriores.',
      ),
    ).toBeInTheDocument();
  });

  it('pede os agendamentos como comprador, página 1 e limite 50', async () => {
    const { appointments } = await openPage();

    await card('Honda Civic');
    expect(appointments.requests).toEqual([
      {
        as: 'BUYER',
        page: '1',
        limit: '50',
        status: null,
        authorization: `Bearer ${MARIA.token}`,
      },
    ]);
  });

  it('busca de novo a cada visita à tela', async () => {
    const { appointments, router } = await openPage();
    await card('Honda Civic');

    await act(() => router.navigate('/'));
    await screen.findByRole('heading', { level: 1, name: 'CarCheck' });
    await act(() => router.navigate(PATH));

    await card('Honda Civic');
    expect(appointments.requests).toHaveLength(2);
  });

  it('ao sair da tela, não guarda os pedidos em cache', async () => {
    const { queryClient, router } = await openPage();
    await card('Honda Civic');
    expect(queryClient.getQueryData(['appointments', 'BUYER'])).toBeDefined();

    await act(() => router.navigate('/'));

    await waitFor(() =>
      expect(
        queryClient.getQueryData(['appointments', 'BUYER']),
      ).toBeUndefined(),
    );
  });

  it('no cabeçalho, marca "Meus agendamentos" como a página atual', async () => {
    await openPage();

    expect(
      screen.getByRole('link', { name: 'Meus agendamentos' }),
    ).toHaveAttribute('aria-current', 'page');
  });

  describe('separação', () => {
    it('separa em Próximos (mais cedo primeiro) e Anteriores (mais tarde primeiro)', async () => {
      await openPage(
        appointmentsPage([
          order('Próximo 2', '2030-03-01T12:00:00.000Z'),
          order('Anterior 2', '2020-01-01T12:00:00.000Z'),
          order('Próximo 1', '2030-02-01T12:00:00.000Z'),
          order('Anterior 1', '2020-05-01T12:00:00.000Z'),
        ]),
      );

      await card('Próximo 1');
      expect(titles('Próximos')).toEqual(['Próximo 1', 'Próximo 2']);
      expect(titles('Anteriores')).toEqual(['Anterior 1', 'Anterior 2']);
    });

    it('status desconhecido vai para Anteriores com "Situação não reconhecida"', async () => {
      await openPage(
        appointmentsPage([
          // O tipo gerado do status é fechado; o cast é só no teste.
          order('Novo', '2030-02-01T12:00:00.000Z', {
            status: 'ON_HOLD' as never,
          }),
        ]),
      );

      const novo = await card('Novo');
      expect(titles('Anteriores')).toEqual(['Novo']);
      expect(novo.getByText('Situação não reconhecida')).toBeInTheDocument();
      expect(
        screen.queryByRole('region', { name: 'Próximos' }),
      ).not.toBeInTheDocument();
    });

    it('não mostra a seção sem itens', async () => {
      await openPage();

      await card('Honda Civic');
      expect(
        screen.queryByRole('region', { name: 'Anteriores' }),
      ).not.toBeInTheDocument();
    });

    it('descarta o item de outro papel', async () => {
      await openPage(
        appointmentsPage([
          CIVIC,
          {
            ...order('Como vendedor', '2030-02-01T12:00:00.000Z'),
            myRole: 'SELLER',
          },
        ]),
      );

      await card('Honda Civic');
      expect(screen.queryByText('Como vendedor')).not.toBeInTheDocument();
      expect(screen.queryByText(WARNING)).not.toBeInTheDocument();
    });
  });

  describe('cartão', () => {
    it('mostra selo, dia e hora, título, avaliador, situação e valor', async () => {
      await openPage(appointmentsPage([{ ...CIVIC, availableActions: [] }]));

      const civic = await card('Honda Civic');
      expect(civic.getByText('Confirmado')).toBeInTheDocument();
      expect(civic.getByText('Ter 15/01 · 14:00')).toBeInTheDocument();
      expect(civic.getByText('com Ana Lima')).toBeInTheDocument();
      expect(
        civic.getByText('Pedido confirmado. Pague direto ao avaliador no dia.'),
      ).toBeInTheDocument();
      expect(civic.getByText('R$ 120 ao avaliador')).toBeInTheDocument();
      expect(civic.queryByRole('button')).not.toBeInTheDocument();
      expect(civic.queryByRole('link')).not.toBeInTheDocument();
    });

    it.each(['DECLINED', 'CANCELLED', 'EXPIRED'] as const)(
      'em %s, não tem a linha do valor',
      async (status) => {
        await openPage(
          appointmentsPage([
            order('Honda Civic', '2030-01-15T17:00:00.000Z', { status }),
          ]),
        );

        const civic = await card('Honda Civic');
        expect(civic.queryByText(/R\$/)).not.toBeInTheDocument();
      },
    );

    it.each([
      'AWAITING_SELLER',
      'REQUESTED',
      'ACCEPTED',
      'AWAITING_PAYMENT',
      'PAID',
      'REPORT_SUBMITTED',
      'DISPUTED',
      'COMPLETED',
      // Status que o front não conhece; o cast é só no teste.
      'ON_HOLD' as never,
    ] as const)('em %s, tem a linha do valor', async (status) => {
      await openPage(
        appointmentsPage([
          order('Honda Civic', '2030-01-15T17:00:00.000Z', { status }),
        ]),
      );

      const civic = await card('Honda Civic');
      expect(civic.getByText(/R\$ 120/)).toBeInTheDocument();
    });

    it('usa o dia, a hora e o prazo de Brasília, e não os da máquina', async () => {
      onTestFinished(() => {
        vi.unstubAllEnvs();
      });
      vi.stubEnv('TZ', 'Asia/Tokyo');
      // Em UTC os dois instantes já são do dia seguinte ao de Brasília.
      await openPage(
        appointmentsPage([
          order('Honda Civic', '2030-12-24T02:30:00.000Z', {
            status: 'AWAITING_SELLER',
            expiresAt: '2030-12-21T02:00:00.000Z',
          }),
        ]),
      );

      const civic = await card('Honda Civic');
      expect(civic.getByText('Seg 23/12 · 23:30')).toBeInTheDocument();
      expect(
        civic.getByText('O vendedor tem até 20/12 às 23:00 para responder.'),
      ).toBeInTheDocument();
    });

    it.each([
      ['AWAITING_SELLER', 'Aguardando o vendedor', 'bg-warning-soft'],
      ['ACCEPTED', 'Confirmado', 'bg-verified-soft'],
      ['COMPLETED', 'Concluído', 'bg-subtle'],
    ] as const)('o selo de %s usa o tom certo', async (status, label, tone) => {
      await openPage(
        appointmentsPage([
          order('Honda Civic', '2030-01-15T17:00:00.000Z', { status }),
        ]),
      );

      const civic = await card('Honda Civic');
      expect(civic.getByText(label)).toHaveClass(tone);
    });

    it('com o prazo vencido, diz quando acabou e mantém o selo', async () => {
      await openPage(
        appointmentsPage([
          order('Honda Civic', '2030-01-15T17:00:00.000Z', {
            status: 'REQUESTED',
            expiresAt: '2020-01-17T12:00:00.000Z',
          }),
        ]),
      );

      const civic = await card('Honda Civic');
      expect(civic.getByText('Aguardando o avaliador')).toBeInTheDocument();
      expect(
        civic.getByText('O prazo para resposta acabou em 17/01 às 09:00.'),
      ).toBeInTheDocument();
    });

    it('confirmado cujo horário passou diz que já passou', async () => {
      await openPage(
        appointmentsPage([order('Honda Civic', '2020-01-15T17:00:00.000Z')]),
      );

      const civic = await card('Honda Civic');
      expect(
        civic.getByText('O horário da avaliação já passou.'),
      ).toBeInTheDocument();
    });

    it('com meetingAddress, mostra o local', async () => {
      await openPage(
        appointmentsPage([
          order('Honda Civic', '2030-01-15T17:00:00.000Z', {
            meetingAddress: 'Rua A, 10',
            meetingArea: AREA,
          }),
        ]),
      );

      const civic = await card('Honda Civic');
      expect(civic.getByText('Local: Rua A, 10')).toBeInTheDocument();
      expect(civic.queryByText(/Bairro da avaliação/)).not.toBeInTheDocument();
    });

    it('em Próximos sem meetingAddress, mostra o bairro', async () => {
      await openPage(
        appointmentsPage([
          order('Honda Civic', '2030-01-15T17:00:00.000Z', {
            status: 'REQUESTED',
            meetingArea: AREA,
          }),
        ]),
      );

      const civic = await card('Honda Civic');
      expect(
        civic.getByText('Bairro da avaliação: Centro, Boituva - SP'),
      ).toBeInTheDocument();
    });
  });

  describe('como funciona', () => {
    it('lista os quatro passos em ordem', async () => {
      await openPage();

      const panel = screen.getByRole('region', { name: 'Como funciona' });
      expect(
        within(panel)
          .getAllByRole('listitem')
          .map((item) => item.textContent),
      ).toEqual([
        'O vendedor confirma o pedido em até 24 horas.',
        'Depois, o avaliador tem até 24 horas para aceitar.',
        'Com o pedido confirmado, você vê o endereço do avaliador. Você e o vendedor levam o carro até lá no dia marcado.',
        'Você paga direto ao avaliador, no dia da avaliação.',
      ]);
    });
  });

  describe('vazio e aviso', () => {
    it('sem nenhum pedido, convida a ver os anúncios', async () => {
      await openPage(appointmentsPage([]));

      expect(await screen.findByText(EMPTY)).toBeInTheDocument();
      expect(
        screen.getByRole('link', { name: 'Ver anúncios' }),
      ).toHaveAttribute('href', '/anuncios');
      expect(
        screen.queryByRole('region', { name: 'Próximos' }),
      ).not.toBeInTheDocument();
    });

    it('com total maior que os itens recebidos, avisa', async () => {
      await openPage(appointmentsPage([CIVIC], 51));

      expect(await screen.findByText(WARNING)).toBeInTheDocument();
    });

    it('com todos os pedidos recebidos, não avisa', async () => {
      await openPage();

      await card('Honda Civic');
      expect(screen.queryByText(WARNING)).not.toBeInTheDocument();
    });
  });

  describe('carregando e erro', () => {
    it('mostra o carregando enquanto a resposta não chega', async () => {
      const { queryClient } = await openPage(async () => {
        await delay('infinite');
        return appointmentsPage([]);
      });

      expect(screen.getByRole('status')).toHaveTextContent('Carregando…');
      await queryClient.cancelQueries();
    });

    it.each([
      ['rede caindo', () => HttpResponse.error(), NETWORK_MESSAGE],
      ['500', () => failure(500, 'INTERNAL_ERROR'), SERVER_MESSAGE],
      [
        '429',
        () => failure(429, 'TOO_MANY_REQUESTS'),
        TOO_MANY_ATTEMPTS_MESSAGE,
      ],
      // Sem code ou com code desconhecido: decide pelo status.
      [
        '429 sem code',
        () => HttpResponse.json({ message: 'Texto do back' }, { status: 429 }),
        TOO_MANY_ATTEMPTS_MESSAGE,
      ],
      [
        '503 com code novo',
        () => failure(503, 'NOVO' as never),
        SERVER_MESSAGE,
      ],
      ['400', () => failure(400, 'VALIDATION_FAILED'), GENERIC],
    ])('com %s, mostra a mensagem', async (_, respond, message) => {
      await openPage(respond);

      expect(await screen.findByRole('alert')).toHaveTextContent(message);
      expect(
        screen.getByRole('button', { name: 'Tentar de novo' }),
      ).toBeEnabled();
    });

    it('"Tentar de novo" refaz a consulta e mostra os pedidos', async () => {
      let calls = 0;
      const { user, appointments } = await openPage(
        (): AppointmentsPage | Response => {
          calls += 1;
          return calls === 1
            ? failure(500, 'INTERNAL_ERROR')
            : appointmentsPage([CIVIC]);
        },
      );

      await user.click(
        await screen.findByRole('button', { name: 'Tentar de novo' }),
      );

      await card('Honda Civic');
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      expect(appointments.requests).toHaveLength(2);
    });

    it('"Tentar de novo" fica desabilitado enquanto a nova busca não chega', async () => {
      // Só com a lista em cache o botão continua na tela durante a busca: sem
      // dado, a consulta volta a "carregando" e o alerta some.
      let calls = 0;
      let release = () => {};
      const held = new Promise<void>((resolve) => {
        release = resolve;
      });
      const { user, queryClient } = await openPage(async () => {
        calls += 1;
        if (calls === 2) return failure(500, 'INTERNAL_ERROR');
        if (calls === 3) await held;
        return appointmentsPage([CIVIC]);
      });
      await card('Honda Civic');
      await act(() =>
        queryClient.refetchQueries({ queryKey: ['appointments'] }),
      );
      const retry = await screen.findByRole('button', {
        name: 'Tentar de novo',
      });

      await user.click(retry);

      expect(retry).toBeDisabled();
      release();
      await waitFor(() =>
        expect(screen.queryByRole('alert')).not.toBeInTheDocument(),
      );
    });

    it('offline, falha na hora em vez de ficar carregando', async () => {
      serve(() => HttpResponse.error());
      const { router } = renderApp('/');
      await screen.findByRole('heading', { level: 1, name: 'CarCheck' });
      onTestFinished(() => onlineManager.setOnline(true));
      act(() => onlineManager.setOnline(false));

      await act(() => router.navigate(PATH));

      expect(await screen.findByRole('alert')).toHaveTextContent(
        NETWORK_MESSAGE,
      );
    });
  });

  describe('cancelar pedido', () => {
    it('só o pedido com CANCEL nas ações tem o botão', async () => {
      await openPage(
        appointmentsPage([CIVIC_TO_CANCEL, { ...GOL, availableActions: [] }]),
      );

      await buttonIn('Honda Civic', CANCEL);
      expect((await card('VW Gol')).queryByRole('button')).toBeNull();
    });

    it('um valor desconhecido nas ações não esconde o botão do CANCEL', async () => {
      await openPage(
        appointmentsPage([
          { ...CIVIC, availableActions: ['NOVA' as never, 'CANCEL'] },
        ]),
      );

      await buttonIn('Honda Civic', CANCEL);
    });

    it('um valor desconhecido sozinho nas ações não mostra botão', async () => {
      await openPage(
        appointmentsPage([{ ...CIVIC, availableActions: ['NOVA' as never] }]),
      );

      expect((await card('Honda Civic')).queryByRole('button')).toBeNull();
    });

    it('pede a confirmação no cartão, com o foco em "Não, manter pedido"', async () => {
      const { user, cancel } = await openToCancel();

      await user.click(await buttonIn('Honda Civic', CANCEL));

      const civic = await card('Honda Civic');
      expect(civic.getByText(QUESTION)).toBeInTheDocument();
      expect(civic.getByRole('button', { name: YES })).toBeEnabled();
      expect(civic.getByRole('button', { name: NO })).toHaveFocus();
      expect(civic.queryByRole('button', { name: CANCEL })).toBeNull();
      expect(cancel.requests).toHaveLength(0);
    });

    it('"Não, manter pedido" desfaz e devolve o foco a "Cancelar pedido"', async () => {
      const { user, cancel } = await openToCancel();
      await user.click(await buttonIn('Honda Civic', CANCEL));

      await user.click(await buttonIn('Honda Civic', NO));

      const civic = await card('Honda Civic');
      expect(civic.queryByText(QUESTION)).toBeNull();
      expect(civic.getByRole('button', { name: CANCEL })).toHaveFocus();
      expect(cancel.requests).toHaveLength(0);
    });

    it('só um cartão confirma por vez', async () => {
      const { user } = await openToCancel();
      await user.click(await buttonIn('Honda Civic', CANCEL));

      await user.click(await buttonIn('VW Gol', CANCEL));

      expect((await card('VW Gol')).getByText(QUESTION)).toBeInTheDocument();
      expect(screen.getAllByText(QUESTION)).toHaveLength(1);
      await buttonIn('Honda Civic', CANCEL);
    });

    it('cancela o pedido do cartão certo, sem corpo e com o token', async () => {
      const { user, cancel } = await openToCancel(cancelled(GOL));

      await confirmCancel(user, 'VW Gol');

      await screen.findByText(CANCELLED_NOTICE);
      expect(cancel.requests).toEqual([
        { id: 'gol', body: '', authorization: `Bearer ${MARIA.token}` },
      ]);
    });

    it('dois cliques em "Sim, cancelar" mandam uma requisição só', async () => {
      const { user, cancel } = await openToCancel();
      await user.click(await buttonIn('Honda Civic', CANCEL));

      await user.dblClick(await buttonIn('Honda Civic', YES));

      await screen.findByText(CANCELLED_NOTICE);
      expect(cancel.requests).toHaveLength(1);
    });

    it('dois cliques antes de a tela redesenhar mandam uma requisição só', async () => {
      const { user, cancel } = await openToCancel();
      await user.click(await buttonIn('Honda Civic', CANCEL));
      const yes = await buttonIn('Honda Civic', YES);

      act(() => {
        yes.click();
        yes.click();
      });

      await screen.findByText(CANCELLED_NOTICE);
      expect(cancel.requests).toHaveLength(1);
    });

    it('durante o envio, desabilita os botões e mostra "Cancelando…"', async () => {
      const { held, release } = hold();
      const { user } = await openToCancel(async () => {
        await held;
        return cancelled(CIVIC_TO_CANCEL);
      });

      await confirmCancel(user);

      const civic = await card('Honda Civic');
      expect(civic.getByRole('button', { name: SENDING })).toBeDisabled();
      expect(civic.getByRole('button', { name: NO })).toBeDisabled();
      expect(await buttonIn('VW Gol', CANCEL)).toBeDisabled();
      release();
      await screen.findByText(CANCELLED_NOTICE);
      expect(await buttonIn('VW Gol', CANCEL)).toBeEnabled();
    });

    it('com sucesso, busca a lista de novo, leva o cartão para Anteriores e avisa', async () => {
      const { user, appointments, list } = await openToCancel();
      list(() => appointmentsPage([cancelled(CIVIC_TO_CANCEL), GOL]));

      await confirmCancel(user);

      const notice = await screen.findByRole('status');
      expect(notice).toHaveTextContent(CANCELLED_NOTICE);
      expect(notice).toHaveFocus();
      expect(appointments.requests).toHaveLength(2);
      expect(titles('Anteriores')).toEqual(['Honda Civic']);
      const civic = await card('Honda Civic');
      expect(civic.getByText('Você cancelou o pedido.')).toBeInTheDocument();
      expect(civic.queryByRole('button')).toBeNull();
    });

    it.each([
      ['500', () => failure(500, 'INTERNAL_ERROR'), SERVER_MESSAGE],
      ['rede caindo', () => HttpResponse.error(), NETWORK_MESSAGE],
    ])(
      'com 200 e a nova busca falhando (%s), o cartão vai para Anteriores como cancelado',
      async (_, respond, listMessage) => {
        const { user, list } = await openToCancel();
        list(respond);

        await confirmCancel(user);

        expect(await screen.findByRole('status')).toHaveTextContent(
          CANCELLED_NOTICE,
        );
        expect(screen.getByRole('alert')).toHaveTextContent(listMessage);
        expect(
          screen.queryByRole('region', { name: 'Anteriores' }),
        ).toBeInTheDocument();
        expect(titles('Anteriores')).toEqual(['Honda Civic']);
        const civic = await card('Honda Civic');
        expect(civic.getByText('Você cancelou o pedido.')).toBeInTheDocument();
        expect(civic.queryByRole('button', { name: CANCEL })).toBeNull();
      },
    );

    it('os botões da confirmação têm a pergunta como descrição', async () => {
      const { user } = await openToCancel();

      await user.click(await buttonIn('Honda Civic', CANCEL));

      expect(await buttonIn('Honda Civic', NO)).toHaveAccessibleDescription(
        QUESTION,
      );
      expect(await buttonIn('Honda Civic', YES)).toHaveAccessibleDescription(
        QUESTION,
      );
    });

    it('"Pedido cancelado." some ao clicar em "Cancelar pedido" em outro cartão', async () => {
      const { user, list } = await openToCancel();
      list(() => appointmentsPage([cancelled(CIVIC_TO_CANCEL), GOL]));
      await confirmCancel(user);
      await screen.findByText(CANCELLED_NOTICE);

      await user.click(await buttonIn('VW Gol', CANCEL));

      expect(screen.queryByText(CANCELLED_NOTICE)).toBeNull();
    });

    it.each([
      [409, 'INVALID_STATE'],
      [409, 'APPOINTMENT_EXPIRED'],
      [409, 'STATE_CHANGED'],
      [404, 'APPOINTMENT_NOT_FOUND'],
    ] as const)(
      'com %s %s, só mostra o erro depois de a lista chegar de novo',
      async (status, code) => {
        const { held, release } = hold();
        const { user, appointments, list } = await openToCancel(() =>
          failure(status, code),
        );
        list(async () => {
          await held;
          return appointmentsPage([CIVIC_TO_CANCEL, GOL]);
        });

        await confirmCancel(user);

        await waitFor(() => expect(appointments.requests).toHaveLength(2));
        expect(screen.queryByRole('alert')).toBeNull();
        expect(
          (await card('Honda Civic')).getByRole('button', { name: SENDING }),
        ).toBeDisabled();
        release();
        const alert = await screen.findByRole('alert');
        expect(alert).toHaveTextContent(STILL_CANCELLABLE);
        expect(alert).toHaveFocus();
        const civic = await card('Honda Civic');
        expect(civic.getByRole('alert')).toBe(alert);
        expect(civic.queryByText(QUESTION)).toBeNull();
        expect(civic.getByRole('button', { name: CANCEL })).toBeEnabled();
      },
    );

    it('se o pedido volta sem CANCEL, o erro no cartão diz que não dá mais', async () => {
      const { user, list } = await openToCancel(() =>
        failure(409, 'INVALID_STATE'),
      );
      list(() => appointmentsPage([cancelled(CIVIC_TO_CANCEL), GOL]));

      await confirmCancel(user);

      const alert = await screen.findByRole('alert');
      expect(alert).toHaveTextContent(NOT_CANCELLABLE);
      expect(alert).toHaveFocus();
      const civic = await card('Honda Civic');
      expect(civic.getByRole('alert')).toBe(alert);
      expect(civic.queryByRole('button')).toBeNull();
    });

    it('se o pedido sai da lista, o erro aparece no topo, com o foco', async () => {
      const { user, list } = await openToCancel(() =>
        failure(404, 'APPOINTMENT_NOT_FOUND'),
      );
      list(() => appointmentsPage([GOL]));

      await confirmCancel(user);

      const alert = await screen.findByRole('alert');
      expect(alert).toHaveTextContent(GONE);
      expect(alert).toHaveFocus();
      expect(alert.closest('article')).toBeNull();
    });

    it('se a nova busca falha, mostra o erro do cartão e o da lista', async () => {
      const { user, list } = await openToCancel(() =>
        failure(409, 'STATE_CHANGED'),
      );
      list(() => failure(500, 'INTERNAL_ERROR'));

      await confirmCancel(user);

      await screen.findByText(STILL_CANCELLABLE);
      const civic = await card('Honda Civic');
      expect(civic.getByRole('alert')).toHaveTextContent(STILL_CANCELLABLE);
      expect(screen.getByText(SERVER_MESSAGE)).toBeInTheDocument();
    });

    it.each([
      ['rede caindo', () => HttpResponse.error(), NETWORK_MESSAGE],
      ['500', () => failure(500, 'INTERNAL_ERROR'), SERVER_MESSAGE],
      [
        '429',
        () => failure(429, 'TOO_MANY_REQUESTS'),
        TOO_MANY_ATTEMPTS_MESSAGE,
      ],
      [
        '429 sem code',
        () => HttpResponse.json({ message: 'Texto do back' }, { status: 429 }),
        TOO_MANY_ATTEMPTS_MESSAGE,
      ],
      ['400', () => failure(400, 'INVALID_ID'), CANCEL_GENERIC],
      [
        '409 com code novo',
        () => failure(409, 'NOVO' as never),
        CANCEL_GENERIC,
      ],
    ])(
      'com %s, mostra o erro no cartão sem buscar a lista',
      async (_, respond, message) => {
        const { user, appointments } = await openToCancel(respond);

        await confirmCancel(user);

        const alert = await screen.findByRole('alert');
        expect(alert).toHaveTextContent(message);
        expect(alert).toHaveFocus();
        const civic = await card('Honda Civic');
        expect(civic.getByRole('alert')).toBe(alert);
        expect(civic.queryByText(QUESTION)).toBeNull();
        expect(civic.getByRole('button', { name: CANCEL })).toBeEnabled();
        expect(appointments.requests).toHaveLength(1);
      },
    );

    it('offline, falha na hora e não manda o pedido quando a rede volta', async () => {
      const { user, cancel } = await openToCancel(() => HttpResponse.error());
      await user.click(await buttonIn('Honda Civic', CANCEL));
      onTestFinished(() => onlineManager.setOnline(true));
      act(() => onlineManager.setOnline(false));

      await user.click(await buttonIn('Honda Civic', YES));

      expect(await screen.findByRole('alert')).toHaveTextContent(
        NETWORK_MESSAGE,
      );
      act(() => onlineManager.setOnline(true));
      expect(cancel.requests).toHaveLength(1);
    });

    it('o erro fica depois de uma busca nova da lista e some ao clicar em "Cancelar pedido"', async () => {
      const { user, appointments, queryClient } = await openToCancel(() =>
        HttpResponse.error(),
      );
      await confirmCancel(user);
      await screen.findByRole('alert');

      await act(() =>
        queryClient.refetchQueries({ queryKey: ['appointments'] }),
      );

      expect(appointments.requests).toHaveLength(2);
      expect(screen.getByRole('alert')).toHaveTextContent(NETWORK_MESSAGE);
      await user.click(await buttonIn('VW Gol', CANCEL));
      expect(screen.queryByRole('alert')).toBeNull();
    });

    it('a mutation sai do cache quando a tela fecha', async () => {
      const { user, router, queryClient } = await openToCancel();
      await confirmCancel(user);
      await screen.findByText(CANCELLED_NOTICE);

      await act(() => router.navigate('/'));

      await waitFor(() =>
        expect(queryClient.getMutationCache().getAll()).toHaveLength(0),
      );
    });
  });
});
