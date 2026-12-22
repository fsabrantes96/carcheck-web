import { useId } from 'react';
import { Button } from '../../components/Button';
import { CarIcon } from '../../components/icons/CarIcon';
import { formatSlotWhenWithMonth } from '../inspectors/slotFormat';
import { canViewReport } from '../reports/reportAccess';
import { ViewReportLink } from '../reports/ViewReportLink';
import { placeLine, priceLine, statusLine } from './appointmentTexts';
import { focusOnMount } from './focusOnMount';
import { SCHEDULE_TIME_ZONE } from './scheduleTimeZone';
import type { BuyerAppointment } from './splitAppointments';
import { StatusBadge } from './StatusBadge';

/** O que o cartão mostra do cancelamento deste pedido. */
export interface CardCancel {
  confirming: boolean;
  sending: boolean;
  /** Há um envio em andamento, deste pedido ou de outro. */
  busy: boolean;
  /** A confirmação acabou de ser desfeita neste cartão. */
  kept: boolean;
  errorMessage: string | null;
  onAsk: () => void;
  onKeep: () => void;
  onConfirm: () => void;
}

/** Um pedido do comprador. `now` é o momento em que os dados chegaram. */
export function AppointmentCard({
  appointment,
  now,
  cancel,
}: {
  appointment: BuyerAppointment;
  now: number;
  cancel: CardCancel;
}) {
  const situation = statusLine(appointment, now);
  const place = placeLine(appointment, now);
  const price = priceLine(appointment);
  // Pela lista de ações, nunca pelo status.
  const canCancel = appointment.availableActions.includes('CANCEL');
  // Durante o envio a confirmação fica, mesmo que a lista nova já tenha vindo.
  const confirming = cancel.sending || (cancel.confirming && canCancel);
  const showCancel = canCancel && !confirming;
  const showViewReport = canViewReport(appointment);
  // Descreve os botões: o foco vai direto para um deles.
  const questionId = useId();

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
      {(price !== null || showCancel || showViewReport) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
          <p className="text-body-strong text-ink">{price}</p>
          {showCancel && (
            <div className="ml-auto">
              <Button
                variant="secondary"
                size="sm"
                autoFocus={cancel.kept}
                disabled={cancel.busy}
                onClick={cancel.onAsk}
              >
                Cancelar pedido
              </Button>
            </div>
          )}
          {showViewReport && (
            <div className="ml-auto">
              <ViewReportLink id={appointment.id} />
            </div>
          )}
        </div>
      )}
      {confirming && (
        <div className="flex flex-col gap-3 border-t border-line pt-3">
          <p id={questionId} className="text-body text-ink">
            Quer mesmo cancelar este pedido?
          </p>
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              variant="secondary"
              size="sm"
              autoFocus
              aria-describedby={questionId}
              disabled={cancel.sending}
              onClick={cancel.onKeep}
            >
              Não, manter pedido
            </Button>
            <Button
              size="sm"
              aria-describedby={questionId}
              disabled={cancel.sending}
              onClick={cancel.onConfirm}
            >
              {cancel.sending ? 'Cancelando…' : 'Sim, cancelar'}
            </Button>
          </div>
        </div>
      )}
      {cancel.errorMessage !== null && (
        <p
          role="alert"
          tabIndex={-1}
          ref={focusOnMount}
          className="text-body text-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {cancel.errorMessage}
        </p>
      )}
    </article>
  );
}
