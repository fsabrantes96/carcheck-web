import { CarIcon } from '../../components/icons/CarIcon';
import {
  ENDED_LINE,
  inspectorPriceLine,
  type InspectorAppointment,
} from '../appointments/inspectorTexts';
import { SCHEDULE_TIME_ZONE } from '../appointments/scheduleTimeZone';
import { formatTimeRange } from './week';

/** Uma avaliação da agenda, sem ações. `now` é quando os dados chegaram. */
export function AgendaItem({
  appointment,
  now,
}: {
  appointment: InspectorAppointment;
  now: number;
}) {
  const price = inspectorPriceLine(appointment);
  // ACCEPTED nunca sai do estado (risco 91 do carcheck-api): quem diz que já
  // passou é o relógio.
  const ended = Date.parse(appointment.endsAt) <= now;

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
    </article>
  );
}
