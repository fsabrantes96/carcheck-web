import type { components } from '../../api/schema';

export type City = { slug: string; name: string };

/** Todas as cidades são de SP; o back compara o nome inteiro, com acento. */
export const LISTINGS_STATE: components['schemas']['BrazilianState'] = 'SP';

/** Cidades fixas da lista. O slug vai na URL; o nome, na requisição. */
export const CITIES: readonly [City, ...City[]] = [
  { slug: 'boituva', name: 'Boituva' },
  { slug: 'tatui', name: 'Tatuí' },
  { slug: 'cerquilho', name: 'Cerquilho' },
  { slug: 'ipero', name: 'Iperó' },
];

export const DEFAULT_CITY: City = CITIES[0];

/** A cidade do slug, ou Boituva quando ele é ausente ou desconhecido. */
export function cityBySlug(slug: string | null): City {
  return CITIES.find((city) => city.slug === slug) ?? DEFAULT_CITY;
}
