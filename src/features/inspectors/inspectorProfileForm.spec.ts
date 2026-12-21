import { myInspectorProfile } from '../../test/api';
import {
  profileToFormValues,
  toCreateProfileBody,
  toUpdateProfileBody,
  validateInspectorProfile,
  type InspectorProfileFormValues,
} from './inspectorProfileForm';

const VALID: InspectorProfileFormValues = {
  price: '150',
  city: 'Boituva',
  specialties: ['ENGINE'],
  bio: 'Mecânico há 15 anos, especialista em câmbio.',
  street: 'Rua das Oficinas',
  number: '123',
  complement: '',
  neighborhood: 'Centro',
  zipCode: '18550-000',
};

const PRICE = 'Informe um preço de até R$ 5.000,00 (ex.: 150 ou 150,50).';
const CITY = 'Escolha a cidade.';
const SPECIALTY = 'Escolha pelo menos uma especialidade.';
const BIO = 'O texto sobre você precisa ter de 20 a 2000 caracteres.';
const STREET = 'A rua precisa ter de 3 a 120 caracteres.';
const NUMBER = 'Informe o número com até 20 caracteres, ou "S/N".';
const COMPLEMENT = 'O complemento pode ter até 60 caracteres.';
const NEIGHBORHOOD = 'O bairro precisa ter de 2 a 100 caracteres.';
const ZIP = 'Informe um CEP com 8 dígitos (ex.: 18550-000).';

describe('validateInspectorProfile', () => {
  it('não aponta erro em valores válidos', () => {
    expect(validateInspectorProfile(VALID)).toEqual({});
  });

  it.each<
    [
      string,
      Partial<InspectorProfileFormValues>,
      keyof InspectorProfileFormValues,
      string,
    ]
  >([
    ['bio curta', { bio: ` ${'a'.repeat(19)} ` }, 'bio', BIO],
    ['bio longa', { bio: 'a'.repeat(2001) }, 'bio', BIO],
    ['sem especialidade', { specialties: [] }, 'specialties', SPECIALTY],
    ['sem cidade', { city: '' }, 'city', CITY],
    ['rua curta', { street: ' ab ' }, 'street', STREET],
    ['rua longa', { street: 'a'.repeat(121) }, 'street', STREET],
    ['número vazio', { number: '  ' }, 'number', NUMBER],
    ['número longo', { number: '1'.repeat(21) }, 'number', NUMBER],
    [
      'complemento longo',
      { complement: 'a'.repeat(61) },
      'complement',
      COMPLEMENT,
    ],
    ['bairro curto', { neighborhood: 'a' }, 'neighborhood', NEIGHBORHOOD],
    [
      'bairro longo',
      { neighborhood: 'a'.repeat(101) },
      'neighborhood',
      NEIGHBORHOOD,
    ],
    ['CEP com 7 dígitos', { zipCode: '1855000' }, 'zipCode', ZIP],
    ['CEP com letra', { zipCode: '1855000a' }, 'zipCode', ZIP],
    ['preço ilegível', { price: '15o' }, 'price', PRICE],
    ['preço acima de R$ 5.000,00', { price: '5.000,01' }, 'price', PRICE],
  ])('recusa %s', (_, change, field, message) => {
    expect(validateInspectorProfile({ ...VALID, ...change })).toEqual({
      [field]: message,
    });
  });

  it.each<[string, Partial<InspectorProfileFormValues>]>([
    ['bio de 20 caracteres após o trim', { bio: ` ${'a'.repeat(20)} ` }],
    ['preço 0', { price: '0' }],
    ['preço de R$ 5.000,00', { price: '5.000,00' }],
    ['CEP sem hífen', { zipCode: '18550000' }],
    ['número "S/N"', { number: 'S/N' }],
  ])('aceita %s', (_, change) => {
    expect(validateInspectorProfile({ ...VALID, ...change })).toEqual({});
  });
});

describe('profileToFormValues', () => {
  it('preenche o formulário com o perfil', () => {
    expect(profileToFormValues(myInspectorProfile())).toEqual({
      price: '150',
      city: 'Tatuí',
      specialties: ['ENGINE', 'BRAKES'],
      bio: 'Mecânico há 15 anos, especialista em câmbio.',
      street: 'Rua das Oficinas',
      number: '123',
      complement: 'Galpão 2',
      neighborhood: 'Centro',
      zipCode: '18270000',
    });
  });

  it('ignora a especialidade que o front não conhece', () => {
    const profile = myInspectorProfile({
      specialties: ['ENGINE', 'GLASS' as never],
    });

    expect(profileToFormValues(profile).specialties).toEqual(['ENGINE']);
  });

  it('deixa o endereço vazio quando o perfil não tem endereço', () => {
    const values = profileToFormValues(
      myInspectorProfile({ address: null, neighborhood: null }),
    );

    expect(values).toMatchObject({
      street: '',
      number: '',
      complement: '',
      neighborhood: '',
      zipCode: '',
    });
  });
});

describe('toCreateProfileBody', () => {
  it('apara os textos, envia o raio 30 e omite o complemento vazio', () => {
    const body = toCreateProfileBody({
      ...VALID,
      price: ' 150,50 ',
      bio: `  ${VALID.bio}  `,
      street: ' Rua das Oficinas ',
      number: ' 123 ',
      complement: '   ',
      neighborhood: ' Centro ',
      zipCode: ' 18550-000 ',
    });

    expect(body).toStrictEqual({
      bio: VALID.bio,
      specialties: ['ENGINE'],
      city: 'Boituva',
      state: 'SP',
      address: {
        street: 'Rua das Oficinas',
        number: '123',
        neighborhood: 'Centro',
        zipCode: '18550-000',
      },
      basePriceCents: 15050,
      serviceRadiusKm: 30,
    });
  });

  it('envia o complemento preenchido, sem espaços nas pontas', () => {
    const body = toCreateProfileBody({ ...VALID, complement: ' Galpão 2 ' });

    expect(body.address?.complement).toBe('Galpão 2');
  });
});

describe('toUpdateProfileBody', () => {
  const ORIGINAL = { city: 'Sorocaba', state: 'MG' } as const;

  it('não envia o raio', () => {
    const body = toUpdateProfileBody(VALID, ORIGINAL);

    expect(body).toStrictEqual({
      bio: VALID.bio,
      specialties: ['ENGINE'],
      city: 'Boituva',
      state: 'SP',
      address: {
        street: 'Rua das Oficinas',
        number: '123',
        neighborhood: 'Centro',
        zipCode: '18550-000',
      },
      basePriceCents: 15000,
    });
  });

  it('mantém a UF original quando a cidade não muda', () => {
    const body = toUpdateProfileBody({ ...VALID, city: 'Sorocaba' }, ORIGINAL);

    expect([body.city, body.state]).toEqual(['Sorocaba', 'MG']);
  });

  it('envia SP quando a cidade é trocada', () => {
    const body = toUpdateProfileBody(VALID, ORIGINAL);

    expect([body.city, body.state]).toEqual(['Boituva', 'SP']);
  });
});
