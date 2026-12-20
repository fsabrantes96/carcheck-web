import { onlineManager } from '@tanstack/react-query';
import { act, screen, waitFor, within } from '@testing-library/react';
import { delay, HttpResponse } from 'msw';
import { NETWORK_MESSAGE, SERVER_MESSAGE } from '../api/commonMessages';
import { tokenStore } from '../api/tokenStore';
import { loginPathFrom } from '../features/auth/safeRedirect';
import {
  appointmentsPage,
  buyerAppointment,
  errorBody,
  inspectorAppointment,
  JOAO,
  MARIA,
  respondAppointments,
  respondMe,
  type AppointmentsPage,
  type InspectorAppointment,
} from '../test/api';
import { renderApp } from '../test/renderApp';
import { server } from '../test/server';

// Segunda 21/12 às 22:30 em São Paulo, e já dia 22 em UTC.
const NOW = '2026-12-22T01:30:00.000Z';
const PATH = '/agenda';
const WEEK_FROM = '2026-12-21T03:00:00.000Z';
const WEEK_BEFORE = '2026-12-28T03:00:00.000Z';
const PERIOD = '21/12 a 27/12';
const NEXT = 'Próxima semana';
const PREVIOUS = 'Semana anterior';
const NOT_INSPECTOR = 'Esta página é para avaliadores.';
const NOTE = 'Pedidos que você ainda não aceitou não ocupam horário.';
const EMPTY_DAY = 'Nenhuma avaliação';
const ENDED = 'O horário da avaliação já passou.';
const WARNING = 'Mostrando as 50 primeiras avaliações desta semana.';
const DAY_TITLES = [
  'Seg 21/12',
  'Ter 22/12',
  'Qua 23/12',
  'Qui 24/12',
  'Sex 25/12',
  'Sáb 26/12',
  'Dom 27/12',
];

function evaluation(
  title: string,
  startsAt: string,
  overrides: Partial<InspectorAppointment> = {},
): InspectorAppointment {
  return inspectorAppointment({
    id: title,
    status: 'ACCEPTED',
    listing: { id: 'l', title, city: 'Boituva', state: 'SP' },
    startsAt,
    endsAt: new Date(Date.parse(startsAt) + 3_600_000).toISOString(),
    expiresAt: null,
    availableActions: ['CANCEL'],
    ...overrides,
  });
}

// Terça 22/12, das 08:00 às 09:00 em São Paulo.
const CIVIC = evaluation('Honda Civic', '2026-12-22T11:00:00.000Z');
// Quinta 24/12, das 14:00 às 15:00 em São Paulo.
const GOL = evaluation('VW Gol', '2026-12-24T17:00:00.000Z');

function request(startsFrom = WEEK_FROM, startsBefore = WEEK_BEFORE) {
  return {
    as: 'INSPECTOR',
    status: 'ACCEPTED',
    sort: 'STARTS_AT_ASC',
    page: '1',
    limit: '50',
    startsFrom,
    startsBefore,
    authorization: `Bearer ${JOAO.token}`,
  };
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
const link = (name: string) =>
  present(() => screen.queryByRole('link', { name }));
const alertBox = () => present(() => screen.queryByRole('alert'));
const pageTitle = () =>
  present(() =>
    screen.queryByRole('heading', { level: 1, name: 'Minha agenda' }),
  );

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

async function day(title: string) {
  return within(
    await present(() => screen.queryByRole('region', { name: title })),
  );
}

type Account = typeof MARIA | typeof JOAO;

function open(
  path: string = PATH,
  respond: Parameters<typeof respondAppointments>[0] = appointmentsPage([
    CIVIC,
    GOL,
  ]),
  account: Account = JOAO,
) {
  tokenStore.set(account.token);
  const appointments = respondAppointments(respond);
  server.use(respondMe(account.user).handler, appointments.handler);
  return { ...renderApp(path), appointments };
}

describe('tela Minha agenda', () => {
  beforeEach(() => {
    tokenStore.clear();
    // Só o Date é falso: os timers do MSW e do waitFor seguem reais.
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(NOW));
  });

  afterEach(() => {
    vi.useRealTimers();
    tokenStore.clear();
  });

  it('pede só as avaliações confirmadas da semana, da mais cedo à mais tarde, com o Authorization', async () => {
    const { appointments } = open();

    await card('Honda Civic');

    expect(appointments.requests).toEqual([request()]);
  });

  it('sem o papel INSPECTOR, avisa, liga para Meus agendamentos e não consulta', async () => {
    const { appointments, queryClient } = open(
      PATH,
      appointmentsPage([]),
      MARIA,
    );

    await byText(NOT_INSPECTOR);

    const main = within(screen.getByRole('main'));
    expect(
      main.getByRole('link', { name: 'Meus agendamentos' }),
    ).toHaveAttribute('href', '/agendamentos');
    expect(
      queryClient.getQueryCache().findAll({ queryKey: ['appointments'] }),
    ).toHaveLength(0);
    expect(appointments.requests).toHaveLength(0);
  });

  it.each([
    ['ausente', '/agenda'],
    ['inválido', '/agenda?inicio=amanha'],
    ['no passado', '/agenda?inicio=2026-12-20'],
  ])(
    'com ?inicio %s, mostra a semana a partir de hoje sem reescrever a URL',
    async (_, path) => {
      const { appointments, currentPath } = open(path);

      await byText(PERIOD);
      await card('Honda Civic');

      expect(appointments.requests).toEqual([request()]);
      expect(currentPath()).toBe(path);
    },
  );

  it('mostra o título e o período', async () => {
    open('/agenda?inicio=2026-12-28');

    await pageTitle();

    await byText('28/12 a 03/01');
  });

  it('"Próxima semana" muda a URL, o período e a consulta', async () => {
    const { appointments, currentPath, user } = open();
    await card('Honda Civic');

    await user.click(await link(NEXT));

    await byText('28/12 a 03/01');
    expect(currentPath()).toBe('/agenda?inicio=2026-12-28');
    await waitFor(() =>
      expect(appointments.requests).toEqual([
        request(),
        request(WEEK_BEFORE, '2027-01-04T03:00:00.000Z'),
      ]),
    );
  });

  it('"Semana anterior" volta 7 dias e some na semana de hoje', async () => {
    const { currentPath, user } = open('/agenda?inicio=2027-01-04');

    await user.click(await link(PREVIOUS));
    await byText('28/12 a 03/01');
    expect(currentPath()).toBe('/agenda?inicio=2026-12-28');
    await user.click(await link(PREVIOUS));

    await byText(PERIOD);
    expect(currentPath()).toBe('/agenda?inicio=2026-12-21');
    expect(screen.queryByRole('link', { name: PREVIOUS })).toBeNull();
  });

  it('o voltar do navegador restaura a semana', async () => {
    const { currentPath, router, user } = open();
    await user.click(await link(NEXT));
    await byText('28/12 a 03/01');

    await act(() => router.navigate(-1));

    await byText(PERIOD);
    expect(currentPath()).toBe(PATH);
  });

  it('mostra os 7 dias, com "Nenhuma avaliação" nos vazios', async () => {
    open();
    await card('Honda Civic');

    expect(
      screen
        .getAllByRole('heading', { level: 2 })
        .map((heading) => heading.textContent),
    ).toEqual(DAY_TITLES);
    for (const title of DAY_TITLES) {
      const filled = title === 'Ter 22/12' || title === 'Qui 24/12';
      const empty = (await day(title)).queryByText(EMPTY_DAY);
      expect(empty !== null).toBe(!filled);
    }
  });

  it('cada avaliação mostra hora, título, comprador, vendedor e valor', async () => {
    open();

    const tuesday = await day('Ter 22/12');

    for (const text of [
      '08:00–09:00',
      'Honda Civic',
      'Comprador: Maria Souza',
      'Vendedor: Carlos Vendedor',
      'R$ 150, pago pelo comprador no dia',
    ]) {
      expect(tuesday.queryByText(text)).toBeInTheDocument();
    }
  });

  it('não mostra a comissão, o repasse nem botões de ação', async () => {
    open();

    const civic = await card('Honda Civic');

    const text = queryCard('Honda Civic')!.textContent;
    expect(text.match(/R\$/g)).toHaveLength(1);
    expect(text).not.toMatch(/135|10\s?%|1\.000/);
    expect(civic.queryByRole('button')).toBeNull();
  });

  it('avisa que o horário já passou só nas avaliações terminadas, inclusive a que termina agora', async () => {
    open(
      PATH,
      appointmentsPage([
        evaluation('Terminada', '2026-12-21T11:00:00.000Z'),
        evaluation('Termina agora', '2026-12-22T00:30:00.000Z'),
        evaluation('Em andamento', '2026-12-22T01:00:00.000Z'),
      ]),
    );

    const ended = await card('Terminada');

    expect(ended.queryByText(ENDED)).toBeInTheDocument();
    expect(
      (await card('Termina agora')).queryByText(ENDED),
    ).toBeInTheDocument();
    expect(
      (await card('Em andamento')).queryByText(ENDED),
    ).not.toBeInTheDocument();
  });

  it('usa o dia e a hora de Brasília, e não os da máquina', async () => {
    onTestFinished(() => {
      vi.unstubAllEnvs();
    });
    vi.stubEnv('TZ', 'Asia/Tokyo');

    open(
      PATH,
      appointmentsPage([evaluation('Honda Civic', '2026-12-24T02:30:00.000Z')]),
    );

    const wednesday = await day('Qua 23/12');
    expect(wednesday.queryByText('23:30–00:30')).toBeInTheDocument();
  });

  it('descarta o item de outro papel', async () => {
    open(
      PATH,
      appointmentsPage([
        CIVIC,
        buyerAppointment({
          id: 'x',
          status: 'ACCEPTED',
          startsAt: '2026-12-23T12:00:00.000Z',
          endsAt: '2026-12-23T13:00:00.000Z',
        }),
      ]),
    );

    await card('Honda Civic');

    expect(
      screen.queryByRole('heading', { name: 'Honda Civic EXL 2.0' }),
    ).not.toBeInTheDocument();
  });

  it('tem a nota fixa com link para "Pedidos para avaliar"', async () => {
    open();

    await byText(NOTE);

    expect(await link('Pedidos para avaliar')).toHaveAttribute(
      'href',
      '/agendamentos?visao=avaliador',
    );
  });

  it('com total maior que os itens recebidos, avisa', async () => {
    open(PATH, appointmentsPage([CIVIC], 51));

    const warning = await byText(WARNING);

    expect(warning).toHaveAttribute('role', 'status');
  });

  it('enquanto a agenda carrega, mostra o carregamento', async () => {
    const { queryClient } = open(PATH, async () => {
      await delay('infinite');
      return appointmentsPage([]);
    });

    await pageTitle();

    await byText('Carregando…');
    await queryClient.cancelQueries();
  });

  it('com erro ao carregar, "Tentar de novo" refaz a consulta', async () => {
    let calls = 0;
    const { user } = open(PATH, (): AppointmentsPage | Response => {
      calls += 1;
      return calls === 1
        ? HttpResponse.json(errorBody(500, 'INTERNAL_ERROR', 'Texto do back'), {
            status: 500,
          })
        : appointmentsPage([CIVIC]);
    });
    expect(await alertBox()).toHaveTextContent(SERVER_MESSAGE);

    await user.click(
      await present(() =>
        screen.queryByRole('button', { name: 'Tentar de novo' }),
      ),
    );

    await card('Honda Civic');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('com um code desconhecido, o alerta mostra a frase da agenda', async () => {
    open(PATH, () =>
      HttpResponse.json(errorBody(409, 'NOVO' as never, 'Texto do back'), {
        status: 409,
      }),
    );

    const alert = await alertBox();

    expect(alert.textContent).toBe(
      'Não foi possível carregar sua agenda. Tente de novo.',
    );
  });

  it('offline, falha na hora em vez de ficar carregando', async () => {
    const { router } = open('/', () => HttpResponse.error());
    await present(() =>
      screen.queryByRole('heading', { level: 1, name: 'CarCheck' }),
    );
    onTestFinished(() => onlineManager.setOnline(true));
    act(() => onlineManager.setOnline(false));

    await act(() => router.navigate(PATH));

    expect(await alertBox()).toHaveTextContent(NETWORK_MESSAGE);
  });

  it('não guarda a agenda em cache e busca de novo a cada visita', async () => {
    const { queryClient, router, appointments } = open();
    const key = ['appointments', 'INSPECTOR', 'agenda', WEEK_FROM];
    await card('Honda Civic');
    expect(queryClient.getQueryData(key)).toBeDefined();

    await act(() => router.navigate('/'));
    await waitFor(() => expect(queryClient.getQueryData(key)).toBeUndefined());
    await act(() => router.navigate(PATH));

    await card('Honda Civic');
    expect(appointments.requests).toHaveLength(2);
  });

  it.each([
    ['2099-12-17', true],
    ['2099-12-18', false],
  ])(
    'começando em %s, "Próxima semana" aparece só se a semana seguinte couber no limite',
    async (start, shown) => {
      open(`/agenda?inicio=${start}`, appointmentsPage([]));

      await link(PREVIOUS);

      expect(screen.queryByRole('link', { name: NEXT }) !== null).toBe(shown);
    },
  );

  it('sem token, vai para o login com o caminho no from', async () => {
    const path = '/agenda?inicio=2026-12-28';

    const { currentPath } = renderApp(path);

    await waitFor(() => expect(currentPath()).toBe(loginPathFrom(path)));
  });

  it('com todos os itens recebidos, não avisa sobre excedente', async () => {
    open(PATH, appointmentsPage([CIVIC]));

    await card('Honda Civic');

    expect(screen.queryByText(WARNING)).not.toBeInTheDocument();
  });
});
