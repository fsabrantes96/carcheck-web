import { listing } from '../../test/api';
import { formatMileage, formatPrice, listingDetails } from './format';

// O Intl põe um espaço sem quebra (U+00A0) entre "R$" e o número: só aqui,
// no teste do formatador, ele aparece escrito. Nas telas, o getByText e o
// toHaveTextContent já o tratam como espaço comum.
const NBSP = '\u00A0';

describe('formatPrice', () => {
  it('mostra o preço inteiro sem centavos', () => {
    expect(formatPrice(9890000)).toBe(`R$${NBSP}98.900`);
  });

  it('mostra duas casas quando há centavos', () => {
    expect(formatPrice(9890050)).toBe(`R$${NBSP}98.900,50`);
  });

  it('mostra os centavos de um preço abaixo de um real', () => {
    expect(formatPrice(99)).toBe(`R$${NBSP}0,99`);
  });
});

describe('formatMileage', () => {
  it('separa os milhares e acrescenta a unidade', () => {
    expect(formatMileage(54000)).toBe('54.000 km');
  });

  it('não separa um número abaixo de mil', () => {
    expect(formatMileage(850)).toBe('850 km');
  });
});

describe('listingDetails', () => {
  it('junta ano, quilometragem e cidade', () => {
    expect(listingDetails(listing())).toBe('2019 · 54.000 km · Boituva');
  });

  it('mostra só a cidade quando o anúncio não tem veículo', () => {
    expect(listingDetails(listing({ vehicle: null, city: 'Tatuí' }))).toBe(
      'Tatuí',
    );
  });
});
