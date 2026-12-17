import type { components } from '../../api/schema';

type Listing = components['schemas']['ListingResponseDto'];

const WHOLE_PRICE = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});
const PRICE_WITH_CENTS = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});
const NUMBER = new Intl.NumberFormat('pt-BR');

/**
 * Preço em reais a partir dos centavos: "R$ 98.900" (sem casas quando os
 * centavos são 0) ou "R$ 98.900,50". O Intl põe um espaço sem quebra entre
 * o "R$" e o número.
 */
export function formatPrice(priceCents: number): string {
  const format = priceCents % 100 === 0 ? WHOLE_PRICE : PRICE_WITH_CENTS;
  return format.format(priceCents / 100);
}

/** Quilometragem: "54.000 km". */
export function formatMileage(mileageKm: number): string {
  return `${NUMBER.format(mileageKm)} km`;
}

/** Detalhes do cartão: "2019 · 54.000 km · Boituva", ou só a cidade. */
export function listingDetails(
  item: Pick<Listing, 'vehicle' | 'city'>,
): string {
  const { vehicle, city } = item;
  if (!vehicle) return city;
  return [vehicle.year, formatMileage(vehicle.mileageKm), city].join(' · ');
}
