import { useSearchParams } from 'react-router';
import { SiteHeader } from '../components/SiteHeader';
import { appointmentsView } from '../features/appointments/appointmentsPaths';
import { BuyerAppointments } from '../features/appointments/BuyerAppointments';
import { SellerAppointments } from '../features/appointments/SellerAppointments';
import { ViewTabs } from '../features/appointments/ViewTabs';

const SUBTITLES = {
  BUYER: 'Seus pedidos de avaliação, dos próximos aos anteriores.',
  SELLER:
    'Pedidos de avaliação nos seus anúncios, dos próximos aos anteriores.',
};

/**
 * Agendamentos do comprador e do vendedor (exige login). O query param `visao`
 * escolhe a aba, e só a consulta da aba ativa roda.
 */
export function MyAppointmentsPage() {
  const [searchParams] = useSearchParams();
  const view = appointmentsView(searchParams);

  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex max-w-312 flex-col gap-5 px-6 py-6">
        <div className="flex flex-col gap-1">
          <h1 className="text-title-1 text-ink">Meus agendamentos</h1>
          <p className="text-body text-ink-muted">{SUBTITLES[view]}</p>
        </div>
        <ViewTabs view={view} />
        {view === 'SELLER' ? <SellerAppointments /> : <BuyerAppointments />}
      </main>
    </>
  );
}
