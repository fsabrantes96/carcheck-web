import { cityBySlug, type City } from './cities';

/** Anúncios por página. */
export const PAGE_SIZE = 12;
/** O back só aceita page de 1 a 200. */
export const MAX_PAGE = 200;

export const LISTINGS_PATH = '/anuncios';

// Só dígitos, sem zero à esquerda: "01", "1.0", "1e2", "+2" e " 2" valem 1.
const PAGE_PATTERN = /^[1-9]\d{0,2}$/;

/** A `pagina` da URL; o que for ausente ou inválido vale 1. */
export function parsePage(searchParams: URLSearchParams): number {
  const raw = searchParams.get('pagina');
  const page = raw !== null && PAGE_PATTERN.test(raw) ? Number(raw) : 1;
  return page <= MAX_PAGE ? page : 1;
}

/** Cidade e página da URL; o que for ausente ou inválido vira Boituva e 1. */
export function parseListingsParams(searchParams: URLSearchParams): {
  city: City;
  page: number;
} {
  return {
    city: cityBySlug(searchParams.get('cidade')),
    page: parsePage(searchParams),
  };
}

/** Caminho do detalhe de um anúncio. */
export function listingPath(id: string): string {
  return `${LISTINGS_PATH}/${id}`;
}

/** Último trecho do caminho da tela de pedir avaliação de um anúncio. */
export const REQUEST_EVALUATION_SEGMENT = 'pedir-avaliacao';

/** Caminho da tela de pedir avaliação de um anúncio. */
export function requestEvaluationPath(id: string): string {
  return `${listingPath(id)}/${REQUEST_EVALUATION_SEGMENT}`;
}

/** Caminho da lista; a página 1 não leva `pagina`. */
export function listingsPath(city: City, page = 1): string {
  const params = new URLSearchParams({ cidade: city.slug });
  if (page > 1) params.set('pagina', String(page));
  return `${LISTINGS_PATH}?${params.toString()}`;
}
