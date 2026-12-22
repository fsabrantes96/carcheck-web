import { act, screen, waitFor, within } from '@testing-library/react';
import { tokenStore } from '../api/tokenStore';
import {
  REPORT_SENT_STATE,
  sendReportPath,
} from '../features/reports/reportPaths';
import {
  appointmentsPage,
  inspectorAppointment,
  JOAO,
  respondAppointments,
  respondMe,
  type InspectorAppointment,
} from '../test/api';
import { renderApp } from '../test/renderApp';
import { server } from '../test/server';

const INSPECTOR_PATH = '/agendamentos?visao=avaliador';
const SEND = 'Enviar laudo';
const CANCEL = 'Cancelar avaliação';
const CANCEL_NO = 'Não, manter';
const SENT_NOTICE = 'Laudo enviado. A avaliação foi concluída.';
const PAST = '2020-01-15T17:00:00.000Z';
// Terça 15/01 às 14:00 em São Paulo.
const FUTURE = '2030-01-15T17:00:00.000Z';

function accepted(
  startsAt: string,
  overrides: Partial<InspectorAppointment> = {},
): InspectorAppointment {
  return inspectorAppointment({
    id: '2c9b7d31-4a5e-4c8f-8b12-9e0a6d5f3c74',
    status: 'ACCEPTED',
    listing: {
      id: 'l',
      title: 'Honda Civic',
      city: 'Boituva',
      state: 'SP',
    },
    startsAt,
    endsAt: new Date(Date.parse(startsAt) + 3_600_000).toISOString(),
    expiresAt: null,
    availableActions: ['CANCEL', 'COMPLETE_WITH_REPORT'],
    ...overrides,
  });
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

function queryCard() {
  return (
    screen
      .queryByRole('heading', { level: 3, name: 'Honda Civic' })
      ?.closest('article') ?? null
  );
}

/** O cartão do Civic, quando a lista já chegou. */
async function card() {
  return within(await present(queryCard));
}

function open(item: InspectorAppointment) {
  tokenStore.set(JOAO.token);
  const appointments = respondAppointments(appointmentsPage([item]));
  server.use(respondMe(JOAO.user).handler, appointments.handler);
  return renderApp(INSPECTOR_PATH);
}

describe('entrada "Enviar laudo" na aba Pedidos para avaliar', () => {
  beforeEach(() => {
    tokenStore.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
    tokenStore.clear();
  });

  it('é um link para a tela do laudo quando o horário já passou', async () => {
    const item = accepted(PAST);
    open(item);

    const link = (await card()).getByRole('link', { name: SEND });

    expect(link).toHaveAttribute('href', sendReportPath(item.id));
  });

  it('é um link no instante exato do horário', async () => {
    // Só o Date é falso: os timers do MSW e do waitFor seguem reais.
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(PAST));
    open(accepted(PAST));

    expect((await card()).getByRole('link', { name: SEND })).toBeVisible();
  });

  it('é um botão desabilitado, com o horário na descrição, antes do início', async () => {
    // O relógio é fixo: com o real, este teste falharia a partir de 2030.
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(PAST));
    open(accepted(FUTURE));

    const button = (await card()).getByRole('button', { name: SEND });

    expect(button).toBeDisabled();
    expect(button).toHaveAccessibleDescription(
      'O laudo pode ser enviado a partir de 15/01 às 14:00.',
    );
    expect(
      screen.getByText('O laudo pode ser enviado a partir de 15/01 às 14:00.'),
    ).toBeVisible();
  });

  it('não aparece sem a ação COMPLETE_WITH_REPORT, mesmo em ACCEPTED', async () => {
    open(accepted(PAST, { availableActions: ['CANCEL'] }));

    const civic = await card();

    expect(civic.getByRole('button', { name: CANCEL })).toBeVisible();
    expect(civic.queryByRole('link', { name: SEND })).toBeNull();
    expect(civic.queryByRole('button', { name: SEND })).toBeNull();
  });

  it('aparece com a ação mesmo num status que o front não conhece', async () => {
    open(accepted(PAST, { status: 'ON_HOLD' as never }));

    expect((await card()).getByRole('link', { name: SEND })).toBeVisible();
  });

  it('some enquanto a confirmação de cancelar está aberta', async () => {
    const { user } = open(accepted(PAST));
    const civic = await card();

    await user.click(civic.getByRole('button', { name: CANCEL }));

    await present(() => screen.queryByRole('button', { name: CANCEL_NO }));
    expect(civic.queryByRole('link', { name: SEND })).toBeNull();
  });

  it('volta depois do "Não, manter"', async () => {
    const { user } = open(accepted(PAST));
    const civic = await card();
    await user.click(civic.getByRole('button', { name: CANCEL }));

    await user.click(
      await present(() => screen.queryByRole('button', { name: CANCEL_NO })),
    );

    expect(
      await present(() => screen.queryByRole('link', { name: SEND })),
    ).toBeVisible();
  });

  it('deixa o "Cancelar avaliação" ao lado, como antes', async () => {
    open(accepted(PAST));

    const civic = await card();

    expect(civic.getByRole('button', { name: CANCEL })).toBeVisible();
    expect(civic.getByRole('link', { name: SEND })).toBeVisible();
  });

  it('mostra o aviso de laudo enviado, com o foco, a quem chega do envio', async () => {
    const { router } = open(accepted(PAST));
    await card();

    await act(() =>
      router.navigate(INSPECTOR_PATH, { state: REPORT_SENT_STATE }),
    );

    const notice = await present(() => screen.queryByRole('status'));
    expect(notice).toHaveTextContent(SENT_NOTICE);
    expect(notice).toHaveFocus();
  });

  it('não mostra o aviso com o state de outra tela', async () => {
    const { router } = open(accepted(PAST));
    await card();

    await act(() =>
      router.navigate(INSPECTOR_PATH, { state: { updated: true } }),
    );

    expect(screen.queryByText(SENT_NOTICE)).toBeNull();
  });

  it('tira o aviso na primeira ação num cartão', async () => {
    const { router, user } = open(accepted(PAST));
    const civic = await card();
    await act(() =>
      router.navigate(INSPECTOR_PATH, { state: REPORT_SENT_STATE }),
    );
    await present(() => screen.queryByText(SENT_NOTICE));

    await user.click(civic.getByRole('button', { name: CANCEL }));

    await waitFor(() => expect(screen.queryByText(SENT_NOTICE)).toBeNull());
  });
});
