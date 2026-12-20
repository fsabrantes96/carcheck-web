import { FUEL_TYPES, knownOr, TRANSMISSIONS, UNKNOWN } from '../../api/enums';
import type { components } from '../../api/schema';
import { lengthInChars } from '../forms/lengthInChars';
import { LISTINGS_STATE } from './cities';

type CreateListingDto = components['schemas']['CreateListingDto'];
type VehicleDto = components['schemas']['VehicleDto'];
type UpdateListingDto = components['schemas']['UpdateListingDto'];
type MyListing = components['schemas']['MyListingResponseDto'];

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

// Limites do CreateListingDto e do VehicleDto no back (src/common/limits.ts
// do carcheck-api). O teto do ano é o ano atual + 1.
const LENGTHS = {
  brand: [2, 100],
  model: [1, 100],
  title: [5, 120],
  description: [20, 2000],
} as const;
const MIN_YEAR = 1950;
const MAX_MILEAGE_KM = 2_000_000;
const MIN_PRICE_CENTS = 1;
const MAX_PRICE_CENTS = 1_000_000_000;

const MESSAGES = {
  brand: 'A marca precisa ter de 2 a 100 caracteres.',
  model: 'O modelo precisa ter de 1 a 100 caracteres.',
  title: 'O título precisa ter de 5 a 120 caracteres.',
  mileage: 'Informe a quilometragem de 0 a 2.000.000 km (ex.: 54.000).',
  price:
    'Informe um preço de R$ 0,01 a R$ 10.000.000,00 (ex.: 98.900 ou 98.900,50).',
  transmission: 'Selecione o câmbio.',
  fuel: 'Selecione o combustível.',
  city: 'Escolha a cidade.',
  description: 'A descrição precisa ter de 20 a 2000 caracteres.',
} as const;

// Só dígitos, com ou sem o ponto de milhar no lugar certo.
const MILEAGE_PATTERN = /^(\d{1,3}(?:\.\d{3})+|\d+)$/;
const PRICE_PATTERN = /^(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?$/;

function withoutThousands(text: string): number {
  return Number(text.replaceAll('.', ''));
}

/** A quilometragem digitada, ou null se ela não vale. */
export function parseMileageKm(text: string): number | null {
  const match = MILEAGE_PATTERN.exec(text.trim());
  if (!match) return null;
  const mileage = withoutThousands(match[0]);
  return mileage <= MAX_MILEAGE_KM ? mileage : null;
}

/**
 * O preço digitado em reais, em centavos, ou null se ele não vale. Reais e
 * centavos são convertidos como inteiros, sem erro de arredondamento.
 */
export function parsePriceCents(text: string): number | null {
  const match = PRICE_PATTERN.exec(text.trim());
  if (!match) return null;
  const [, reais = '', cents = ''] = match;
  const total = withoutThousands(reais) * 100 + Number(cents.padEnd(2, '0'));
  return total >= MIN_PRICE_CENTS && total <= MAX_PRICE_CENTS ? total : null;
}

const NUMBER = new Intl.NumberFormat('pt-BR');

/** "98.900" ou "98.900,50", com reais e centavos separados como inteiros. */
function priceText(priceCents: number): string {
  const reais = NUMBER.format(Math.floor(priceCents / 100));
  const cents = priceCents % 100;
  return cents === 0 ? reais : `${reais},${String(cents).padStart(2, '0')}`;
}

/**
 * O anúncio salvo nos valores do formulário. Câmbio ou combustível que o front
 * não conhece fica vazio, para a pessoa escolher.
 */
export function listingToFormValues(listing: MyListing): ListingFormValues {
  const { vehicle } = listing;
  const transmission = knownOr(vehicle?.transmission ?? '', TRANSMISSIONS);
  const fuel = knownOr(vehicle?.fuel ?? '', FUEL_TYPES);
  return {
    brand: vehicle?.brand ?? '',
    model: vehicle?.model ?? '',
    title: listing.title,
    year: vehicle ? String(vehicle.year) : '',
    mileage: vehicle ? NUMBER.format(vehicle.mileageKm) : '',
    transmission: transmission === UNKNOWN ? '' : transmission,
    fuel: fuel === UNKNOWN ? '' : fuel,
    price: priceText(listing.priceCents),
    // Uma cidade só com espaços vale como vazia: a pessoa tem que escolher.
    city: listing.city.trim() === '' ? '' : listing.city,
    description: listing.description,
  };
}

/**
 * Corpo do PATCH /listings/{id}: o formulário inteiro, nunca com null. Só para
 * valores que passaram pela validação. Sem troca de cidade, vão a cidade e a
 * UF do anúncio (a cidade pode não ser uma das fixas, nem de SP).
 */
export function toUpdateListingBody(
  values: ListingFormValues,
  original: Pick<MyListing, 'city' | 'state'>,
): UpdateListingDto {
  const body = toCreateListingBody(values);
  if (values.city !== original.city) return body;
  return { ...body, city: original.city.trim(), state: original.state };
}

/** "marca modelo", com o que já foi digitado. */
export function autoTitle(brand: string, model: string): string {
  return [brand.trim(), model.trim()].filter(Boolean).join(' ');
}

/** Confere os limites antes de enviar. O servidor confere de novo. */
export function validateListing(
  values: ListingFormValues,
  currentYear: number,
): ListingFormErrors {
  const errors: ListingFormErrors = {};

  for (const field of ['brand', 'model', 'title', 'description'] as const) {
    const [min, max] = LENGTHS[field];
    const length = lengthInChars(values[field].trim());
    if (length < min || length > max) errors[field] = MESSAGES[field];
  }

  const year = values.year.trim();
  const maxYear = currentYear + 1;
  if (
    !/^\d+$/.test(year) ||
    Number(year) < MIN_YEAR ||
    Number(year) > maxYear
  ) {
    errors.year = `Informe um ano de ${MIN_YEAR} a ${maxYear}.`;
  }

  if (parseMileageKm(values.mileage) === null) {
    errors.mileage = MESSAGES.mileage;
  }
  if (parsePriceCents(values.price) === null) errors.price = MESSAGES.price;
  if (knownOr(values.transmission, TRANSMISSIONS) === UNKNOWN) {
    errors.transmission = MESSAGES.transmission;
  }
  if (knownOr(values.fuel, FUEL_TYPES) === UNKNOWN) {
    errors.fuel = MESSAGES.fuel;
  }
  if (values.city === '') errors.city = MESSAGES.city;

  return errors;
}

/** Corpo do POST /listings. Só para valores que passaram pela validação. */
export function toCreateListingBody(
  values: ListingFormValues,
): CreateListingDto {
  return {
    title: values.title.trim(),
    description: values.description.trim(),
    priceCents: parsePriceCents(values.price) ?? 0,
    city: values.city,
    state: LISTINGS_STATE,
    vehicle: {
      brand: values.brand.trim(),
      model: values.model.trim(),
      year: Number(values.year.trim()),
      mileageKm: parseMileageKm(values.mileage) ?? 0,
      fuel: values.fuel as VehicleDto['fuel'],
      transmission: values.transmission as VehicleDto['transmission'],
    },
  };
}
