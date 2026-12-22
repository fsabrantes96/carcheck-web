import { ApiError, hasCode } from '../../api/errors';
import { appointmentsErrorMessage } from '../appointments/appointmentsErrorMessage';
import { LISTING_NOT_FOUND_MESSAGE } from './updateListingErrorMessage';

/** O que fazer depois de uma foto que falhou na fila de envio. */
export interface UploadFailure {
  /** A fila segue para a próxima foto. */
  next: boolean;
  /** O anúncio não existe mais para este usuário. */
  notFound: boolean;
  reason: string;
}

export type PhotoAction = 'cover' | 'delete';

/** O que fazer com um erro da capa ou do apagar. */
export type PhotoActionFailure =
  | { type: 'notFound' }
  /** Busca de novo antes: a foto ou a ordem mudaram no servidor. */
  | { type: 'stale'; message: string }
  /** Busca de novo antes: a mudança pode ter sido gravada. */
  | { type: 'unconfirmed'; message: string }
  | { type: 'message'; message: string };

const REFUSED = 'O servidor não aceitou esta imagem.';
export const UNCONFIRMED =
  'Não deu para confirmar. Confira as fotos antes de enviar de novo.';
/** O mesmo, quando a busca nova falhou e a grade na tela é a de antes. */
export const UNCONFIRMED_STALE =
  'Não deu para confirmar. Recarregue a página e confira as fotos antes de enviar de novo.';
// Sem o limite em MB: o front já barra acima dele, então um 413 vem de um
// limite menor no caminho.
const TOO_BIG_FOR_SERVER = 'O servidor recusou a foto pelo tamanho.';
const INVALID_STATE = 'Este anúncio não pode mais ser alterado.';
const CONFLICT = 'Não foi possível concluir agora. Tente de novo em instantes.';

/** As frases comuns às três operações, pelo code. */
function sharedMessage(error: unknown): string | null {
  if (hasCode(error, 'INVALID_STATE')) return INVALID_STATE;
  if (hasCode(error, 'TRANSACTION_CONFLICT')) return CONFLICT;
  return null;
}

/**
 * O anúncio não existe ou é de outro usuário. Um 404 com code desconhecido
 * também vale; o PHOTO_NOT_FOUND fala só da foto.
 */
function isGone(error: unknown): boolean {
  if (!(error instanceof ApiError)) return false;
  // Lido antes: o hasCode é type guard e estreita o error no ramo falso.
  const { status } = error;
  if (hasCode(error, 'PHOTO_NOT_FOUND')) return false;
  return (
    hasCode(error, 'LISTING_NOT_FOUND') ||
    hasCode(error, 'FORBIDDEN') ||
    status === 404
  );
}

/** Rede ou 5xx: o back pode ter gravado antes de a resposta se perder. */
function isUnconfirmed(error: unknown): boolean {
  return !(error instanceof ApiError) || error.status >= 500;
}

export function uploadFailure(error: unknown): UploadFailure {
  const skip = (reason: string) => ({ next: true, notFound: false, reason });
  const stop = (reason: string) => ({ next: false, notFound: false, reason });

  if (
    hasCode(error, 'INVALID_PHOTO') ||
    hasCode(error, 'VALIDATION_FAILED') ||
    hasCode(error, 'INVALID_BODY')
  ) {
    return skip(REFUSED);
  }
  // Um proxy pode responder 413 sem o corpo do back, daí o status. Lido antes:
  // o hasCode é type guard e estreita o error no ramo falso.
  const status413 = error instanceof ApiError && error.status === 413;
  if (status413 || hasCode(error, 'PAYLOAD_TOO_LARGE')) {
    return skip(TOO_BIG_FOR_SERVER);
  }
  if (isGone(error)) {
    return { next: false, notFound: true, reason: LISTING_NOT_FOUND_MESSAGE };
  }
  if (hasCode(error, 'PHOTO_LIMIT_REACHED')) {
    return stop('O anúncio já tem 10 fotos.');
  }
  const shared = sharedMessage(error);
  if (shared !== null) return stop(shared);
  if (isUnconfirmed(error)) return stop(UNCONFIRMED);
  return stop(
    appointmentsErrorMessage(
      error,
      'Não foi possível enviar a foto. Tente de novo.',
    ),
  );
}

const GENERIC: Record<PhotoAction, string> = {
  cover: 'Não foi possível trocar a capa. Tente de novo.',
  delete: 'Não foi possível apagar a foto. Tente de novo.',
};

/** Decide pelo code, nunca pelo texto do back. */
export function photoActionFailure(
  error: unknown,
  action: PhotoAction,
): PhotoActionFailure {
  if (hasCode(error, 'STATE_CHANGED')) {
    return {
      type: 'stale',
      message: 'As fotos mudaram. Confira e tente de novo.',
    };
  }
  if (hasCode(error, 'PHOTO_NOT_FOUND')) {
    return { type: 'stale', message: 'Esta foto já tinha sido apagada.' };
  }
  if (isGone(error)) return { type: 'notFound' };
  const shared = sharedMessage(error);
  if (shared !== null) return { type: 'message', message: shared };
  const message = appointmentsErrorMessage(error, GENERIC[action]);
  return isUnconfirmed(error)
    ? { type: 'unconfirmed', message }
    : { type: 'message', message };
}
