import { screen, waitFor, within } from '@testing-library/react';
import { tokenStore } from '../api/tokenStore';
import { sendReportPath } from '../features/reports/reportPaths';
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

// Segunda 21/12 às 22:30 em São Paulo, e já dia 22 em UTC.
const NOW = '2026-12-22T01:30:00.000Z';
const SEND = 'Enviar laudo';
// Segunda 21/12, das 17:00 às 18:00 em São Paulo.
const STARTED = '2026-12-21T20:00:00.000Z';
// Terça 22/12, das 08:00 às 09:00 em São Paulo.
const COMING = '2026-12-22T11:00:00.000Z';

function evaluation(
  startsAt: string,
  overrides: Partial<InspectorAppointment> = {},
): InspectorAppointment {
  return inspectorAppointment({
    id: '2c9b7d31-4a5e-4c8f-8b12-9e0a6d5f3c74',
    status: 'ACCEPTED',
    listing: { id: 'l', title: 'Honda Civic', city: 'Boituva', state: 'SP' },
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

async function card() {
  return within(
    await present(
      () =>
        screen
          .queryByRole('heading', { level: 3, name: 'Honda Civic' })
          ?.closest('article') ?? null,
    ),
  );
}

function open(item: InspectorAppointment, startsAt = NOW) {
  vi.setSystemTime(new Date(startsAt));
  tokenStore.set(JOAO.token);
  const appointments = respondAppointments(appointmentsPage([item]));
  server.use(respondMe(JOAO.user).handler, appointments.handler);
  return renderApp('/agenda');
}

describe('entrada "Enviar laudo" na agenda', () => {
  beforeEach(() => {
    tokenStore.clear();
    // Só o Date é falso: os timers do MSW e do waitFor seguem reais.
    vi.useFakeTimers({ toFake: ['Date'] });
  });

  afterEach(() => {
    vi.useRealTimers();
    tokenStore.clear();
  });

  it('é um link para a tela do laudo quando o horário já passou', async () => {
    const item = evaluation(STARTED);
    open(item);

    const link = (await card()).getByRole('link', { name: SEND });

    expect(link).toHaveAttribute('href', sendReportPath(item.id));
  });

  it('é um link no instante exato do horário', async () => {
    open(evaluation(COMING), COMING);

    expect((await card()).getByRole('link', { name: SEND })).toBeVisible();
  });

  it('é um botão desabilitado, com o horário na descrição, antes do início', async () => {
    open(evaluation(COMING));

    const button = (await card()).getByRole('button', { name: SEND });

    expect(button).toBeDisabled();
    expect(button).toHaveAccessibleDescription(
      'O laudo pode ser enviado a partir de 22/12 às 08:00.',
    );
  });

  it('não aparece sem a ação COMPLETE_WITH_REPORT', async () => {
    open(evaluation(STARTED, { availableActions: ['CANCEL'] }));

    const civic = await card();

    expect(civic.queryByRole('link', { name: SEND })).toBeNull();
    expect(civic.queryByRole('button', { name: SEND })).toBeNull();
  });
});
