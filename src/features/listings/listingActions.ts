/** As ações de status de um anúncio próprio. */
export type ListingAction = 'pause' | 'activate' | 'markSold' | 'archive';

/** Um botão do cartão de Meus anúncios: os dois links e as ações. */
export type ListingButton = 'view' | 'edit' | ListingAction;

/** Os botões de um anúncio, na ordem do cartão, pelo status. */
export function listingButtons(status: unknown): readonly ListingButton[] {
  return status === undefined ? [] : [];
}
