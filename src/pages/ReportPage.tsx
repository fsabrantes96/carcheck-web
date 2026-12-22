import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router';
import { Button } from '../components/Button';
import { LoadingState } from '../components/LoadingState';
import { SiteHeader } from '../components/SiteHeader';
import { TextLink } from '../components/TextLink';
import { appointmentsErrorMessage } from '../features/appointments/appointmentsErrorMessage';
import {
  appointmentsViewPath,
  MY_APPOINTMENTS_PATH,
} from '../features/appointments/appointmentsPaths';
import {
  appointmentDetailQuery,
  appointmentReportQuery,
} from '../features/appointments/appointmentsQuery';
import { SCHEDULE_TIME_ZONE } from '../features/appointments/scheduleTimeZone';
import { isUuid } from '../features/forms/uuid';
import { formatDateTimeWithYear } from '../features/inspectors/slotFormat';
import { ReportDetails } from '../features/reports/ReportDetails';
import {
  isAppointmentNotFound,
  isReportNotFound,
} from '../features/reports/reportErrorMessage';
import { SummaryLine } from '../features/reports/SummaryLine';

const LOAD_ERROR = 'Não foi possível carregar o laudo. Tente de novo.';
const WARNING =
  'O laudo mostra o que o avaliador viu no dia da avaliação. Ele não é garantia do carro.';

function Message({ children }: { children: string }) {
  return <p className="text-body text-ink-muted">{children}</p>;
}

/**
 * O laudo de uma avaliação, para o comprador, o vendedor e o avaliador (exige
 * login). Só leitura: o agendamento e o laudo são buscados em paralelo.
 */
export function ReportPage() {
  const { id = '' } = useParams();
  const validId = isUuid(id);
  const detail = useQuery({ ...appointmentDetailQuery(id), enabled: validId });
  const report = useQuery({ ...appointmentReportQuery(id), enabled: validId });

  // O REPORT_NOT_FOUND também é um 404: é separado antes, pelo code.
  const noReport = isReportNotFound(report.error);
  // Vale mesmo com dado antigo em cache: o agendamento pode ter deixado de
  // existir para quem pergunta.
  const notFound =
    !validId ||
    isAppointmentNotFound(detail.error) ||
    (!noReport && isAppointmentNotFound(report.error));

  function content() {
    if (notFound) return <Message>Não encontramos esta avaliação.</Message>;
    if (noReport) return <Message>Esta avaliação não tem laudo.</Message>;
    if (detail.data === undefined || report.data === undefined) {
      // Só o erro de quem não tem dado: uma busca nova que falha não conta.
      const error =
        (detail.data === undefined ? detail.error : null) ??
        (report.data === undefined ? report.error : null);
      if (error === null) return <LoadingState />;
      return (
        <div className="flex flex-col items-start gap-3">
          <p role="alert" className="text-body text-danger">
            {appointmentsErrorMessage(error, LOAD_ERROR)}
          </p>
          <Button
            disabled={detail.isFetching || report.isFetching}
            onClick={() => {
              void detail.refetch();
              void report.refetch();
            }}
          >
            Tentar de novo
          </Button>
        </div>
      );
    }

    const appointment = detail.data;
    const when = formatDateTimeWithYear(
      appointment.startsAt,
      SCHEDULE_TIME_ZONE,
    );
    const sentAt = formatDateTimeWithYear(
      report.data.submittedAt,
      SCHEDULE_TIME_ZONE,
    );
    return (
      <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
        <ReportDetails report={report.data} />
        <aside className="flex min-w-0 flex-col gap-5 lg:sticky lg:top-6">
          <section
            aria-labelledby="report-summary-title"
            className="flex flex-col gap-3 rounded-2xl border border-line bg-card p-6"
          >
            <h2 id="report-summary-title" className="text-title-2 text-ink">
              Avaliação
            </h2>
            <dl className="flex flex-col gap-3">
              <SummaryLine label="Carro" value={appointment.listing.title} />
              <SummaryLine
                label="Avaliador"
                value={appointment.inspector.name}
              />
              <SummaryLine label="Comprador" value={appointment.buyer.name} />
              <SummaryLine label="Vendedor" value={appointment.seller.name} />
              {when !== '' && <SummaryLine label="Quando" value={when} />}
              {sentAt !== '' && (
                <SummaryLine label="Laudo enviado em" value={sentAt} />
              )}
            </dl>
          </section>
          <p className="rounded-xl bg-warning-soft p-3 text-caption text-ink">
            {WARNING}
          </p>
        </aside>
      </div>
    );
  }

  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex max-w-312 flex-col gap-5 px-6 py-6">
        <TextLink
          to={
            detail.data === undefined
              ? MY_APPOINTMENTS_PATH
              : appointmentsViewPath(detail.data.myRole)
          }
        >
          Voltar para Meus agendamentos
        </TextLink>
        <h1 className="text-title-1 text-ink">Laudo da avaliação</h1>
        {content()}
      </main>
    </>
  );
}
