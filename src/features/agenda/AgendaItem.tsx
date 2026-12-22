import { CarIcon } from '../../components/icons/CarIcon';
import {
  ENDED_LINE,
  inspectorPriceLine,
  type InspectorAppointment,
} from '../appointments/inspectorTexts';
import { SCHEDULE_TIME_ZONE } from '../appointments/scheduleTimeZone';
import { hasReportEntry, reportAccess } from '../reports/reportAccess';
import { ReportEntry } from '../reports/ReportEntry';
import { formatTimeRange } from './week';

/**
 * Uma avaliação da agenda. A única ação é a entrada "Enviar laudo", que vem de
 * `availableActions`. `now` é quando os dados chegaram.
 */
export function AgendaItem({
  appointment,
  now,
}: {
  appointment: InspectorAppointment;
  now: number;
}) {
  const price = inspectorPriceLine(appointment);
  // O fim do horário não muda o status: a avaliação segue em ACCEPTED até o
  // laudo ser enviado, ou até o cancelamento (risco 91 do carcheck-api). Quem
  // diz que o horário já passou é o relógio.
  const ended = Date.parse(appointment.endsAt) <= now;
  const showReport = hasReportEntry(reportAccess(appointment, now));

  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-line bg-card p-4">
      <p className="text-caption-strong text-ink">
        {formatTimeRange(
          appointment.startsAt,
          appointment.endsAt,
          SCHEDULE_TIME_ZONE,
        )}
      </p>
      <div className="flex items-center gap-3">
        <div className="flex size-14 shrink-0 items-center justify-center rounded-[10px] bg-subtle">
          <CarIcon className="size-8 text-ink-subtle" />
        </div>
        <div className="flex min-w-0 flex-col [overflow-wrap:anywhere]">
          <h3 className="text-body-strong text-ink">
            {appointment.listing.title}
          </h3>
          <p className="text-caption text-ink-muted">
            {`Comprador: ${appointment.buyer.name}`}
          </p>
          <p className="text-caption text-ink-muted">
            {`Vendedor: ${appointment.seller.name}`}
          </p>
        </div>
      </div>
      {ended && <p className="text-body text-ink">{ENDED_LINE}</p>}
      {price !== null && (
        <p className="border-t border-line pt-3 text-body-strong text-ink">
          {price}
        </p>
      )}
      {showReport && (
        <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-3">
          <ReportEntry appointment={appointment} now={now} />
        </div>
      )}
    </article>
  );
}
