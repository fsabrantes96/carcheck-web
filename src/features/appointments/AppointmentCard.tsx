import { CarIcon } from '../../components/icons/CarIcon';
import { formatSlotWhenWithMonth } from '../inspectors/slotFormat';
import { placeLine, priceLine, statusLine } from './appointmentTexts';
import { SCHEDULE_TIME_ZONE } from './scheduleTimeZone';
import type { BuyerAppointment } from './splitAppointments';
import { StatusBadge } from './StatusBadge';

/** Um pedido do comprador. `now` é o momento em que os dados chegaram. */
export function AppointmentCard({
  appointment,
  now,
}: {
  appointment: BuyerAppointment;
  now: number;
}) {
  const situation = statusLine(appointment, now);
  const place = placeLine(appointment, now);
  const price = priceLine(appointment);

  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-line bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <StatusBadge status={appointment.status} />
        <p className="text-caption-strong text-ink">
          {formatSlotWhenWithMonth(appointment.startsAt, SCHEDULE_TIME_ZONE)}
        </p>
      </div>
      <div className="flex items-center gap-3">
        <div className="flex size-14 shrink-0 items-center justify-center rounded-[10px] bg-subtle">
          <CarIcon className="size-8 text-ink-subtle" />
        </div>
        <div className="flex min-w-0 flex-col [overflow-wrap:anywhere]">
          <h3 className="text-body-strong text-ink">
            {appointment.listing.title}
          </h3>
          <p className="text-caption text-ink-muted">
            {`com ${appointment.inspector.name}`}
          </p>
        </div>
      </div>
      {situation !== null && <p className="text-body text-ink">{situation}</p>}
      {place !== null && (
        <p className="text-caption text-ink-muted [overflow-wrap:anywhere]">
          {place}
        </p>
      )}
      {price !== null && (
        <p className="border-t border-line pt-3 text-body-strong text-ink">
          {price}
        </p>
      )}
    </article>
  );
}
