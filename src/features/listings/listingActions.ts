import {
  knownOr,
  LISTING_STATUSES,
  type ListingStatus,
  type Unknown,
} from '../../api/enums';

/** As ações de status de um anúncio próprio. */
export type ListingAction = 'pause' | 'activate' | 'markSold' | 'archive';

/** Um botão do cartão de Meus anúncios: os três links e as ações. */
export type ListingButton = 'view' | 'edit' | 'photos' | ListingAction;

// Record sobre o tipo do contrato: um status novo sem decisão falha o
// typecheck. O arquivado e um status desconhecido não têm botão.
const BUTTONS: Record<ListingStatus | Unknown, readonly ListingButton[]> = {
  ACTIVE: ['view', 'edit', 'photos', 'pause', 'markSold', 'archive'],
  PAUSED: ['edit', 'photos', 'activate', 'markSold', 'archive'],
  SOLD: ['edit', 'photos', 'archive'],
  ARCHIVED: [],
  UNKNOWN: [],
};

/** Os botões de um anúncio, na ordem do cartão, pelo status. */
export function listingButtons(status: unknown): readonly ListingButton[] {
  return BUTTONS[knownOr(status, LISTING_STATUSES)];
}
