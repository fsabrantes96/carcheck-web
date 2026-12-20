import type { components } from '../../api/schema';

type CreateListingDto = components['schemas']['CreateListingDto'];

/** O que a pessoa digitou ou escolheu no formulário de anúncio. */
export interface ListingFormValues {
  brand: string;
  model: string;
  title: string;
  year: string;
  mileage: string;
  transmission: string;
  fuel: string;
  price: string;
  city: string;
  description: string;
}

/** Mensagem de erro de cada campo inválido; objeto vazio se tudo vale. */
export type ListingFormErrors = Partial<
  Record<keyof ListingFormValues, string>
>;

// Versão provisória: valores errados de propósito, para os testes falharem.

export function validateListing(
  values: ListingFormValues,
  currentYear: number,
): ListingFormErrors {
  void values;
  void currentYear;
  return {
    brand: '',
    model: '',
    title: '',
    year: '',
    mileage: '',
    transmission: '',
    fuel: '',
    price: '',
    city: '',
    description: '',
  };
}

export function parseMileageKm(text: string): number | null {
  void text;
  return -1;
}

export function parsePriceCents(text: string): number | null {
  void text;
  return -1;
}

export function autoTitle(brand: string, model: string): string {
  void brand;
  void model;
  return 'provisório';
}

export function toCreateListingBody(
  values: ListingFormValues,
): CreateListingDto {
  void values;
  return {
    title: '',
    description: '',
    priceCents: 0,
    city: '',
    state: 'SP',
    vehicle: {
      brand: '',
      model: '',
      year: 0,
      mileageKm: 0,
      fuel: 'FLEX',
      transmission: 'MANUAL',
    },
  };
}
