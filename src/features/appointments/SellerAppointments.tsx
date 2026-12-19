import { useQuery } from '@tanstack/react-query';
import { Button } from '../../components/Button';
import { LoadingState } from '../../components/LoadingState';
import { appointmentsErrorMessage } from './appointmentsErrorMessage';
import {
  APPOINTMENTS_LIMIT,
  sellerAppointmentsQuery,
} from './appointmentsQuery';
import { focusOnMount } from './focusOnMount';
import { HowItWorks } from './HowItWorks';
import { SellerAppointmentCard } from './SellerAppointmentCard';
import type { SellerAppointment } from './sellerTexts';
import { splitAppointments } from './splitAppointments';
import { useSellerActions } from './useSellerActions';

const STEPS = [
  'Você aprova ou recusa o pedido em até 24 h.',
  'Depois, o avaliador tem até 24 h para confirmar.',
  'Com a avaliação confirmada, você leva o carro ao endereço do avaliador no dia e horário marcados e acompanha a avaliação.',
  'O pagamento é feito pelo comprador direto ao avaliador.',
];

function Section({
  id,
  title,
  items,
  now,
  actions,
}: {
  id: string;
  title: string;
  items: SellerAppointment[];
  now: number;
  actions: ReturnType<typeof useSellerActions>;
}) {
  const { confirming, sending, kept, outcome } = actions;
  if (items.length === 0) return null;
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3">
      <h2 id={id} className="text-title-2 text-ink">
        {title}
      </h2>
      {items.map((appointment) => (
        <SellerAppointmentCard
          key={appointment.id}
          appointment={appointment}
          now={now}
          actions={{
            confirming:
              confirming?.id === appointment.id ? confirming.action : null,
            sending: sending?.id === appointment.id ? sending.action : null,
            busy: sending !== null,
            kept: kept?.id === appointment.id ? kept.action : null,
            errorMessage:
              outcome?.type === 'error' && outcome.id === appointment.id
                ? outcome.message
                : null,
            onApprove: () => actions.run(appointment.id, 'accept'),
            onAsk: (action) => actions.ask(appointment.id, action),
            onKeep: actions.keep,
            onConfirm: (action) => actions.run(appointment.id, action),
          }}
        />
      ))}
    </section>
  );
}

/**
 * Pedidos de avaliação nos anúncios do vendedor. O "agora" que separa os
 * pedidos e vence os prazos é o momento em que os dados chegaram
 * (dataUpdatedAt).
 */
export function SellerAppointments() {
  const {
    data,
    dataUpdatedAt,
    error,
    isError,
    isPending,
    isFetching,
    refetch,
  } = useQuery(sellerAppointmentsQuery());
  // A resposta é a união dos três papéis; com as=SELLER só vêm os do vendedor.
  const mine = data?.items.filter((item) => item.myRole === 'SELLER') ?? [];
  const { upcoming, past } = splitAppointments(mine, dataUpdatedAt);
  const actions = useSellerActions();
  const { outcome } = actions;
  // O erro de um pedido que saiu da lista não tem cartão: aparece no topo.
  const orphanError =
    outcome?.type === 'error' && !mine.some((item) => item.id === outcome.id)
      ? outcome.message
      : null;

  return (
    <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
      <div className="flex flex-col gap-5">
        {outcome?.type === 'success' && (
          <p
            role="status"
            tabIndex={-1}
            ref={focusOnMount}
            className="rounded-xl bg-verified-soft p-4 text-body text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {outcome.message}
          </p>
        )}
        {orphanError !== null && (
          <p
            role="alert"
            tabIndex={-1}
            ref={focusOnMount}
            className="text-body text-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {orphanError}
          </p>
        )}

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
          <p className="text-body text-ink-muted">
            Nenhum pedido de avaliação nos seus anúncios ainda.
          </p>
        )}

        <Section
          id="upcoming-title"
          title="Próximos"
          items={upcoming}
          now={dataUpdatedAt}
          actions={actions}
        />
        <Section
          id="past-title"
          title="Anteriores"
          items={past}
          now={dataUpdatedAt}
          actions={actions}
        />
      </div>
      <HowItWorks steps={STEPS} />
    </div>
  );
}
