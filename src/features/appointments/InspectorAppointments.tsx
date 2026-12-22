import { useQuery } from '@tanstack/react-query';
import { useLocation } from 'react-router';
import { Button } from '../../components/Button';
import { LoadingState } from '../../components/LoadingState';
import { TextLink } from '../../components/TextLink';
import { AGENDA_PATH } from '../agenda/agendaPaths';
import { INSPECTOR_PROFILE_PATH } from '../inspectors/inspectorProfilePaths';
import { isReportSentState } from '../reports/reportPaths';
import { appointmentsErrorMessage } from './appointmentsErrorMessage';
import {
  APPOINTMENTS_LIMIT,
  inspectorAppointmentsQuery,
} from './appointmentsQuery';
import { focusOnMount } from './focusOnMount';
import { HowItWorks } from './HowItWorks';
import { InspectorAppointmentCard } from './InspectorAppointmentCard';
import type { InspectorAppointment } from './inspectorTexts';
import { splitAppointments } from './splitAppointments';
import { useInspectorActions } from './useInspectorActions';

const STEPS = [
  'O vendedor aprova o pedido primeiro.',
  'Depois, você tem até 24 h para aceitar ou recusar.',
  'Com a avaliação confirmada, o comprador e o vendedor levam o carro ao seu endereço.',
  'O comprador paga direto a você no dia.',
  'Depois da avaliação, você envia o laudo por aqui.',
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
  items: InspectorAppointment[];
  now: number;
  actions: ReturnType<typeof useInspectorActions>;
}) {
  const { confirming, sending, kept, outcome } = actions;
  if (items.length === 0) return null;
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3">
      <h2 id={id} className="text-title-2 text-ink">
        {title}
      </h2>
      {items.map((appointment) => (
        <InspectorAppointmentCard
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
            onAccept: () => actions.run(appointment.id, 'accept'),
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
 * Pedidos em que o usuário é o avaliador. O "agora" que separa os pedidos e
 * vence os prazos é o momento em que os dados chegaram (dataUpdatedAt).
 */
export function InspectorAppointments() {
  const {
    data,
    dataUpdatedAt,
    error,
    isError,
    isPending,
    isFetching,
    refetch,
  } = useQuery(inspectorAppointmentsQuery());
  // A resposta é a união dos três papéis; com as=INSPECTOR só vêm os do
  // avaliador.
  const mine = data?.items.filter((item) => item.myRole === 'INSPECTOR') ?? [];
  const { upcoming, past } = splitAppointments(mine, dataUpdatedAt);
  const actions = useInspectorActions();
  const { outcome } = actions;
  // O aviso de quem chegou do envio do laudo some na primeira ação num cartão.
  const location = useLocation();
  const sentNotice = !actions.touched && isReportSentState(location.state);
  // O erro de um pedido que saiu da lista não tem cartão: aparece no topo.
  const orphanError =
    outcome?.type === 'error' && !mine.some((item) => item.id === outcome.id)
      ? outcome.message
      : null;

  return (
    <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap gap-4">
          <TextLink to={AGENDA_PATH}>Ver minha agenda</TextLink>
          <TextLink to={INSPECTOR_PROFILE_PATH}>
            Meu perfil de avaliador
          </TextLink>
        </div>

        {sentNotice && (
          <p
            role="status"
            tabIndex={-1}
            ref={focusOnMount}
            className="rounded-xl bg-verified-soft p-4 text-body text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Laudo enviado. A avaliação foi concluída.
          </p>
        )}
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
            Nenhum pedido para você avaliar ainda.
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
