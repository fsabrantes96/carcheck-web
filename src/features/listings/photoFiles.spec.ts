import { MAX_PHOTO_BYTES, selectPhotos } from './photoFiles';

const WRONG_TYPE = 'Use uma foto JPEG, PNG ou WebP.';
const TOO_BIG = 'A foto passa de 10 MB.';
const EMPTY = 'O arquivo está vazio.';
const NO_ROOM = 'Não enviada: só cabiam mais 2 fotos.';

function file(name: string, size = 100, type = 'image/jpeg'): File {
  return new File([new Uint8Array(size)], name, { type });
}

/** Os nomes dos que seguem e o motivo dos que ficam. */
function select(files: File[], slots = 10) {
  const { send, failures } = selectPhotos(files, slots);
  return {
    send: send.map((picked) => picked.file.name),
    failures: failures.map(({ name, reason }) => [name, reason]),
  };
}

describe('selectPhotos', () => {
  it.each(['image/jpeg', 'image/png', 'image/webp', ''])(
    'aceita o tipo "%s"',
    (type) => {
      expect(select([file('a', 100, type)])).toEqual({
        send: ['a'],
        failures: [],
      });
    },
  );

  it('recusa um tipo fora dos três', () => {
    expect(select([file('a.gif', 100, 'image/gif')])).toEqual({
      send: [],
      failures: [['a.gif', WRONG_TYPE]],
    });
  });

  it('aceita exatamente 10 MB e recusa um byte a mais', () => {
    expect(
      select([
        file('justo', MAX_PHOTO_BYTES),
        file('grande', MAX_PHOTO_BYTES + 1),
      ]),
    ).toEqual({ send: ['justo'], failures: [['grande', TOO_BIG]] });
  });

  it('recusa um arquivo vazio', () => {
    expect(select([file('nada', 0)])).toEqual({
      send: [],
      failures: [['nada', EMPTY]],
    });
  });

  it('manda só os primeiros que cabem, na ordem da escolha', () => {
    expect(select([file('1'), file('2'), file('3')], 2)).toEqual({
      send: ['1', '2'],
      failures: [['3', NO_ROOM]],
    });
  });

  it.each([
    [1, ['1'], '2', 'Não enviada: só cabia mais 1 foto.'],
    [0, [], '1', 'O anúncio já tem 10 fotos.'],
  ])('com %i vaga(s), diz quantas cabiam', (slots, send, left, reason) => {
    const files = [file('1'), file('2')].slice(0, slots + 1);

    expect(select(files, slots)).toEqual({ send, failures: [[left, reason]] });
  });
});
