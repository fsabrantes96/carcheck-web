// @vitest-environment node
import {
  NETWORK_MESSAGE,
  SERVER_MESSAGE,
  TOO_MANY_ATTEMPTS_MESSAGE,
} from '../../api/commonMessages';
import { ApiError } from '../../api/errors';
import {
  listingActionFailure,
  listingSuccessMessage,
  refreshedListingMessage,
} from './listingActionMessage';
import type { ListingAction } from './listingActions';

const ACTIONS: readonly ListingAction[] = [
  'pause',
  'activate',
  'markSold',
  'archive',
];

const GENERIC: Record<ListingAction, string> = {
  pause: 'Não foi possível pausar o anúncio. Tente de novo.',
  activate: 'Não foi possível reativar o anúncio. Tente de novo.',
  markSold: 'Não foi possível marcar o anúncio como vendido. Tente de novo.',
  archive: 'Não foi possível excluir o anúncio. Tente de novo.',
};

const SUCCESS: Record<ListingAction, string> = {
  pause: 'Anúncio pausado.',
  activate: 'Anúncio reativado.',
  markSold: 'Anúncio marcado como vendido.',
  archive: 'Anúncio excluído.',
};

const api = (status: number, code: string) =>
  new ApiError({ status, code, message: 'texto do back' });

describe('listingActionFailure', () => {
  it.each([
    [409, 'INVALID_STATE'],
    [409, 'STATE_CHANGED'],
    [404, 'LISTING_NOT_FOUND'],
  ])('%i %s pede a lista de novo, antes da mensagem', (status, code) => {
    expect(listingActionFailure(api(status, code), 'pause')).toEqual({
      refresh: true,
    });
  });

  it.each([
    [403, 'FORBIDDEN', 'Anúncio não encontrado.'],
    [
      409,
      'LISTING_HAS_PAID_APPOINTMENT',
      'Este anúncio tem uma avaliação paga em andamento. Não é possível pausar, vender ou excluir agora.',
    ],
    [
      409,
      'TRANSACTION_CONFLICT',
      'Não foi possível concluir agora. Tente de novo em instantes.',
    ],
    [429, 'TOO_MANY_REQUESTS', TOO_MANY_ATTEMPTS_MESSAGE],
    [500, 'INTERNAL_ERROR', SERVER_MESSAGE],
  ])('%i %s mostra a mensagem, sem buscar a lista', (status, code, message) => {
    expect(listingActionFailure(api(status, code), 'pause')).toEqual({
      refresh: false,
      message,
    });
  });

  it('o que não é ApiError é falta de conexão', () => {
    expect(
      listingActionFailure(new TypeError('Failed to fetch'), 'archive'),
    ).toEqual({ refresh: false, message: NETWORK_MESSAGE });
  });

  it.each(ACTIONS)(
    'um 400 sem mensagem própria usa a frase genérica de %s',
    (action) => {
      expect(listingActionFailure(api(400, 'INVALID_ID'), action)).toEqual({
        refresh: false,
        message: GENERIC[action],
      });
    },
  );

  it.each(ACTIONS)(
    'um code que o front não conhece usa a frase genérica de %s',
    (action) => {
      expect(listingActionFailure(api(409, 'CODE_NOVO'), action)).toEqual({
        refresh: false,
        message: GENERIC[action],
      });
    },
  );
});

describe('refreshedListingMessage', () => {
  it('com a ação ainda disponível para o status, pede para conferir e tentar de novo', () => {
    expect(refreshedListingMessage({ status: 'ACTIVE' }, 'pause')).toBe(
      'Este anúncio mudou. A lista foi atualizada; confira e tente de novo.',
    );
  });

  it('sem a ação para o status, diz que ela não está mais disponível', () => {
    expect(refreshedListingMessage({ status: 'PAUSED' }, 'pause')).toBe(
      'Este anúncio mudou e esta ação não está mais disponível.',
    );
  });

  it('num status que o front não conhece, a ação não está disponível', () => {
    expect(refreshedListingMessage({ status: 'SUSPENDED' }, 'archive')).toBe(
      'Este anúncio mudou e esta ação não está mais disponível.',
    );
  });

  it('com o anúncio fora da lista, diz que não o encontrou', () => {
    expect(refreshedListingMessage(undefined, 'pause')).toBe(
      'Não encontramos este anúncio.',
    );
  });
});

describe('listingSuccessMessage', () => {
  it.each(ACTIONS)('o aviso de %s', (action) => {
    expect(listingSuccessMessage(action)).toBe(SUCCESS[action]);
  });
});
