import {
  knownOr,
  LISTING_STATUSES,
  type ListingStatus,
  type Unknown,
} from '../../api/enums';

/** As ações de status de um anúncio próprio. */
export type ListingAction = 'pause' | 'activate' | 'markSold' | 'archive';

/** Um botão do cartão de Meus anúncios: os dois links e as ações. */
export type ListingButton = 'view' | 'edit' | ListingAction;

// Record sobre o tipo do contrato: um status novo sem decisão falha o
// typecheck. O arquivado e um status desconhecido não têm botão.
const BUTTONS: Record<ListingStatus | Unknown, readonly ListingButton[]> = {
  ACTIVE: ['view', 'edit', 'pause', 'markSold', 'archive'],
  PAUSED: ['edit', 'activate', 'markSold', 'archive'],
  SOLD: ['edit', 'archive'],
  ARCHIVED: [],
  UNKNOWN: [],
};

/** Os botões de um anúncio, na ordem do cartão, pelo status. */
export function listingButtons(status: unknown): readonly ListingButton[] {
  return BUTTONS[knownOr(status, LISTING_STATUSES)];
}
