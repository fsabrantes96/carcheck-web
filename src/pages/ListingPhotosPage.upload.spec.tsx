import { onlineManager } from '@tanstack/react-query';
import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse } from 'msw';
import { clearSession, openSession } from '../test/session';
import { loginPathFrom } from '../features/auth/safeRedirect';
import {
  errorBody,
  MARIA,
  myListing,
  myListingsPage,
  photo,
  respondDeletePhoto,
  respondLogout,
  respondMe,
  respondMyListing,
  respondMyListings,
  respondUploadPhoto,
  type MyListing,
  type UploadPhotoRequest,
} from '../test/api';
import { renderApp } from '../test/renderApp';
import { server } from '../test/server';

// Só do ambiente de teste. Para montar o multipart, o Node 24.20 embrulha a
// Blob com o File global, que aqui é o do jsdom, e o conteúdo se perde: a
// requisição falha antes de chegar ao handler. Durante cada teste o global é o
// File do Node; os arquivos escolhidos continuam sendo do jsdom (DomFile).
const DomFile = File;
const NodeFile = (
  globalThis as unknown as {
    process: {
      getBuiltinModule(id: 'node:buffer'): { File: typeof File };
    };
  }
).process.getBuiltinModule('node:buffer').File;

const ID = '7c9e6679-7425-40de-944b-e07fc1f90ae7';
const PATH = `/meus-anuncios/${ID}/fotos`;
const DETAIL_KEY = ['listings', 'mine', ID];
const UNCONFIRMED =
  'Não deu para confirmar. Confira as fotos antes de enviar de novo.';
const NO_ROOM = 'Não enviada: só cabiam mais 2 fotos.';
const NOT_SENT = 'Não enviada.';

/** `count` fotos já gravadas: photo(1) até photo(count). */
function withPhotos(count: number): MyListing {
  return myListing({
    photos: Array.from({ length: count }, (_, i) => photo(i + 1)),
  });
}

/** Um arquivo identificado pelo tamanho, que é o que chega no servidor. */
function file(size: number, name = `${size}.jpg`, type = 'image/jpeg'): File {
  return new DomFile([new Uint8Array(size)], name, { type });
}

function failure(status: number, code: string): Response {
  return HttpResponse.json(
    { ...errorBody(status, 'CONFLICT', 'texto do back'), code },
    { status },
  );
}

function deferred() {
  let release: () => void = () => undefined;
  const promise = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { promise, release };
}

interface Server {
  listing: MyListing;
  /** Grava a próxima foto e devolve o anúncio. */
  save: () => MyListing;
}

interface Options {
  listing?: MyListing;
  upload?: (
    server: Server,
    request: UploadPhotoRequest,
  ) => Response | MyListing | Promise<Response | MyListing>;
  read?: () => Response | null | Promise<Response | null>;
}

function open({ listing = withPhotos(0), upload, read }: Options = {}) {
  openSession(MARIA);
  const state: Server = {
    listing,
    save() {
      const next = photo(this.listing.photos.length + 1);
      this.listing = {
        ...this.listing,
        photos: [...this.listing.photos, next],
      };
      return this.listing;
    },
  };
  const detail = respondMyListing(
    async () => (await read?.()) ?? state.listing,
  );
  const uploads = respondUploadPhoto((request) =>
    upload ? upload(state, request) : state.save(),
  );
  const deletion = respondDeletePhoto();
  const mine = respondMyListings(() => myListingsPage([state.listing]));
  server.use(
    respondMe(MARIA.user).handler,
    detail.handler,
    uploads.handler,
    deletion.handler,
    mine.handler,
  );
  return {
    ...renderApp(PATH),
    detail,
    requests: uploads.requests,
    sizes: () => uploads.requests.map((request) => request.size),
    state,
  };
}

/** Espera o elemento aparecer, falhando por asserção quando ele não vem. */
async function present(query: () => HTMLElement | null): Promise<HTMLElement> {
  await waitFor(() => {
    expect(query()).not.toBeNull();
    expect(query()).toBeInTheDocument();
  });
  return query()!;
}

const byText = (text: string) => present(() => screen.queryByText(text));
const alertBox = () => present(() => screen.queryByRole('alert'));
const picker = () =>
  present(() =>
    screen.queryByLabelText('Adicionar fotos'),
  ) as Promise<HTMLInputElement>;

/** O texto de cada falha do alerta. */
async function failures(): Promise<(string | null)[]> {
  const alert = await alertBox();
  return within(alert)
    .getAllByRole('listitem')
    .map((item) => item.textContent);
}

type User = ReturnType<typeof userEvent.setup>;

async function choose(user: User, ...files: File[]) {
  await user.upload(await picker(), files);
}

describe('tela Fotos do anúncio: envio', () => {
  beforeEach(() => {
    clearSession();
    vi.stubGlobal('File', NodeFile);
  });

  afterEach(() => {
    clearSession();
    vi.unstubAllGlobals();
  });

  describe('seleção', () => {
    it('aceita várias fotos JPEG, PNG ou WebP, num campo que recebe foco', async () => {
      const { user } = open();

      const input = await picker();

      expect(input).toHaveAttribute('type', 'file');
      expect(input).toHaveAttribute('multiple');
      expect(input).toHaveAttribute(
        'accept',
        'image/jpeg,image/png,image/webp',
      );
      input.focus();
      expect(input).toHaveFocus();
      await user.tab({ shift: true });
      await user.tab();
      expect(input).toHaveFocus();
    });

    it('a mesma foto pode ser escolhida de novo', async () => {
      const { user, requests } = open();
      const same = file(11);
      await choose(user, same);
      await byText('1 foto adicionada.');

      await choose(user, same);

      await waitFor(() => expect(requests).toHaveLength(2));
      await byText('2 de 10 fotos');
    });

    it('com 10 fotos, fica desabilitada e diz o motivo', async () => {
      open({ listing: withPhotos(10) });

      await byText('Você já tem o máximo de 10 fotos.');

      expect(await picker()).toBeDisabled();
    });

    it('não envia um tipo recusado, e o mostra nas falhas', async () => {
      const { requests } = open();
      const user = userEvent.setup({ applyAccept: false });

      await choose(user, file(11, 'x.gif', 'image/gif'));

      expect(await failures()).toEqual([
        'x.gif: Use uma foto JPEG, PNG ou WebP.',
      ]);
      expect(requests).toEqual([]);
    });

    it('uma segunda escolha só com recusados leva o foco de volta ao alerta', async () => {
      open();
      const input = await picker();
      // Só o change, sem o user.upload: ele devolve o foco ao input depois do
      // change, ao contrário do navegador, que fecha o diálogo antes.
      const pick = (chosen: File) =>
        fireEvent.change(input, { target: { files: [chosen] } });
      pick(file(11, 'x.gif', 'image/gif'));
      await alertBox();
      input.focus();

      pick(file(12, 'y.gif', 'image/gif'));

      await byText('y.gif: Use uma foto JPEG, PNG ou WebP.');
      const alert = await alertBox();
      expect(document.activeElement).toBe(alert);
    });

    it('com 8 fotos e 4 escolhidas, envia 2 e lista 2 que não couberam', async () => {
      const { user, sizes } = open({ listing: withPhotos(8) });

      await choose(user, file(11), file(12), file(13), file(14));

      expect(await failures()).toEqual([
        `13.jpg: ${NO_ROOM}`,
        `14.jpg: ${NO_ROOM}`,
      ]);
      expect(sizes()).toEqual([11, 12]);
    });

    it('um arquivo recusado não ocupa vaga', async () => {
      const { sizes } = open({ listing: withPhotos(9) });
      const user = userEvent.setup({ applyAccept: false });

      await choose(user, file(11, 'x.gif', 'image/gif'), file(12));

      await byText('1 foto adicionada.');
      expect(sizes()).toEqual([12]);
    });
  });

  describe('fila', () => {
    it('lista as falhas na ordem da escolha, não na ordem em que aconteceram', async () => {
      open({
        upload: (state, request) =>
          request.size === 11 ? failure(400, 'INVALID_PHOTO') : state.save(),
      });
      const user = userEvent.setup({ applyAccept: false });

      await choose(user, file(11), file(12), file(13, 'x.gif', 'image/gif'));

      await byText('1 foto adicionada.');
      expect(await failures()).toEqual([
        '11.jpg: O servidor não aceitou esta imagem.',
        'x.gif: Use uma foto JPEG, PNG ou WebP.',
      ]);
    });

    it('envia cada arquivo num multipart, com o campo file e sem o Authorization', async () => {
      const { user, requests } = open();

      await choose(user, file(11, 'a.png', 'image/png'));

      await byText('1 foto adicionada.');
      expect(
        requests.map(({ contentType, ...request }) => ({
          ...request,
          multipart: contentType?.startsWith('multipart/form-data; boundary='),
        })),
      ).toEqual([
        {
          id: ID,
          size: 11,
          type: 'image/png',
          fields: ['file'],
          multipart: true,
          authorization: null,
        },
      ]);
    });

    it('envia um por vez, na ordem da escolha', async () => {
      const gate = deferred();
      const { user, sizes } = open({
        upload: async (state) => {
          await gate.promise;
          return state.save();
        },
      });

      await choose(user, file(11), file(12), file(13));

      await waitFor(() => expect(sizes()).toEqual([11]));
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(sizes()).toEqual([11]);
      gate.release();
      await waitFor(() => expect(sizes()).toEqual([11, 12, 13]));
      await byText('3 fotos adicionadas.');
    });

    it('mostra o progresso e pede para ficar na tela', async () => {
      const gate = deferred();
      const { user } = open({
        upload: async (state, { size }) => {
          if (size === 12) await gate.promise;
          return state.save();
        },
      });

      await choose(user, file(11), file(12));

      const progress = await byText('Enviando 2 de 2…');
      expect(progress).toHaveAttribute('role', 'status');
      expect(
        screen.getByText('Fique nesta tela até terminar.'),
      ).toBeInTheDocument();
      gate.release();
      await byText('2 fotos adicionadas.');
      expect(screen.queryByText('Fique nesta tela até terminar.')).toBeNull();
    });

    it('atualiza a grade a cada foto gravada', async () => {
      const gate = deferred();
      const { user } = open({
        upload: async (state, { size }) => {
          if (size === 12) await gate.promise;
          return state.save();
        },
      });

      await choose(user, file(11), file(12));

      await byText('1 de 10 fotos');
      gate.release();
      await byText('2 de 10 fotos');
    });

    it.each([
      [400, 'INVALID_PHOTO', 'O servidor não aceitou esta imagem.'],
      [400, 'VALIDATION_FAILED', 'O servidor não aceitou esta imagem.'],
      [400, 'INVALID_BODY', 'O servidor não aceitou esta imagem.'],
      [413, 'PAYLOAD_TOO_LARGE', 'O servidor recusou a foto pelo tamanho.'],
    ])(
      'num %i %s, registra e segue para a próxima',
      async (status, code, reason) => {
        const { user, sizes } = open({
          upload: (state, { size }) =>
            size === 11 ? failure(status, code) : state.save(),
        });

        await choose(user, file(11), file(12));

        await byText('1 foto adicionada.');
        expect(await failures()).toEqual([`11.jpg: ${reason}`]);
        expect(sizes()).toEqual([11, 12]);
      },
    );

    it.each([
      [409, 'PHOTO_LIMIT_REACHED', 'O anúncio já tem 10 fotos.'],
      [409, 'INVALID_STATE', 'Este anúncio não pode mais ser alterado.'],
      [
        409,
        'TRANSACTION_CONFLICT',
        'Não foi possível concluir agora. Tente de novo em instantes.',
      ],
      [
        429,
        'TOO_MANY_REQUESTS',
        'Muitas tentativas. Aguarde um minuto e tente de novo.',
      ],
      [500, 'INTERNAL_ERROR', UNCONFIRMED],
      [418, 'CODE_NOVO', 'Não foi possível enviar a foto. Tente de novo.'],
    ])(
      'num %i %s, para a fila e lista as não enviadas',
      async (status, code, reason) => {
        const { user, sizes } = open({ upload: () => failure(status, code) });

        await choose(user, file(11), file(12), file(13));

        expect(await failures()).toEqual([
          `11.jpg: ${reason}`,
          `12.jpg: ${NOT_SENT}`,
          `13.jpg: ${NOT_SENT}`,
        ]);
        expect(sizes()).toEqual([11]);
      },
    );

    it.each([
      [404, 'LISTING_NOT_FOUND'],
      [403, 'FORBIDDEN'],
    ])(
      'num %i %s, para a fila e troca a tela por "Anúncio não encontrado."',
      async (status, code) => {
        const { user, sizes } = open({ upload: () => failure(status, code) });

        await choose(user, file(11), file(12));

        const message = await byText('Anúncio não encontrado.');
        expect(message).toHaveFocus();
        expect(sizes()).toEqual([11]);
      },
    );

    it('quando a resposta se perde, mostra a foto gravada e não afirma que falhou', async () => {
      const { user } = open({
        upload: (state) => {
          state.save();
          return HttpResponse.error();
        },
      });

      await choose(user, file(11));

      expect(await failures()).toEqual([`11.jpg: ${UNCONFIRMED}`]);
      await byText('1 de 10 fotos');
    });

    it('com falhas, o foco vai para o alerta e não há "0 fotos adicionadas."', async () => {
      const { user } = open({
        upload: () => failure(400, 'INVALID_PHOTO'),
      });

      await choose(user, file(11));

      expect(await alertBox()).toHaveFocus();
      expect(screen.queryByText(/adicionada/)).toBeNull();
    });

    it('sem falhas, o foco vai para o aviso de sucesso, no plural', async () => {
      const { user } = open();

      await choose(user, file(11), file(12));

      const notice = await byText('2 fotos adicionadas.');
      expect(notice).toHaveAttribute('role', 'status');
      expect(notice).toHaveFocus();
    });

    it('fecha a confirmação aberta ao começar', async () => {
      const gate = deferred();
      const { user } = open({
        listing: withPhotos(1),
        upload: async (state) => {
          await gate.promise;
          return state.save();
        },
      });
      await user.click(
        await present(() =>
          screen.queryByRole('button', { name: 'Apagar foto 1' }),
        ),
      );
      await byText('Quer mesmo apagar esta foto?');

      await choose(user, file(11));

      await byText('Enviando 1 de 1…');
      expect(screen.queryByText('Quer mesmo apagar esta foto?')).toBeNull();
      expect(
        screen.getByRole('button', { name: 'Apagar foto 1' }),
      ).toBeDisabled();
      expect(await picker()).toBeDisabled();
      gate.release();
      await byText('1 foto adicionada.');
    });

    it('offline, falha na hora e não envia de novo quando a rede volta', async () => {
      const { user, requests } = open({ upload: () => HttpResponse.error() });
      await picker();
      onTestFinished(() => onlineManager.setOnline(true));
      act(() => onlineManager.setOnline(false));

      await choose(user, file(11));

      expect(await failures()).toEqual([`11.jpg: ${UNCONFIRMED}`]);
      act(() => onlineManager.setOnline(true));
      expect(requests).toHaveLength(1);
    });

    it('depois de uma falha, o próximo envio funciona', async () => {
      const { user } = open({
        upload: (state, { size }) =>
          size === 11 ? failure(500, 'INTERNAL_ERROR') : state.save(),
      });
      await choose(user, file(11));
      await alertBox();

      await choose(user, file(12));

      await byText('1 foto adicionada.');
    });

    it('uma busca antiga que chega depois não desfaz a grade', async () => {
      const oldRead = deferred();
      const lastUpload = deferred();
      let held = false;
      const before = withPhotos(1);
      const { user, queryClient, detail } = open({
        listing: before,
        read: async () => {
          if (!held) return null;
          held = false;
          await oldRead.promise;
          return HttpResponse.json(before);
        },
        upload: async (state, { size }) => {
          if (size === 12) await lastUpload.promise;
          return state.save();
        },
      });
      await byText('1 de 10 fotos');
      held = true;
      const count = detail.requests.length;
      act(() => {
        void queryClient.refetchQueries({ queryKey: DETAIL_KEY });
      });
      await waitFor(() => expect(detail.requests).toHaveLength(count + 1));
      await choose(user, file(11), file(12));
      await byText('2 de 10 fotos');

      oldRead.release();
      await new Promise((resolve) => setTimeout(resolve, 50));

      expect(screen.getByText('2 de 10 fotos')).toBeInTheDocument();
      lastUpload.release();
      await byText('2 fotos adicionadas.');
    });
  });

  describe('sair no meio', () => {
    it('termina a foto em andamento e não envia a seguinte', async () => {
      const gate = deferred();
      const errors = vi.spyOn(console, 'error');
      onTestFinished(() => errors.mockRestore());
      const { user, sizes, state } = open({
        upload: async (current) => {
          await gate.promise;
          return current.save();
        },
      });
      await choose(user, file(11), file(12));
      await waitFor(() => expect(sizes()).toEqual([11]));
      await user.click(
        screen.getByRole('link', { name: 'Ir para Meus anúncios' }),
      );

      gate.release();
      await waitFor(() => expect(state.listing.photos).toHaveLength(1));
      await new Promise((resolve) => setTimeout(resolve, 50));

      expect(sizes()).toEqual([11]);
      expect(errors).not.toHaveBeenCalled();
    });

    it('quem sai da conta durante o envio não deixa o anúncio no cache', async () => {
      const gate = deferred();
      const { user, queryClient, sizes, state, currentPath } = open({
        upload: async (current) => {
          await gate.promise;
          return current.save();
        },
      });
      server.use(respondLogout().handler);
      await choose(user, file(11));
      await waitFor(() => expect(sizes()).toEqual([11]));
      await user.click(screen.getByRole('link', { name: 'Minha conta' }));
      await user.click(
        await present(() => screen.queryByRole('button', { name: 'Sair' })),
      );
      await waitFor(() => expect(currentPath()).toBe('/login'));

      gate.release();
      await waitFor(() => expect(state.listing.photos).toHaveLength(1));
      await new Promise((resolve) => setTimeout(resolve, 50));

      expect(queryClient.getQueryData(DETAIL_KEY)).toBeUndefined();
    });

    it('num 401 no meio, não envia a seguinte, vai para o login e não sobra dado privado', async () => {
      const { user, sizes, currentPath, queryClient } = open({
        upload: (state, { size }) =>
          size === 12 ? failure(401, 'UNAUTHENTICATED') : state.save(),
      });

      await picker();
      queryClient.setQueryData(['listings', 'mine'], myListingsPage([]));

      await choose(user, file(11), file(12), file(13));

      await waitFor(() => expect(currentPath()).toBe(loginPathFrom(PATH)));
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(sizes()).toEqual([11, 12]);
      expect(queryClient.getQueryData(DETAIL_KEY)).toBeUndefined();
      expect(queryClient.getQueryData(['listings', 'mine'])).toBeUndefined();
    });

    it('dois envios no mesmo instante fazem uma fila só', async () => {
      const { sizes } = open();
      const input = await picker();
      const pick = (chosen: File) =>
        fireEvent.change(input, { target: { files: [chosen] } });

      act(() => {
        pick(file(11));
        pick(file(12));
      });

      await byText('1 foto adicionada.');
      expect(sizes()).toEqual([11]);
    });

    it.each([
      ['rede', () => HttpResponse.error()],
      ['5xx', () => failure(500, 'INTERNAL_ERROR')],
    ])(
      'envio com erro de %s e a busca do fim falhando pede para recarregar',
      async (_, respond) => {
        let broken = false;
        const { user } = open({
          read: () => (broken ? HttpResponse.error() : null),
          upload: () => {
            broken = true;
            return respond();
          },
        });

        await choose(user, file(11));

        expect(await failures()).toEqual([
          '11.jpg: Não deu para confirmar. Recarregue a página e confira as fotos antes de enviar de novo.',
        ]);
      },
    );
  });

  describe('o que o leitor de tela ouve', () => {
    const live = () => present(() => screen.queryByRole('status'));

    it('o andamento aparece na mesma região, montada antes do envio', async () => {
      const gate = deferred();
      const { user } = open({
        upload: async (current) => {
          await gate.promise;
          return current.save();
        },
      });
      await picker();
      const region = await live();
      expect(region).toBeEmptyDOMElement();

      await choose(user, file(11));

      await waitFor(() => expect(region).toHaveTextContent('Enviando 1 de 1…'));
      expect(region).not.toHaveClass('sr-only');
      gate.release();
      await byText('1 foto adicionada.');
    });

    it('no sucesso parcial, a contagem aparece na região, sem o foco', async () => {
      open();
      const user = userEvent.setup({ applyAccept: false });
      await picker();
      const region = await live();

      await choose(user, file(11), file(12, 'x.gif', 'image/gif'));

      await waitFor(() =>
        expect(region).toHaveTextContent('1 foto adicionada.'),
      );
      expect(document.activeElement).toBe(await alertBox());
    });
  });
});
