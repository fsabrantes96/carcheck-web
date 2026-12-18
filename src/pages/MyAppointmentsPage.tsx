import { useQuery } from '@tanstack/react-query';
import { Button } from '../components/Button';
import { ButtonLink } from '../components/ButtonLink';
import { LoadingState } from '../components/LoadingState';
import { SiteHeader } from '../components/SiteHeader';
import { AppointmentCard } from '../features/appointments/AppointmentCard';
import { appointmentsErrorMessage } from '../features/appointments/appointmentsErrorMessage';
import {
  APPOINTMENTS_LIMIT,
  appointmentsQuery,
} from '../features/appointments/appointmentsQuery';
import { HowItWorks } from '../features/appointments/HowItWorks';
import {
  splitAppointments,
  type BuyerAppointment,
} from '../features/appointments/splitAppointments';
import { LISTINGS_PATH } from '../features/listings/listingsParams';

function Section({
  id,
  title,
  items,
  now,
}: {
  id: string;
  title: string;
  items: BuyerAppointment[];
  now: number;
}) {
  if (items.length === 0) return null;
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3">
      <h2 id={id} className="text-title-2 text-ink">
        {title}
      </h2>
      {items.map((appointment) => (
        <AppointmentCard
          key={appointment.id}
          appointment={appointment}
          now={now}
        />
      ))}
    </section>
  );
}

/**
 * Pedidos de avaliação do comprador (exige login). O "agora" que separa os
 * pedidos e vence os prazos é o momento em que os dados chegaram
 * (dataUpdatedAt); a consulta busca de novo a cada visita.
 */
export function MyAppointmentsPage() {
  const {
    data,
    dataUpdatedAt,
    error,
    isError,
    isPending,
    isFetching,
    refetch,
  } = useQuery(appointmentsQuery());
  // A resposta é a união dos três papéis; com as=BUYER só vêm os do comprador.
  const mine = data?.items.filter((item) => item.myRole === 'BUYER') ?? [];
  const { upcoming, past } = splitAppointments(mine, dataUpdatedAt);

  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex max-w-312 flex-col gap-5 px-6 py-6">
        <div className="flex flex-col gap-1">
          <h1 className="text-title-1 text-ink">Meus agendamentos</h1>
          <p className="text-body text-ink-muted">
            Seus pedidos de avaliação, dos próximos aos anteriores.
          </p>
        </div>
        <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
          <div className="flex flex-col gap-5">
            {isError && (
              <div className="flex flex-col items-start gap-3">
                <p role="alert" className="text-body text-danger">
                  {appointmentsErrorMessage(error)}
                </p>
                <Button onClick={() => void refetch()} disabled={isFetching}>
                  Tentar de novo
                </Button>
              </div>
            )}

            {isPending && <LoadingState />}

            {data && data.total > data.items.length && (
              <p className="text-body text-ink-muted">
                {`Mostrando os ${APPOINTMENTS_LIMIT} pedidos mais recentes.`}
              </p>
            )}

            {data && mine.length === 0 && (
              <div className="flex flex-col items-start gap-3">
                <p className="text-body text-ink-muted">
                  Você ainda não pediu nenhuma avaliação.
                </p>
                <ButtonLink to={LISTINGS_PATH}>Ver anúncios</ButtonLink>
              </div>
            )}

            <Section
              id="upcoming-title"
              title="Próximos"
              items={upcoming}
              now={dataUpdatedAt}
            />
            <Section
              id="past-title"
              title="Anteriores"
              items={past}
              now={dataUpdatedAt}
            />
          </div>
          <HowItWorks />
        </div>
      </main>
    </>
  );
}
