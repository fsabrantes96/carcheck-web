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

export function uploadFailure(error: unknown): UploadFailure {
  void error;
  return { next: false, notFound: false, reason: '' };
}

export function photoActionFailure(
  error: unknown,
  action: PhotoAction,
): PhotoActionFailure {
  void error;
  void action;
  return { type: 'message', message: '' };
}
