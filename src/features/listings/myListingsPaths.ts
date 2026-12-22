/** Os anúncios do próprio usuário. */
export const MY_LISTINGS_PATH = '/meus-anuncios';

/** O formulário de anúncio novo. */
export const NEW_LISTING_PATH = `${MY_LISTINGS_PATH}/novo`;

/** O formulário de edição de um anúncio próprio. */
export function editListingPath(id: string): string {
  return `${MY_LISTINGS_PATH}/${id}/editar`;
}

/** A tela de fotos de um anúncio próprio. */
export function listingPhotosPath(id: string): string {
  return `${MY_LISTINGS_PATH}/${id}/fotos`;
}

/** State da navegação do formulário para a lista, depois de salvar. */
export const UPDATED_STATE = { updated: true } as const;

/** A lista foi aberta por uma edição salva? */
export function isUpdatedState(state: unknown): boolean {
  if (typeof state !== 'object' || state === null) return false;
  return (state as { updated?: unknown }).updated === true;
}

/** State da navegação do formulário para a tela de fotos, depois de publicar. */
export const PUBLISHED_STATE = { published: true } as const;

/** A tela de fotos foi aberta por uma publicação? */
export function isPublishedState(state: unknown): boolean {
  if (typeof state !== 'object' || state === null) return false;
  return (state as { published?: unknown }).published === true;
}
