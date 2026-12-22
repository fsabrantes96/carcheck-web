import { screen, waitFor, within } from '@testing-library/react';
import type { AppointmentStatus } from '../api/enums';
import { tokenStore } from '../api/tokenStore';
import { buttonClassName } from '../components/buttonClassName';
import {
  appointmentsPage,
  buyerAppointment,
  inspectorAppointment,
  JOAO,
  MARIA,
  respondAppointments,
  respondMe,
  sellerAppointment,
  type AppointmentsPage,
} from '../test/api';
import { renderApp } from '../test/renderApp';
import { server } from '../test/server';

const ID = '2c9b7d31-4a5e-4c8f-8b12-9e0a6d5f3c74';
const VIEW = 'Ver laudo';
const DONE = 'Avaliação concluída. O laudo já está disponível.';
const OVERRIDES = {
  id: ID,
  listing: { id: 'l', title: 'Honda Civic', city: 'Boituva', state: 'SP' },
  availableActions: [],
} as const;

interface Tab {
  name: string;
  account: typeof MARIA | typeof JOAO;
  path: string;
  item: (status: AppointmentStatus) => AppointmentsPage['items'][number];
}

const TABS: Tab[] = [
  {
    name: 'do comprador',
    account: MARIA,
    path: '/agendamentos',
    item: (status) =>
      buyerAppointment({ ...OVERRIDES, availableActions: [], status }),
  },
  {
    name: 'do vendedor',
    account: MARIA,
    path: '/agendamentos?visao=vendedor',
    item: (status) =>
      sellerAppointment({ ...OVERRIDES, availableActions: [], status }),
  },
  {
    name: 'do avaliador',
    account: JOAO,
    path: '/agendamentos?visao=avaliador',
    item: (status) =>
      inspectorAppointment({ ...OVERRIDES, availableActions: [], status }),
  },
];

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

/** O cartão do Civic, quando a lista já chegou. */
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

function open(tab: Tab, status: AppointmentStatus) {
  tokenStore.set(tab.account.token);
  const appointments = respondAppointments(
    appointmentsPage([tab.item(status)]),
  );
  server.use(respondMe(tab.account.user).handler, appointments.handler);
  return renderApp(tab.path);
}

describe('entrada "Ver laudo" em Meus agendamentos', () => {
  beforeEach(() => {
    tokenStore.clear();
  });

  afterEach(() => {
    tokenStore.clear();
  });

  describe.each(TABS)('na aba $name', (tab) => {
    it('em COMPLETED, tem o link para o laudo do pedido', async () => {
      open(tab, 'COMPLETED');
      const civic = await card();

      const link = await present(() =>
        civic.queryByRole('link', { name: VIEW }),
      );

      expect(link).toHaveAttribute('href', `/agendamentos/${ID}/laudo`);
      expect(link).toHaveClass(
        ...buttonClassName('secondary', 'sm').split(' '),
      );
    });

    it('em COMPLETED, diz que o laudo já está disponível', async () => {
      open(tab, 'COMPLETED');

      const civic = await card();

      expect(civic.queryByText(DONE)).not.toBeNull();
    });

    it.each([
      'AWAITING_SELLER',
      'REQUESTED',
      'ACCEPTED',
      'AWAITING_PAYMENT',
      'PAID',
      'REPORT_SUBMITTED',
      'DISPUTED',
      'DECLINED',
      'CANCELLED',
      'EXPIRED',
      // Status que o front não conhece; o cast é só no teste.
      'ON_HOLD' as never,
    ] as const)('em %s, não tem o link nem a frase', async (status) => {
      open(tab, status);

      const civic = await card();

      expect(
        civic.getByRole('heading', { level: 3, name: 'Honda Civic' }),
      ).toBeVisible();
      expect(civic.queryByRole('link', { name: VIEW })).toBeNull();
      expect(civic.queryByText(DONE)).toBeNull();
    });
  });

  it('no cartão do comprador, o link fica na linha do valor', async () => {
    open(TABS[0]!, 'COMPLETED');
    const civic = await card();

    const link = await present(() => civic.queryByRole('link', { name: VIEW }));

    expect(link.closest('.border-t')).toHaveTextContent('pago ao avaliador');
  });
});
