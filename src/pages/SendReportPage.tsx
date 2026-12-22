import { useQuery } from '@tanstack/react-query';
import { useCallback, useEffect, useRef } from 'react';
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
import { ViewReportLink } from '../features/reports/ViewReportLink';

const TITLE_ID = 'send-report-title';
const LOAD_ERROR = 'Não foi possível carregar a avaliação. Tente de novo.';

function Message({
  children,
  focusRef,
}: {
  children: string;
  focusRef: (element: HTMLElement | null) => void;
}) {
  return (
    <p
      tabIndex={-1}
      ref={focusRef}
      className="text-body text-ink-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      {children}
    </p>
  );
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

  const notFound = !validId || isAppointmentNotFound(error);
  // O "agora" é quando os dados chegaram, não o relógio lido no render.
  const access =
    !notFound && data !== undefined ? reportAccess(data, dataUpdatedAt) : null;

  // O formulário estava na tela no commit anterior: se uma mensagem toma o
  // lugar dele (um envio que falhou ou uma busca nova), o foco que estava
  // nele se perdeu. O ref da mensagem roda antes deste efeito, então ainda
  // lê o valor anterior. Abrir a tela direto numa mensagem não move o foco.
  const formShown = useRef(false);
  useEffect(() => {
    formShown.current = access?.kind === 'form';
  });
  const focusIfReplacedForm = useCallback((element: HTMLElement | null) => {
    if (formShown.current) element?.focus();
  }, []);

  function content() {
    // Antes do dado: o erro vale mesmo com um agendamento antigo em cache, que
    // pode ter deixado de existir para quem pergunta. Qualquer outro erro com o
    // dado em mãos deixa o formulário como está.
    if (notFound) {
      return (
        <Message focusRef={focusIfReplacedForm}>
          Não encontramos esta avaliação.
        </Message>
      );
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
    if (access === null) return null;
    const focusRef = focusIfReplacedForm;
    switch (access.kind) {
      case 'not-inspector':
        return (
          <Message focusRef={focusRef}>
            Só o avaliador pode enviar o laudo.
          </Message>
        );
      case 'sent':
        return (
          <div className="flex flex-col items-start gap-3">
            <Message focusRef={focusRef}>
              O laudo desta avaliação já foi enviado.
            </Message>
            <ViewReportLink id={data.id} />
          </div>
        );
      case 'unavailable':
        return (
          <Message focusRef={focusRef}>
            Esta avaliação não pode receber laudo.
          </Message>
        );
      case 'too-early':
        return (
          <Message focusRef={focusRef}>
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
