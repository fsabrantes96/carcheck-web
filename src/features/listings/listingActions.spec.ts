// @vitest-environment node
import { listingButtons } from './listingActions';

describe('listingButtons', () => {
  it('no anúncio ativo, são ver, editar, fotos, pausar, vender e excluir, nessa ordem', () => {
    expect(listingButtons('ACTIVE')).toEqual([
      'view',
      'edit',
      'photos',
      'pause',
      'markSold',
      'archive',
    ]);
  });

  it('no anúncio pausado, são editar, fotos, reativar, vender e excluir, nessa ordem', () => {
    expect(listingButtons('PAUSED')).toEqual([
      'edit',
      'photos',
      'activate',
      'markSold',
      'archive',
    ]);
  });

  it('no anúncio vendido, são editar, fotos e excluir', () => {
    expect(listingButtons('SOLD')).toEqual(['edit', 'photos', 'archive']);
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
