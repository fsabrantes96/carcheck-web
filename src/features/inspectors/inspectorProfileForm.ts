import type { Specialty } from '../../api/enums';
import type { components } from '../../api/schema';

type Profile = components['schemas']['MyInspectorProfileResponseDto'];
type CreateBody = components['schemas']['CreateInspectorProfileDto'];
type UpdateBody = components['schemas']['UpdateInspectorProfileDto'];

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

export type InspectorProfileFormErrors = Partial<
  Record<keyof InspectorProfileFormValues, string>
>;

// Provisório: valores errados de propósito.
export function validateInspectorProfile(
  values: InspectorProfileFormValues,
): InspectorProfileFormErrors {
  void values;
  return { price: 'provisório' };
}

export function profileToFormValues(
  profile: Profile,
): InspectorProfileFormValues {
  void profile;
  return {
    price: 'provisório',
    city: 'provisório',
    specialties: [],
    bio: 'provisório',
    street: 'provisório',
    number: 'provisório',
    complement: 'provisório',
    neighborhood: 'provisório',
    zipCode: 'provisório',
  };
}

export function toCreateProfileBody(
  values: InspectorProfileFormValues,
): CreateBody {
  void values;
  return {} as CreateBody;
}

export function toUpdateProfileBody(
  values: InspectorProfileFormValues,
  original: Pick<Profile, 'city' | 'state'>,
): UpdateBody {
  void values;
  void original;
  return {};
}
