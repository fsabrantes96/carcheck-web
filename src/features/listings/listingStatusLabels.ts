import {
  knownOr,
  LISTING_STATUSES,
  type ListingStatus,
  type Unknown,
} from '../../api/enums';

// Record sobre o tipo do contrato: um status novo sem rótulo falha o typecheck.
const LABELS: Record<ListingStatus | Unknown, string> = {
  ACTIVE: 'Ativo',
  PAUSED: 'Pausado',
  SOLD: 'Vendido',
  ARCHIVED: 'Arquivado',
  UNKNOWN: 'Status não informado',
};

/** Rótulo do status, inclusive de um valor que o front não conhece. */
export function listingStatusLabel(value: unknown): string {
  return LABELS[knownOr(value, LISTING_STATUSES)];
}
