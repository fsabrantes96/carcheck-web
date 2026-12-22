import { useId } from 'react';
import { Button } from '../../components/Button';
import { CarIcon } from '../../components/icons/CarIcon';
import { formatSlotWhenWithMonth } from '../inspectors/slotFormat';
import { canViewReport } from '../reports/reportAccess';
import { ViewReportLink } from '../reports/ViewReportLink';
import { placeLine } from './appointmentTexts';
import { focusOnMount } from './focusOnMount';
import { SCHEDULE_TIME_ZONE } from './scheduleTimeZone';
import type { SellerAction } from './sellerActionMessage';
import {
  SELLER_BADGES,
  sellerStatusLine,
  type SellerAppointment,
} from './sellerTexts';
import { StatusBadge } from './StatusBadge';
import type { SellerConfirmation } from './useSellerActions';

/** O que o cartão mostra das ações do vendedor neste pedido. */
export interface CardActions {
  confirming: SellerConfirmation | null;
  /** O envio em andamento deste pedido. */
  sending: SellerAction | null;
  /** Há um envio em andamento, deste pedido ou de outro. */
  busy: boolean;
  /** A confirmação desta ação acabou de ser desfeita neste cartão. */
  kept: SellerConfirmation | null;
  errorMessage: string | null;
  onApprove: () => void;
  onAsk: (action: SellerConfirmation) => void;
  onKeep: () => void;
  onConfirm: (action: SellerConfirmation) => void;
}

const CONFIRMATIONS: Record<
  SellerConfirmation,
  { question: string; no: string; yes: string; sending: string }
> = {
  decline: {
    question: 'Quer mesmo recusar este pedido?',
    no: 'Não, voltar',
    yes: 'Sim, recusar',
    sending: 'Recusando…',
  },
  cancel: {
    question: 'Quer mesmo cancelar esta avaliação?',
    no: 'Não, manter',
    yes: 'Sim, cancelar',
    sending: 'Cancelando…',
  },
};

/** Um pedido num anúncio do vendedor. `now` é quando os dados chegaram. */
export function SellerAppointmentCard({
  appointment,
  now,
  actions,
}: {
  appointment: SellerAppointment;
  now: number;
  actions: CardActions;
}) {
  const situation = sellerStatusLine(appointment, now);
  const place = placeLine(appointment, now);
  // Pela lista de ações, nunca pelo status.
  const { availableActions } = appointment;
  const canDecline = availableActions.includes('SELLER_DECLINE');
  const canCancel = availableActions.includes('CANCEL');
  const approving = actions.sending === 'accept';
  // Durante o envio a confirmação fica, mesmo que a lista nova já tenha vindo.
  const stillAsking =
    (actions.confirming === 'decline' && canDecline) ||
    (actions.confirming === 'cancel' && canCancel);
  const confirming =
    stillAsking || actions.sending === actions.confirming
      ? actions.confirming
      : null;
  const confirmation = confirming === null ? null : CONFIRMATIONS[confirming];
  const idle = confirming === null;
  const showDecline = idle && canDecline;
  const showApprove =
    idle && (approving || availableActions.includes('SELLER_ACCEPT'));
  const showCancel = idle && !approving && canCancel;
  const showViewReport = canViewReport(appointment);
  // Descreve os botões: o foco vai direto para um deles.
  const questionId = useId();

  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-line bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <StatusBadge status={appointment.status} badges={SELLER_BADGES} />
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
            {`Avaliador: ${appointment.inspector.name}`}
          </p>
          <p className="text-caption text-ink-muted">
            {`Comprador: ${appointment.buyer.name}`}
          </p>
        </div>
      </div>
      {situation !== null && <p className="text-body text-ink">{situation}</p>}
      {place !== null && (
        <p className="text-caption text-ink-muted [overflow-wrap:anywhere]">
          {place}
        </p>
      )}
      {(showDecline || showApprove || showCancel || showViewReport) && (
        <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-3">
          {showDecline && (
            <Button
              variant="secondary"
              size="sm"
              autoFocus={actions.kept === 'decline'}
              disabled={actions.busy}
              onClick={() => actions.onAsk('decline')}
            >
              Recusar
            </Button>
          )}
          {showApprove && (
            <Button
              size="sm"
              disabled={actions.busy}
              onClick={actions.onApprove}
            >
              {approving ? 'Aprovando…' : 'Aprovar'}
            </Button>
          )}
          {showCancel && (
            <Button
              variant="secondary"
              size="sm"
              autoFocus={actions.kept === 'cancel'}
              disabled={actions.busy}
              onClick={() => actions.onAsk('cancel')}
            >
              Cancelar avaliação
            </Button>
          )}
          {showViewReport && <ViewReportLink id={appointment.id} />}
        </div>
      )}
      {confirming !== null && confirmation !== null && (
        <div className="flex flex-col gap-3 border-t border-line pt-3">
          <p id={questionId} className="text-body text-ink">
            {confirmation.question}
          </p>
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              variant="secondary"
              size="sm"
              autoFocus
              aria-describedby={questionId}
              disabled={actions.busy}
              onClick={actions.onKeep}
            >
              {confirmation.no}
            </Button>
            <Button
              size="sm"
              aria-describedby={questionId}
              disabled={actions.busy}
              onClick={() => actions.onConfirm(confirming)}
            >
              {actions.sending === confirming
                ? confirmation.sending
                : confirmation.yes}
            </Button>
          </div>
        </div>
      )}
      {actions.errorMessage !== null && (
        <p
          role="alert"
          tabIndex={-1}
          ref={focusOnMount}
          className="text-body text-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {actions.errorMessage}
        </p>
      )}
    </article>
  );
}
