import { ApiError, hasCode } from '../../api/errors';
import { listingsErrorMessage } from './listingsErrorMessage';

const GENERIC = 'Não foi possível carregar o anúncio. Tente de novo.';

/**
 * O anúncio não existe ou não está mais à venda. O back responde o mesmo 404
 * LISTING_NOT_FOUND para vendido, pausado, arquivado e inexistente, e 400
 * INVALID_ID para um id que não é uuid. Decide pelo code; um code
 * desconhecido com status 404 também vale.
 */
export function isListingNotFound(error: unknown): boolean {
  if (!(error instanceof ApiError)) return false;
  // Lido antes: o hasCode é type guard e, no ramo falso, o TypeScript
  // estreita o error para never.
  const { status } = error;
  return (
    hasCode(error, 'LISTING_NOT_FOUND') ||
    hasCode(error, 'INVALID_ID') ||
    status === 404
  );
}

/** Mensagem do alerta do detalhe: a da lista, com a genérica trocada. */
export function listingDetailErrorMessage(error: unknown): string {
  return listingsErrorMessage(error, GENERIC);
}
