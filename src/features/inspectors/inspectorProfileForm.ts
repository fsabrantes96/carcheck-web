import { knownOr, SPECIALTIES, UNKNOWN, type Specialty } from '../../api/enums';
import type { components } from '../../api/schema';
import { lengthInChars } from '../forms/lengthInChars';
import { parseReaisToCents, priceInputText } from '../forms/money';
import { LISTINGS_STATE } from '../listings/cities';

type Profile = components['schemas']['MyInspectorProfileResponseDto'];
type CreateBody = components['schemas']['CreateInspectorProfileDto'];
type UpdateBody = components['schemas']['UpdateInspectorProfileDto'];

/** O que a pessoa digitou ou escolheu no formulário do perfil. */
export interface InspectorProfileFormValues {
  price: string;
  city: string;
  specialties: Specialty[];
  bio: string;
  street: string;
  number: string;
  complement: string;
  neighborhood: string;
  zipCode: string;
}

/** Mensagem de erro de cada campo inválido; objeto vazio se tudo vale. */
export type InspectorProfileFormErrors = Partial<
  Record<keyof InspectorProfileFormValues, string>
>;

export const EMPTY_PROFILE_VALUES: InspectorProfileFormValues = {
  price: '',
  city: '',
  specialties: [],
  bio: '',
  street: '',
  number: '',
  complement: '',
  neighborhood: '',
  zipCode: '',
};

// Limites do CreateInspectorProfileDto e do InspectorAddressDto no contrato.
const LENGTHS = {
  bio: [20, 2000],
  street: [3, 120],
  number: [1, 20],
  complement: [0, 60],
  neighborhood: [2, 100],
} as const;
const MAX_PRICE_CENTS = 500_000;
const ZIP_CODE_PATTERN = /^\d{5}-?\d{3}$/;

// O raio é obsoleto no contrato (o avaliador não se desloca), mas o POST
// ainda o exige. O PATCH não o envia.
const SERVICE_RADIUS_KM = 30;

const MESSAGES = {
  price: 'Informe um preço de até R$ 5.000,00 (ex.: 150 ou 150,50).',
  city: 'Escolha a cidade.',
  specialties: 'Escolha pelo menos uma especialidade.',
  bio: 'O texto sobre você precisa ter de 20 a 2000 caracteres.',
  street: 'A rua precisa ter de 3 a 120 caracteres.',
  number: 'Informe o número com até 20 caracteres, ou "S/N".',
  complement: 'O complemento pode ter até 60 caracteres.',
  neighborhood: 'O bairro precisa ter de 2 a 100 caracteres.',
  zipCode: 'Informe um CEP com 8 dígitos (ex.: 18550-000).',
} as const;

/** O preço digitado, em centavos, ou null se o formato ou o teto não valem. */
export function parseProfilePriceCents(text: string): number | null {
  const cents = parseReaisToCents(text);
  return cents !== null && cents <= MAX_PRICE_CENTS ? cents : null;
}

function hasValidLength(field: keyof typeof LENGTHS, text: string): boolean {
  const [min, max] = LENGTHS[field];
  const length = lengthInChars(text.trim());
  return length >= min && length <= max;
}

/** O bairro sem espaços nas pontas, ou null se ele não vale. */
export function validNeighborhood(text: string): string | null {
  return hasValidLength('neighborhood', text) ? text.trim() : null;
}

/** Confere os limites antes de enviar. O servidor confere de novo. */
export function validateInspectorProfile(
  values: InspectorProfileFormValues,
): InspectorProfileFormErrors {
  const errors: InspectorProfileFormErrors = {};

  for (const field of [
    'bio',
    'street',
    'number',
    'complement',
    'neighborhood',
  ] as const) {
    if (!hasValidLength(field, values[field])) errors[field] = MESSAGES[field];
  }
  if (parseProfilePriceCents(values.price) === null) {
    errors.price = MESSAGES.price;
  }
  if (values.city === '') errors.city = MESSAGES.city;
  if (values.specialties.length === 0) {
    errors.specialties = MESSAGES.specialties;
  }
  if (!ZIP_CODE_PATTERN.test(values.zipCode.trim())) {
    errors.zipCode = MESSAGES.zipCode;
  }

  return errors;
}

/**
 * O perfil salvo nos valores do formulário. Especialidade que o front não
 * conhece fica de fora (e não volta no PATCH).
 */
export function profileToFormValues(
  profile: Profile,
): InspectorProfileFormValues {
  const { address } = profile;
  return {
    price: priceInputText(profile.basePriceCents),
    // Uma cidade só com espaços vale como vazia: a pessoa tem que escolher.
    city: profile.city.trim() === '' ? '' : profile.city,
    specialties: profile.specialties.filter(
      (specialty) => knownOr(specialty, SPECIALTIES) !== UNKNOWN,
    ),
    bio: profile.bio,
    street: address?.street ?? '',
    number: address?.number ?? '',
    complement: address?.complement ?? '',
    neighborhood: address?.neighborhood ?? '',
    zipCode: address?.zipCode ?? '',
  };
}

/** Os campos que o POST e o PATCH enviam, sem espaços nas pontas e sem null. */
function profileFields(values: InspectorProfileFormValues) {
  const complement = values.complement.trim();
  return {
    bio: values.bio.trim(),
    specialties: values.specialties,
    city: values.city,
    state: LISTINGS_STATE,
    address: {
      street: values.street.trim(),
      number: values.number.trim(),
      ...(complement !== '' && { complement }),
      neighborhood: values.neighborhood.trim(),
      zipCode: values.zipCode.trim(),
    },
    basePriceCents: parseProfilePriceCents(values.price) ?? 0,
  };
}

/** Corpo do POST /inspectors/me. Só para valores que passaram na validação. */
export function toCreateProfileBody(
  values: InspectorProfileFormValues,
): CreateBody {
  return { ...profileFields(values), serviceRadiusKm: SERVICE_RADIUS_KM };
}

/**
 * Corpo do PATCH /inspectors/me: o formulário inteiro. Sem troca de cidade, vão
 * a cidade e a UF do perfil (a cidade pode não ser uma das fixas, nem de SP).
 */
export function toUpdateProfileBody(
  values: InspectorProfileFormValues,
  original: Pick<Profile, 'city' | 'state'>,
): UpdateBody {
  const body = profileFields(values);
  if (values.city !== original.city) return body;
  return { ...body, city: original.city.trim(), state: original.state };
}
