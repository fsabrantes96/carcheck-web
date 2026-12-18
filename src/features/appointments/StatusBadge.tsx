import {
  APPOINTMENT_STATUSES,
  knownOr,
  type AppointmentStatus,
} from '../../api/enums';
import { STATUS_BADGES, type BadgeTone } from './appointmentTexts';

const TONES: Record<BadgeTone, { badge: string; dot: string }> = {
  warning: { badge: 'bg-warning-soft text-warning', dot: 'bg-warning' },
  verified: {
    badge: 'bg-verified-soft text-verified-dark',
    dot: 'bg-verified',
  },
  neutral: { badge: 'bg-subtle text-ink-muted', dot: 'bg-ink-subtle' },
};

/** Selo do estado do pedido, com um ponto na cor do tom. */
export function StatusBadge({ status }: { status: AppointmentStatus }) {
  const { label, tone } = STATUS_BADGES[knownOr(status, APPOINTMENT_STATUSES)];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-caption-strong ${TONES[tone].badge}`}
    >
      <span
        aria-hidden="true"
        className={`size-1.5 rounded-full ${TONES[tone].dot}`}
      />
      {label}
    </span>
  );
}
