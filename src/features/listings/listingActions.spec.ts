// @vitest-environment node
import { listingButtons } from './listingActions';

describe('listingButtons', () => {
  it('no anúncio ativo, são ver, editar, pausar, vender e excluir, nessa ordem', () => {
    expect(listingButtons('ACTIVE')).toEqual([
      'view',
      'edit',
      'pause',
      'markSold',
      'archive',
    ]);
  });

  it('no anúncio pausado, são editar, reativar, vender e excluir, nessa ordem', () => {
    expect(listingButtons('PAUSED')).toEqual([
      'edit',
      'activate',
      'markSold',
      'archive',
    ]);
  });

  it('no anúncio vendido, são editar e excluir', () => {
    expect(listingButtons('SOLD')).toEqual(['edit', 'archive']);
  });

  it('no anúncio arquivado, não há botão', () => {
    expect(listingButtons('ARCHIVED')).toEqual([]);
  });

  it('num status que o front não conhece, não há botão', () => {
    expect(listingButtons('SUSPENDED')).toEqual([]);
  });

  it('num valor que não é texto, não há botão', () => {
    expect(listingButtons(undefined)).toEqual([]);
  });
});
