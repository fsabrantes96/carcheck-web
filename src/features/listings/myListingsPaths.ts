/** Os anúncios do próprio usuário. */
export const MY_LISTINGS_PATH = '/meus-anuncios';

/** O formulário de anúncio novo. */
export const NEW_LISTING_PATH = `${MY_LISTINGS_PATH}/novo`;

/** State da navegação do formulário para a lista, depois de publicar. */
export const PUBLISHED_STATE = { published: true } as const;

/** A lista foi aberta por uma publicação? */
export function isPublishedState(state: unknown): boolean {
  if (typeof state !== 'object' || state === null) return false;
  return (state as { published?: unknown }).published === true;
}
