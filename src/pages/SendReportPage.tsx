import { useQuery } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router';
import { Button } from '../components/Button';
import { LoadingState } from '../components/LoadingState';
import { SiteHeader } from '../components/SiteHeader';
import { TextLink } from '../components/TextLink';
import { appointmentsErrorMessage } from '../features/appointments/appointmentsErrorMessage';
import { appointmentsViewPath } from '../features/appointments/appointmentsPaths';
import { appointmentDetailQuery } from '../features/appointments/appointmentsQuery';
import { SCHEDULE_TIME_ZONE } from '../features/appointments/scheduleTimeZone';
import { isUuid } from '../features/forms/uuid';
import { formatDeadline } from '../features/inspectors/slotFormat';
import { reportAccess } from '../features/reports/reportAccess';
import { isAppointmentNotFound } from '../features/reports/reportErrorMessage';
import { ReportFormLayout } from '../features/reports/ReportFormLayout';
import { REPORT_SENT_STATE } from '../features/reports/reportPaths';

const TITLE_ID = 'send-report-title';
const LOAD_ERROR = 'Não foi possível carregar a avaliação. Tente de novo.';

function Message({ children }: { children: string }) {
  return <p className="text-body text-ink-muted">{children}</p>;
}

/**
 * Tela em que o avaliador envia o laudo de uma avaliação (exige login). O
 * agendamento vem de `GET /appointments/{id}`; quem decide o que aparece é o
 * `reportAccess`, o mesmo das entradas "Enviar laudo" dos cartões.
 */
export function SendReportPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const validId = isUuid(id);
  const { data, dataUpdatedAt, error, isPending, isFetching, refetch } =
    useQuery({ ...appointmentDetailQuery(id), enabled: validId });

  function content() {
    // Antes do dado: o erro vale mesmo com um agendamento antigo em cache, que
    // pode ter deixado de existir para quem pergunta. Qualquer outro erro com o
    // dado em mãos deixa o formulário como está.
    if (!validId || isAppointmentNotFound(error)) {
      return <Message>Não encontramos esta avaliação.</Message>;
    }
    if (data === undefined) {
      if (isPending) return <LoadingState />;
      return (
        <div className="flex flex-col items-start gap-3">
          <p role="alert" className="text-body text-danger">
            {appointmentsErrorMessage(error, LOAD_ERROR)}
          </p>
          <Button onClick={() => void refetch()} disabled={isFetching}>
            Tentar de novo
          </Button>
        </div>
      );
    }
    // O "agora" é quando os dados chegaram, não o relógio lido no render.
    const access = reportAccess(data, dataUpdatedAt);
    switch (access.kind) {
      case 'not-inspector':
        return <Message>Só o avaliador pode enviar o laudo.</Message>;
      case 'sent':
        return <Message>O laudo desta avaliação já foi enviado.</Message>;
      case 'unavailable':
        return <Message>Esta avaliação não pode receber laudo.</Message>;
      case 'too-early':
        return (
          <Message>
            {`O laudo pode ser enviado a partir de ${formatDeadline(access.startsAt, SCHEDULE_TIME_ZONE)}.`}
          </Message>
        );
      case 'form':
        return (
          <ReportFormLayout
            key={access.appointment.id}
            appointment={access.appointment}
            labelledBy={TITLE_ID}
            onSent={() =>
              void navigate(appointmentsViewPath('INSPECTOR'), {
                replace: true,
                state: REPORT_SENT_STATE,
              })
            }
          />
        );
    }
  }

  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex max-w-312 flex-col gap-5 px-6 py-6">
        <TextLink to={appointmentsViewPath('INSPECTOR')}>
          Voltar para Pedidos para avaliar
        </TextLink>
        <h1 id={TITLE_ID} className="text-title-1 text-ink">
          Laudo da avaliação
        </h1>
        {content()}
      </main>
    </>
  );
}
