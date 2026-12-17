import type { components } from '../../api/schema';

type Listing = components['schemas']['ListingResponseDto'];

// Versões mínimas: a implementação vem no commit da tela.

/** Preço em reais a partir dos centavos: "R$ 98.900" ou "R$ 98.900,50". */
export function formatPrice(priceCents: number): string {
  void priceCents;
  return '';
}

/** Quilometragem: "54.000 km". */
export function formatMileage(mileageKm: number): string {
  void mileageKm;
  return '';
}

/** Detalhes do cartão: "2019 · 54.000 km · Boituva", ou só a cidade. */
export function listingDetails(
  item: Pick<Listing, 'vehicle' | 'city'>,
): string {
  void item;
  return '';
}
