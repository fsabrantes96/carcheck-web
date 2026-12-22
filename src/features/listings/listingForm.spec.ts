// @vitest-environment node
import type { components } from '../../api/schema';
import {
  autoTitle,
  listingToFormValues,
  parseMileageKm,
  parsePriceCents,
  toCreateListingBody,
  toUpdateListingBody,
  validateListing,
  type ListingFormValues,
} from './listingForm';

const CURRENT_YEAR = 2026;

const MESSAGES = {
  brand: 'A marca precisa ter de 2 a 100 caracteres.',
  model: 'O modelo precisa ter de 1 a 100 caracteres.',
  title: 'O título precisa ter de 5 a 120 caracteres.',
  year: 'Informe um ano de 1950 a 2027.',
  mileage: 'Informe a quilometragem de 0 a 2.000.000 km (ex.: 54.000).',
  price:
    'Informe um preço de R$ 0,01 a R$ 10.000.000,00 (ex.: 98.900 ou 98.900,50).',
  transmission: 'Selecione o câmbio.',
  fuel: 'Selecione o combustível.',
  city: 'Escolha a cidade.',
  description: 'A descrição precisa ter de 20 a 2000 caracteres.',
};

const VALID: ListingFormValues = {
  brand: 'Honda',
  model: 'Civic',
  title: 'Honda Civic',
  year: '2019',
  mileage: '54.000',
  transmission: 'AUTOMATIC',
  fuel: 'FLEX',
  price: '98.900,50',
  city: 'Tatuí',
  description: 'Único dono, revisões em dia e pneus novos.',
};

function errorOf(field: keyof ListingFormValues, value: string) {
  return validateListing({ ...VALID, [field]: value }, CURRENT_YEAR)[field];
}

describe('validateListing', () => {
  it.each([
    ['brand', 1, MESSAGES.brand],
    ['brand', 2, undefined],
    ['brand', 3, undefined],
    ['brand', 99, undefined],
    ['brand', 100, undefined],
    ['brand', 101, MESSAGES.brand],
    ['model', 0, MESSAGES.model],
    ['model', 1, undefined],
    ['model', 2, undefined],
    ['model', 99, undefined],
    ['model', 100, undefined],
    ['model', 101, MESSAGES.model],
    ['title', 4, MESSAGES.title],
    ['title', 5, undefined],
    ['title', 6, undefined],
    ['title', 119, undefined],
    ['title', 120, undefined],
    ['title', 121, MESSAGES.title],
    ['description', 19, MESSAGES.description],
    ['description', 20, undefined],
    ['description', 21, undefined],
    ['description', 1999, undefined],
    ['description', 2000, undefined],
    ['description', 2001, MESSAGES.description],
  ] as const)('%s com %i caracteres: %s', (field, length, expected) => {
    expect(errorOf(field, 'a'.repeat(length))).toBe(expected);
  });

  it.each([
    ['1949', MESSAGES.year],
    ['1950', undefined],
    ['1951', undefined],
    ['2026', undefined],
    ['2027', undefined],
    ['2028', MESSAGES.year],
    ['2019.5', MESSAGES.year],
    ['abc', MESSAGES.year],
    ['', MESSAGES.year],
  ])('ano "%s": %s', (year, expected) => {
    expect(errorOf('year', year)).toBe(expected);
  });

  it.each(['transmission', 'fuel', 'city'] as const)(
    '%s é obrigatório',
    (field) => {
      expect(errorOf(field, '')).toBe(MESSAGES[field]);
    },
  );

  it('conta um emoji como um caractere', () => {
    // Quatro emojis têm length 8, mas são 4 caracteres: abaixo do mínimo.
    expect(errorOf('title', '🚗🚗🚗🚗')).toBe(MESSAGES.title);
  });

  it('recusa textos só de espaços', () => {
    const blank = ' '.repeat(30);

    const errors = validateListing(
      {
        ...VALID,
        brand: blank,
        model: blank,
        title: blank,
        description: blank,
      },
      CURRENT_YEAR,
    );

    expect(errors).toEqual({
      brand: MESSAGES.brand,
      model: MESSAGES.model,
      title: MESSAGES.title,
      description: MESSAGES.description,
    });
  });
});

describe('parseMileageKm', () => {
  it.each([
    ['0', 0],
    ['1', 1],
    ['-1', null],
    ['54000', 54000],
    ['54.000', 54000],
    ['1.999.999', 1999999],
    ['2.000.000', 2000000],
    ['2.000.001', null],
    ['1.5', null],
    ['54,5', null],
    ['', null],
  ])('"%s" vale %s', (text, expected) => {
    expect(parseMileageKm(text)).toBe(expected);
    expect(errorOf('mileage', text)).toBe(
      expected === null ? MESSAGES.mileage : undefined,
    );
  });
});

describe('parsePriceCents', () => {
  it.each([
    ['0', null],
    ['0,01', 1],
    ['0,02', 2],
    ['98900', 9890000],
    ['98.900', 9890000],
    ['98.900,5', 9890050],
    ['98.900,50', 9890050],
    ['19,99', 1999],
    ['9.999.999,99', 999999999],
    ['10.000.000,00', 1000000000],
    ['10.000.000,01', null],
    ['1,234', null],
    ['98.9', null],
    ['abc', null],
    ['', null],
  ])('"%s" vale %s centavos', (text, expected) => {
    expect(parsePriceCents(text)).toBe(expected);
    expect(errorOf('price', text)).toBe(
      expected === null ? MESSAGES.price : undefined,
    );
  });
});

describe('toCreateListingBody', () => {
  it('monta o corpo do contrato, com os textos sem espaços nas pontas', () => {
    expect(
      toCreateListingBody({
        ...VALID,
        brand: '  Honda ',
        model: ' Civic ',
        title: ' Honda Civic EXL ',
        year: ' 2019 ',
        mileage: ' 54.000 ',
        price: ' 98.900,50 ',
        description: `  ${VALID.description}  `,
      }),
    ).toEqual({
      title: 'Honda Civic EXL',
      description: VALID.description,
      priceCents: 9890050,
      city: 'Tatuí',
      state: 'SP',
      vehicle: {
        brand: 'Honda',
        model: 'Civic',
        year: 2019,
        mileageKm: 54000,
        fuel: 'FLEX',
        transmission: 'AUTOMATIC',
      },
    });
  });
});

type MyListing = components['schemas']['MyListingResponseDto'];

const VEHICLE: NonNullable<MyListing['vehicle']> = {
  brand: 'Honda',
  model: 'Civic',
  year: 2019,
  mileageKm: 54000,
  fuel: 'FLEX',
  transmission: 'AUTOMATIC',
};

function saved(overrides: Partial<MyListing> = {}): MyListing {
  return {
    id: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
    sellerName: 'Carlos Vendedor',
    title: 'Honda Civic EXL',
    description: VALID.description,
    priceCents: 9890050,
    city: 'Tatuí',
    state: 'SP',
    vehicle: VEHICLE,
    createdAt: '2026-12-01T12:00:00.000Z',
    photos: [],
    status: 'ACTIVE',
    ...overrides,
  };
}

describe('listingToFormValues', () => {
  it('converte o anúncio nos valores do formulário', () => {
    expect(listingToFormValues(saved())).toEqual({
      ...VALID,
      title: 'Honda Civic EXL',
    });
  });

  it.each([
    [9890000, '98.900'],
    [9890050, '98.900,50'],
    [100000, '1.000'],
    [99999, '999,99'],
    [5, '0,05'],
  ])('formata o preço de %i centavos como "%s"', (priceCents, expected) => {
    expect(listingToFormValues(saved({ priceCents })).price).toBe(expected);
  });

  it.each([
    [0, '0'],
    [1000, '1.000'],
    [2000000, '2.000.000'],
  ])('formata a quilometragem %i como "%s"', (mileageKm, expected) => {
    const listing = saved({ vehicle: { ...VEHICLE, mileageKm } });

    expect(listingToFormValues(listing).mileage).toBe(expected);
  });

  it('sem veículo, deixa os campos do veículo vazios', () => {
    expect(listingToFormValues(saved({ vehicle: null }))).toMatchObject({
      brand: '',
      model: '',
      year: '',
      mileage: '',
      transmission: '',
      fuel: '',
    });
  });

  it('troca câmbio e combustível desconhecidos por vazio', () => {
    const vehicle = {
      ...VEHICLE,
      transmission: 'NOVO' as 'MANUAL',
      fuel: 'NOVO' as 'FLEX',
    };

    expect(listingToFormValues(saved({ vehicle }))).toMatchObject({
      transmission: '',
      fuel: '',
    });
  });
});

describe('toUpdateListingBody', () => {
  it.each([
    ['Porto Feliz', 'Porto Feliz'],
    ['  Porto Feliz ', 'Porto Feliz'],
  ])('mantém a UF original quando a cidade "%s" não muda', (original, sent) => {
    const body = toUpdateListingBody(
      { ...VALID, city: original },
      { city: original, state: 'PR' },
    );

    expect([body.city, body.state]).toEqual([sent, 'PR']);
  });

  it('usa SP quando a cidade muda', () => {
    const body = toUpdateListingBody(VALID, {
      city: 'Porto Feliz',
      state: 'PR',
    });

    expect([body.city, body.state]).toEqual(['Tatuí', 'SP']);
  });
});

describe('autoTitle', () => {
  it.each([
    ['Honda', 'Civic', 'Honda Civic'],
    ['  Honda ', '  Civic  ', 'Honda Civic'],
    ['Honda', '', 'Honda'],
    ['', '', ''],
  ])('marca "%s" e modelo "%s" dão "%s"', (brand, model, expected) => {
    expect(autoTitle(brand, model)).toBe(expected);
  });
});
