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

/**
 * A cidade fixa com este nome, ou undefined se não for uma. Não diferencia
 * maiúsculas de minúsculas, como o filtro do back; o acento conta (risco 20).
 */
export function cityByName(name: string): City | undefined {
  const wanted = name.toLocaleLowerCase('pt-BR');
  return CITIES.find((city) => city.name.toLocaleLowerCase('pt-BR') === wanted);
}

/** A cidade do slug, ou Boituva quando ele é ausente ou desconhecido. */
export function cityBySlug(slug: string | null): City {
  return CITIES.find((city) => city.slug === slug) ?? DEFAULT_CITY;
}
