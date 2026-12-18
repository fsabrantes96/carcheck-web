// @vitest-environment node
import { firstName, initials } from './inspectorName';

describe('initials', () => {
  it('usa a primeira letra do nome e do sobrenome', () => {
    expect(initials('Maria Souza')).toBe('MS');
  });

  it('usa o primeiro e o último nome quando há nomes do meio', () => {
    expect(initials('Carlos Eduardo Lima')).toBe('CL');
  });

  it('usa uma letra só quando o nome tem uma palavra', () => {
    expect(initials('Joana')).toBe('J');
  });

  it('ignora espaços sobrando e põe em maiúsculas', () => {
    expect(initials('  ana   maria ')).toBe('AM');
  });

  it('mantém a letra acentuada', () => {
    expect(initials('álvaro ávila')).toBe('ÁÁ');
  });
});

describe('firstName', () => {
  it('devolve a primeira palavra do nome', () => {
    expect(firstName('Maria Souza')).toBe('Maria');
  });

  it('ignora espaços no começo', () => {
    expect(firstName('  João   Lima')).toBe('João');
  });

  it('devolve o nome todo quando é uma palavra só', () => {
    expect(firstName('Joana')).toBe('Joana');
  });
});
