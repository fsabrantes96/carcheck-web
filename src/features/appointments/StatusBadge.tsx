import {
  APPOINTMENT_STATUSES,
  knownOr,
  type AppointmentStatus,
} from '../../api/enums';
import { STATUS_BADGES, type BadgeTone } from './appointmentTexts';

const TONES: Record<BadgeTone, string> = {
  warning: 'bg-warning-soft text-warning',
  verified: 'bg-verified-soft text-verified-dark',
  neutral: 'bg-subtle text-ink-muted',
};

/** Selo do estado do pedido; o tom de aviso leva um ponto na cor. */
export function StatusBadge({ status }: { status: AppointmentStatus }) {
  const { label, tone } = STATUS_BADGES[knownOr(status, APPOINTMENT_STATUSES)];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-caption-strong ${TONES[tone]}`}
    >
      {tone === 'warning' && (
        <span aria-hidden="true" className="size-1.5 rounded-full bg-warning" />
      )}
      {label}
    </span>
  );
}
