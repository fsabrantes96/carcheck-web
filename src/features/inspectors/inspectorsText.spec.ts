// @vitest-environment node
import { cityChoices, inspectorsCountText } from './inspectorsText';

describe('cityChoices', () => {
  it('põe a cidade do carro primeiro e as outras cidades fixas depois', () => {
    expect(cityChoices('Tatuí')).toEqual([
      'Tatuí',
      'Boituva',
      'Cerquilho',
      'Iperó',
    ]);
  });

  it('mantém a ordem das cidades fixas quando a do carro é a primeira', () => {
    expect(cityChoices('Boituva')).toEqual([
      'Boituva',
      'Tatuí',
      'Cerquilho',
      'Iperó',
    ]);
  });

  it('usa o nome da cidade fixa mesmo quando o anúncio a escreve em minúsculas', () => {
    expect(cityChoices('tatuí')).toEqual([
      'Tatuí',
      'Boituva',
      'Cerquilho',
      'Iperó',
    ]);
  });

  it('acrescenta como primeiro chip a cidade do carro que não está na lista', () => {
    expect(cityChoices('Sorocaba')).toEqual([
      'Sorocaba',
      'Boituva',
      'Tatuí',
      'Cerquilho',
      'Iperó',
    ]);
  });
});

describe('inspectorsCountText', () => {
  it('usa o plural com o total da resposta', () => {
    expect(inspectorsCountText({ total: 3, shown: 3, city: 'Boituva' })).toBe(
      '3 avaliadores verificados atendem em Boituva',
    );
  });

  it('usa o singular quando há um só', () => {
    expect(inspectorsCountText({ total: 1, shown: 1, city: 'Boituva' })).toBe(
      '1 avaliador verificado atende em Boituva',
    );
  });

  it('diz quantos aparecem quando o total é maior que a lista', () => {
    expect(inspectorsCountText({ total: 73, shown: 50, city: 'Boituva' })).toBe(
      'Mostrando os 50 de menor preço de 73 em Boituva',
    );
  });
});
