import { CITIES, cityByName } from '../listings/cities';

/**
 * Nomes dos chips de cidade: a cidade do carro primeiro (com o nome da cidade
 * fixa, se for uma delas, ou como veio), depois as outras cidades fixas.
 */
export function cityChoices(listingCity: string): string[] {
  const first = cityByName(listingCity)?.name ?? listingCity;
  const others = CITIES.map((city) => city.name).filter(
    (name) => name !== first,
  );
  return [first, ...others];
}

/**
 * Frase acima da lista de avaliadores. Quando o total é maior que a lista
 * mostrada, diz quantos aparecem.
 */
export function inspectorsCountText({
  total,
  shown,
  city,
}: {
  total: number;
  shown: number;
  city: string;
}): string {
  if (total > shown) {
    return `Mostrando os ${shown} de menor preço de ${total} em ${city}`;
  }
  return total === 1
    ? `1 avaliador verificado atende em ${city}`
    : `${total} avaliadores verificados atendem em ${city}`;
}
