// @vitest-environment node
import {
  NETWORK_MESSAGE,
  SERVER_MESSAGE,
  TOO_MANY_ATTEMPTS_MESSAGE,
} from '../../api/commonMessages';
import { ApiError } from '../../api/errors';
import { photoActionFailure, uploadFailure } from './photoMessages';

const REFUSED = 'O servidor não aceitou esta imagem.';
const UNCONFIRMED =
  'Não deu para confirmar. Confira as fotos antes de enviar de novo.';
const NOT_FOUND = 'Anúncio não encontrado.';
const INVALID_STATE = 'Este anúncio não pode mais ser alterado.';
const CONFLICT = 'Não foi possível concluir agora. Tente de novo em instantes.';

function apiError(status: number, code: string): ApiError {
  return new ApiError({ status, code, message: 'texto do back' });
}

describe('uploadFailure', () => {
  it.each([
    [400, 'INVALID_PHOTO', REFUSED],
    [400, 'VALIDATION_FAILED', REFUSED],
    [400, 'INVALID_BODY', REFUSED],
    [413, 'PAYLOAD_TOO_LARGE', 'O servidor recusou a foto pelo tamanho.'],
    [413, 'UNKNOWN', 'O servidor recusou a foto pelo tamanho.'],
  ])('num %i %s, segue para a próxima', (status, code, reason) => {
    expect(uploadFailure(apiError(status, code))).toEqual({
      next: true,
      notFound: false,
      reason,
    });
  });

  it.each([
    [403, 'FORBIDDEN'],
    [404, 'LISTING_NOT_FOUND'],
    [404, 'CODE_NOVO'],
  ])('num %i %s, para a fila com o anúncio não encontrado', (status, code) => {
    expect(uploadFailure(apiError(status, code))).toEqual({
      next: false,
      notFound: true,
      reason: NOT_FOUND,
    });
  });

  it.each([
    [409, 'PHOTO_LIMIT_REACHED', 'O anúncio já tem 10 fotos.'],
    [409, 'INVALID_STATE', INVALID_STATE],
    [409, 'TRANSACTION_CONFLICT', CONFLICT],
    [429, 'TOO_MANY_REQUESTS', TOO_MANY_ATTEMPTS_MESSAGE],
    [500, 'INTERNAL_ERROR', UNCONFIRMED],
    [502, 'UNKNOWN', UNCONFIRMED],
    [400, 'INVALID_ID', 'Não foi possível enviar a foto. Tente de novo.'],
    [418, 'CODE_NOVO', 'Não foi possível enviar a foto. Tente de novo.'],
  ])('num %i %s, para a fila', (status, code, reason) => {
    expect(uploadFailure(apiError(status, code))).toEqual({
      next: false,
      notFound: false,
      reason,
    });
  });

  it('sem resposta (rede), para a fila sem afirmar que a foto não foi', () => {
    expect(uploadFailure(new TypeError('falha'))).toEqual({
      next: false,
      notFound: false,
      reason: UNCONFIRMED,
    });
  });
});

describe('photoActionFailure', () => {
  it.each([
    [403, 'FORBIDDEN'],
    [404, 'LISTING_NOT_FOUND'],
    [404, 'CODE_NOVO'],
  ])('num %i %s, o anúncio não foi encontrado', (status, code) => {
    expect(photoActionFailure(apiError(status, code), 'cover')).toEqual({
      type: 'notFound',
    });
  });

  it.each([
    [409, 'STATE_CHANGED', 'As fotos mudaram. Confira e tente de novo.'],
    [404, 'PHOTO_NOT_FOUND', 'Esta foto já tinha sido apagada.'],
  ])('num %i %s, a tela está velha', (status, code, message) => {
    expect(photoActionFailure(apiError(status, code), 'delete')).toEqual({
      type: 'stale',
      message,
    });
  });

  it.each([
    [409, 'INVALID_STATE', INVALID_STATE],
    [409, 'TRANSACTION_CONFLICT', CONFLICT],
    [429, 'TOO_MANY_REQUESTS', TOO_MANY_ATTEMPTS_MESSAGE],
  ])('num %i %s, só mostra a mensagem', (status, code, message) => {
    expect(photoActionFailure(apiError(status, code), 'cover')).toEqual({
      type: 'message',
      message,
    });
  });

  it.each([
    ['cover', 'Não foi possível trocar a capa. Tente de novo.'],
    ['delete', 'Não foi possível apagar a foto. Tente de novo.'],
  ] as const)('num erro sem frase própria em %s', (action, message) => {
    expect(photoActionFailure(apiError(418, 'CODE_NOVO'), action)).toEqual({
      type: 'message',
      message,
    });
  });

  it.each([
    ['rede', new TypeError('falha'), NETWORK_MESSAGE],
    ['5xx', apiError(500, 'INTERNAL_ERROR'), SERVER_MESSAGE],
  ])('num erro de %s, a mudança pode ter sido gravada', (_, error, message) => {
    expect(photoActionFailure(error, 'delete')).toEqual({
      type: 'unconfirmed',
      message,
    });
  });
});
