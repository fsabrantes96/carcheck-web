import { act, screen, waitFor, within } from '@testing-library/react';
import { HttpResponse } from 'msw';
import {
  NETWORK_MESSAGE,
  SERVER_MESSAGE,
  TOO_MANY_ATTEMPTS_MESSAGE,
} from '../api/commonMessages';
import { tokenStore } from '../api/tokenStore';
import type { ListingAction } from '../features/listings/listingActions';
import { UPDATED_STATE } from '../features/listings/myListingsPaths';
import {
  errorBody,
  MARIA,
  myListing,
  myListingsPage,
  respondActivateListing,
  respondArchiveListing,
  respondMarkListingSold,
  respondMe,
  respondMyListings,
  respondPauseListing,
  type MyListing,
} from '../test/api';
import { renderApp } from '../test/renderApp';
import { server } from '../test/server';

const PATH = '/meus-anuncios';
const LIMIT = 'Mostrando os 50 anúncios mais recentes.';
const WARNING =
  'Os pedidos de avaliação em aberto deste anúncio, se houver, serão cancelados.';

const FIRST = myListing({ title: 'Honda Civic EXL 2.0' });
const SECOND = myListing({
  id: '3f2b8c1d-1111-4222-8333-444455556666',
  title: 'Toyota Corolla XEi',
});

interface Case {
  /** Status do anúncio em que a ação existe e o que ela deixa. */
  from: MyListing['status'];
  to: MyListing['status'];
  button: string;
  /** O "Sim, …" da confirmação; null quando a ação vai direto. */
  yes: string | null;
  sending: string;
  notice: string;
  generic: string;
}

const CASES: Record<ListingAction, Case> = {
  pause: {
    from: 'ACTIVE',
    to: 'PAUSED',
    button: 'Pausar',
    yes: 'Sim, pausar',
    sending: 'Pausando…',
    notice: 'Anúncio pausado.',
    generic: 'Não foi possível pausar o anúncio. Tente de novo.',
  },
  activate: {
    from: 'PAUSED',
    to: 'ACTIVE',
    button: 'Reativar',
    yes: null,
    sending: 'Reativando…',
    notice: 'Anúncio reativado.',
    generic: 'Não foi possível reativar o anúncio. Tente de novo.',
  },
  markSold: {
    from: 'ACTIVE',
    to: 'SOLD',
    button: 'Marcar como vendido',
    yes: 'Sim, marcar como vendido',
    sending: 'Marcando…',
    notice: 'Anúncio marcado como vendido.',
    generic: 'Não foi possível marcar o anúncio como vendido. Tente de novo.',
  },
  archive: {
    from: 'ACTIVE',
    to: 'ARCHIVED',
    button: 'Excluir',
    yes: 'Sim, excluir',
    sending: 'Excluindo…',
    notice: 'Anúncio excluído.',
    generic: 'Não foi possível excluir o anúncio. Tente de novo.',
  },
};

const ACTIONS = Object.keys(CASES) as ListingAction[];

type Page = ReturnType<typeof myListingsPage> | Response;
type ActionResponse = Response | MyListing | Promise<Response | MyListing>;

/** Cada ação com a lista antes dela no status em que ela existe. */
function listedFor(action: ListingAction): MyListing {
  return { ...FIRST, status: CASES[action].from };
}

function failure(status: number, code: string): Response {
  return HttpResponse.json(
    { ...errorBody(status, 'CONFLICT', 'texto do back'), code },
    { status },
  );
}

interface Options {
  /** As respostas do GET /listings/mine, em ordem; a última se repete. */
  pages?: Page[];
  /** O que cada rota responde; o padrão é o anúncio no status novo. */
  respond?: Partial<Record<ListingAction, () => ActionResponse>>;
}

function open({ pages, respond = {} }: Options = {}) {
  tokenStore.set(MARIA.token);
  const sequence = pages ?? [myListingsPage([FIRST, SECOND])];
  // A ordem das chamadas à API, de todas as rotas.
  const calls: string[] = [];
  let fetched = 0;
  const mine = respondMyListings(() => {
    calls.push('GET');
    const page = sequence[Math.min(fetched, sequence.length - 1)]!;
    fetched += 1;
    return page;
  });

  function answer(action: ListingAction, id: string): ActionResponse {
    calls.push(`${action} ${id}`);
    const custom = respond[action];
    if (custom) return custom();
    return { ...FIRST, id, status: CASES[action].to };
  }

  const pause = respondPauseListing(({ id }) => answer('pause', id));
  const activate = respondActivateListing(({ id }) => answer('activate', id));
  const markSold = respondMarkListingSold(({ id }) => answer('markSold', id));
  const archive = respondArchiveListing(async ({ id }) => {
    const result = await answer('archive', id);
    return result instanceof Response ? result : undefined;
  });
  server.use(
    respondMe(MARIA.user).handler,
    mine.handler,
    pause.handler,
    activate.handler,
    markSold.handler,
    archive.handler,
  );
  const requests = {
    pause: pause.requests,
    activate: activate.requests,
    markSold: markSold.requests,
    archive: archive.requests,
  };
  return { ...renderApp(PATH), mine, calls, requests };
}

/** Espera o elemento aparecer, falhando por asserção quando ele não vem. */
async function present(query: () => HTMLElement | null): Promise<HTMLElement> {
  await waitFor(() => {
    expect(query()).not.toBeNull();
    expect(query()).toBeInTheDocument();
  });
  return query()!;
}

async function cardOf(title: string): Promise<HTMLElement> {
  const heading = await present(() =>
    screen.queryByRole('heading', { level: 2, name: title }),
  );
  return heading.closest('article')!;
}

const button = (root: HTMLElement, name: string) =>
  present(() => within(root).queryByRole('button', { name }));

/** O texto dos links e botões do cartão, na ordem em que aparecem. */
function controls(root: HTMLElement): (string | null)[] {
  return Array.from(root.querySelectorAll('a, button'), (el) => el.textContent);
}

type User = ReturnType<typeof open>['user'];

/** Clica na ação e, quando ela pede confirmação, no "Sim, …". */
async function perform(user: User, root: HTMLElement, action: ListingAction) {
  const { button: name, yes } = CASES[action];
  await user.click(await button(root, name));
  if (yes !== null) await user.click(await button(root, yes));
}

const noticeBox = (text: string) => present(() => screen.queryByText(text));
const alertIn = (root: HTMLElement) =>
  present(() => within(root).queryByRole('alert'));

describe('tela Meus anúncios: ações do anúncio', () => {
  beforeEach(() => {
    tokenStore.clear();
  });

  afterEach(() => {
    tokenStore.clear();
  });

  describe('botões', () => {
    it.each([
      [
        'ACTIVE',
        [
          'Ver anúncio',
          'Editar',
          'Fotos',
          'Pausar',
          'Marcar como vendido',
          'Excluir',
        ],
      ],
      [
        'PAUSED',
        ['Editar', 'Fotos', 'Reativar', 'Marcar como vendido', 'Excluir'],
      ],
      ['SOLD', ['Editar', 'Fotos', 'Excluir']],
      ['ARCHIVED', []],
      ['SUSPENDED', []],
    ])('no status %s, o cartão tem %j', async (status, names) => {
      open({
        pages: [
          myListingsPage([
            myListing({ status: status as MyListing['status'] }),
          ]),
        ],
      });

      const civic = await cardOf(FIRST.title);

      expect(controls(civic)).toEqual(names);
    });
  });

  describe('confirmação', () => {
    const CONFIRMATIONS = [
      [
        'Pausar',
        'Quer mesmo pausar este anúncio? Ele sai da busca até você reativar.',
        'Não, manter',
        'Sim, pausar',
      ],
      [
        'Marcar como vendido',
        'Quer mesmo marcar este anúncio como vendido? Ele sai da busca e não volta a ficar ativo.',
        'Não, voltar',
        'Sim, marcar como vendido',
      ],
      [
        'Excluir',
        'Quer mesmo excluir este anúncio? Ele sai da sua lista e da busca. Não dá para desfazer.',
        'Não, manter',
        'Sim, excluir',
      ],
    ] as const;

    it.each(CONFIRMATIONS)(
      'em "%s", pergunta, avisa dos pedidos em aberto e não envia nada',
      async (name, question, no, yes) => {
        const { user, calls } = open();
        const civic = await cardOf(FIRST.title);

        await user.click(await button(civic, name));

        await present(() => within(civic).queryByText(question));
        expect(within(civic).getByText(WARNING)).toBeInTheDocument();
        expect(within(civic).getByRole('button', { name: no })).toBeVisible();
        expect(within(civic).getByRole('button', { name: yes })).toBeVisible();
        expect(within(civic).queryByRole('button', { name })).toBeNull();
        expect(calls).toEqual(['GET']);
      },
    );

    it.each(CONFIRMATIONS)(
      'em "%s", o "Não" tem o foco e as duas respostas descrevem a pergunta e o aviso',
      async (name, question, no, yes) => {
        const { user } = open();
        const civic = await cardOf(FIRST.title);

        await user.click(await button(civic, name));

        const keep = await button(civic, no);
        expect(keep).toHaveFocus();
        expect(keep).toHaveAccessibleDescription(`${question} ${WARNING}`);
        expect(
          within(civic).getByRole('button', { name: yes }),
        ).toHaveAccessibleDescription(`${question} ${WARNING}`);
      },
    );

    it.each(CONFIRMATIONS)(
      'em "%s", o "Não" volta aos botões com o foco e não envia nada',
      async (name, _question, no) => {
        const { user, calls } = open();
        const civic = await cardOf(FIRST.title);
        await user.click(await button(civic, name));

        await user.click(await button(civic, no));

        const again = await button(civic, name);
        expect(again).toHaveFocus();
        expect(calls).toEqual(['GET']);
      },
    );

    it('só uma confirmação fica aberta por vez na página', async () => {
      const { user } = open();
      const first = await cardOf(FIRST.title);
      const second = await cardOf(SECOND.title);
      await user.click(await button(first, 'Pausar'));
      await button(first, 'Sim, pausar');

      await user.click(await button(second, 'Excluir'));

      await button(second, 'Sim, excluir');
      await button(first, 'Pausar');
      expect(
        within(first).queryByRole('button', { name: 'Sim, pausar' }),
      ).toBeNull();
    });

    it('"Reativar" envia direto, sem confirmação', async () => {
      const { user, requests } = open({
        pages: [myListingsPage([{ ...FIRST, status: 'PAUSED' }, SECOND])],
      });
      const civic = await cardOf(FIRST.title);

      await user.click(await button(civic, 'Reativar'));

      await noticeBox('Anúncio reativado.');
      expect(requests.activate).toHaveLength(1);
    });
  });

  describe('envio', () => {
    it.each(ACTIONS)(
      'em %s, envia à rota do anúncio, com o id e o Authorization',
      async (action) => {
        const { user, requests } = open({
          pages: [myListingsPage([listedFor(action), SECOND])],
        });
        const civic = await cardOf(FIRST.title);

        await perform(user, civic, action);

        await noticeBox(CASES[action].notice);
        expect(requests[action]).toEqual([
          { id: FIRST.id, authorization: `Bearer ${MARIA.token}` },
        ]);
        for (const other of ACTIONS.filter((name) => name !== action)) {
          expect(requests[other]).toEqual([]);
        }
      },
    );

    it.each([
      ['PAUSED', 'markSold'],
      ['PAUSED', 'archive'],
      ['SOLD', 'archive'],
    ] as const)(
      'no status %s, "%s" envia só à rota dela, com o id e o Authorization',
      async (status, action) => {
        const { user, requests } = open({
          pages: [myListingsPage([{ ...FIRST, status }, SECOND])],
        });
        const civic = await cardOf(FIRST.title);

        await perform(user, civic, action);

        await noticeBox(CASES[action].notice);
        expect(requests[action]).toEqual([
          { id: FIRST.id, authorization: `Bearer ${MARIA.token}` },
        ]);
        for (const other of ACTIONS.filter((name) => name !== action)) {
          expect(requests[other]).toEqual([]);
        }
      },
    );

    it('durante o envio, "Ver anúncio" e "Editar" dos outros cartões continuam habilitados', async () => {
      let release: () => void = () => undefined;
      const gate = new Promise<void>((resolve) => {
        release = resolve;
      });
      const { user } = open({
        respond: {
          pause: async () => {
            await gate;
            return { ...FIRST, status: 'PAUSED' };
          },
        },
      });
      const first = await cardOf(FIRST.title);
      const second = await cardOf(SECOND.title);

      await perform(user, first, 'pause');

      await button(first, 'Pausando…');
      const view = within(second).getByRole('link', { name: 'Ver anúncio' });
      const edit = within(second).getByRole('link', { name: 'Editar' });
      expect(view).toBeEnabled();
      expect(view).toHaveAttribute('href', `/anuncios/${SECOND.id}`);
      expect(edit).toBeEnabled();
      expect(edit).toHaveAttribute(
        'href',
        `/meus-anuncios/${SECOND.id}/editar`,
      );
      release();
      await noticeBox('Anúncio pausado.');
    });

    it('dois cliques seguidos em "Sim, pausar" enviam uma vez só', async () => {
      const { user, requests } = open();
      const civic = await cardOf(FIRST.title);
      await user.click(await button(civic, 'Pausar'));

      await user.dblClick(await button(civic, 'Sim, pausar'));

      await noticeBox('Anúncio pausado.');
      expect(requests.pause).toHaveLength(1);
    });

    it.each(ACTIONS)(
      'em %s, durante o envio o botão mostra o gerúndio e os botões dos cartões ficam desabilitados',
      async (action) => {
        let release: () => void = () => undefined;
        const gate = new Promise<void>((resolve) => {
          release = resolve;
        });
        const { user } = open({
          pages: [myListingsPage([listedFor(action), SECOND])],
          respond: {
            [action]: async () => {
              await gate;
              return { ...FIRST, status: CASES[action].to };
            },
          },
        });
        const first = await cardOf(FIRST.title);
        const second = await cardOf(SECOND.title);

        await perform(user, first, action);

        const sending = await button(first, CASES[action].sending);
        expect(sending).toBeDisabled();
        for (const other of within(second).getAllByRole('button')) {
          expect(other).toBeDisabled();
        }
        release();
        await noticeBox(CASES[action].notice);
      },
    );
  });

  describe('sucesso', () => {
    it.each(ACTIONS)(
      'em %s, mostra o aviso de sucesso com o foco',
      async (action) => {
        const { user } = open({
          pages: [myListingsPage([listedFor(action), SECOND])],
        });
        const civic = await cardOf(FIRST.title);

        await perform(user, civic, action);

        const notice = await noticeBox(CASES[action].notice);
        expect(notice).toHaveAttribute('role', 'status');
        expect(notice).toHaveFocus();
      },
    );

    it('o aviso some na próxima ação do usuário', async () => {
      const { user } = open({
        pages: [
          myListingsPage([FIRST, SECOND]),
          myListingsPage([{ ...FIRST, status: 'PAUSED' }, SECOND]),
        ],
      });
      const civic = await cardOf(FIRST.title);
      await perform(user, civic, 'pause');
      await noticeBox('Anúncio pausado.');

      await user.click(await button(civic, 'Excluir'));

      await button(civic, 'Sim, excluir');
      expect(screen.queryByText('Anúncio pausado.')).toBeNull();
    });

    it('o aviso de chegada ("Anúncio atualizado.") some na primeira ação', async () => {
      const { user, router } = open();
      const civic = await cardOf(FIRST.title);
      await act(() =>
        router.navigate(PATH, { state: UPDATED_STATE, replace: true }),
      );
      await noticeBox('Anúncio atualizado.');

      await user.click(await button(civic, 'Excluir'));

      await button(civic, 'Sim, excluir');
      expect(screen.queryByText('Anúncio atualizado.')).toBeNull();
    });

    it('pausar grava o anúncio devolvido, mesmo se a lista nova falhar, e mantém os outros', async () => {
      const { user } = open({
        pages: [myListingsPage([FIRST, SECOND]), HttpResponse.error()],
      });
      const civic = await cardOf(FIRST.title);

      await perform(user, civic, 'pause');

      await noticeBox('Anúncio pausado.');
      expect(within(civic).getByText('Pausado')).toBeInTheDocument();
      const second = await cardOf(SECOND.title);
      expect(within(second).getByText('Ativo')).toBeInTheDocument();
      expect(
        screen
          .getAllByRole('heading', { level: 2 })
          .map((heading) => heading.textContent),
      ).toEqual([FIRST.title, SECOND.title]);
    });

    it('excluir tira o anúncio da lista, mesmo se a lista nova falhar', async () => {
      const { user } = open({
        pages: [myListingsPage([FIRST, SECOND]), HttpResponse.error()],
      });
      const civic = await cardOf(FIRST.title);

      await perform(user, civic, 'archive');

      await noticeBox('Anúncio excluído.');
      expect(
        screen.queryByRole('heading', { level: 2, name: FIRST.title }),
      ).toBeNull();
      expect(
        screen.getByRole('heading', { level: 2, name: SECOND.title }),
      ).toBeInTheDocument();
    });

    it('excluir também reduz o total, e o aviso do limite não aparece com a lista toda recebida', async () => {
      const others = Array.from({ length: 49 }, (_, index) =>
        myListing({
          id: `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
          title: `Carro ${index}`,
        }),
      );
      const { user } = open({
        pages: [myListingsPage([FIRST, ...others], 50), HttpResponse.error()],
      });
      const civic = await cardOf(FIRST.title);
      expect(screen.queryByText(LIMIT)).toBeNull();

      await perform(user, civic, 'archive');

      await noticeBox('Anúncio excluído.');
      expect(screen.queryByText(LIMIT)).toBeNull();
    });

    it.each(ACTIONS)(
      'em %s, invalida a busca pública e os agendamentos e tira do cache só o anúncio',
      async (action) => {
        const { user, queryClient } = open({
          pages: [myListingsPage([listedFor(action), SECOND])],
        });
        queryClient.setQueryData(['listings', { city: 'Boituva' }], {});
        queryClient.setQueryData(['appointments', 'BUYER'], {});
        queryClient.setQueryData(['listing', FIRST.id], {});
        queryClient.setQueryData(['listing', SECOND.id], {});
        queryClient.setQueryData(['listings', 'mine', FIRST.id], {});
        queryClient.setQueryData(['listings', 'mine', SECOND.id], {});
        const civic = await cardOf(FIRST.title);

        await perform(user, civic, action);

        await noticeBox(CASES[action].notice);
        expect(
          queryClient.getQueryState(['listings', { city: 'Boituva' }])
            ?.isInvalidated,
        ).toBe(true);
        expect(
          queryClient.getQueryState(['appointments', 'BUYER'])?.isInvalidated,
        ).toBe(true);
        expect(queryClient.getQueryData(['listing', FIRST.id])).toBeUndefined();
        expect(
          queryClient.getQueryData(['listings', 'mine', FIRST.id]),
        ).toBeUndefined();
        expect(queryClient.getQueryData(['listing', SECOND.id])).toEqual({});
        expect(
          queryClient.getQueryData(['listings', 'mine', SECOND.id]),
        ).toEqual({});
      },
    );
  });

  describe('erros', () => {
    const REFRESH = [
      [409, 'INVALID_STATE'],
      [409, 'STATE_CHANGED'],
      [404, 'LISTING_NOT_FOUND'],
    ] as const;

    it.each(REFRESH)(
      'num %i %s, busca a lista antes e, com a ação ainda disponível, pede para conferir',
      async (status, code) => {
        const { user, calls } = open({
          respond: { pause: () => failure(status, code) },
        });
        const civic = await cardOf(FIRST.title);

        await perform(user, civic, 'pause');

        expect(await alertIn(civic)).toHaveTextContent(
          'Este anúncio mudou. A lista foi atualizada; confira e tente de novo.',
        );
        expect(calls).toEqual(['GET', `pause ${FIRST.id}`, 'GET']);
      },
    );

    it.each(REFRESH)(
      'num %i %s, com a ação fora do status novo, diz que não está mais disponível',
      async (status, code) => {
        const { user } = open({
          pages: [
            myListingsPage([FIRST, SECOND]),
            myListingsPage([{ ...FIRST, status: 'PAUSED' }, SECOND]),
          ],
          respond: { pause: () => failure(status, code) },
        });
        const civic = await cardOf(FIRST.title);

        await perform(user, civic, 'pause');

        expect(await alertIn(civic)).toHaveTextContent(
          'Este anúncio mudou e esta ação não está mais disponível.',
        );
      },
    );

    it.each(REFRESH)(
      'num %i %s, com o anúncio num status desconhecido na lista nova, diz que não está mais disponível',
      async (status, code) => {
        const { user } = open({
          pages: [
            myListingsPage([FIRST, SECOND]),
            myListingsPage([
              { ...FIRST, status: 'SUSPENDED' as MyListing['status'] },
              SECOND,
            ]),
          ],
          respond: { pause: () => failure(status, code) },
        });
        const civic = await cardOf(FIRST.title);

        await perform(user, civic, 'pause');

        expect(await alertIn(civic)).toHaveTextContent(
          'Este anúncio mudou e esta ação não está mais disponível.',
        );
      },
    );

    const REFETCH_FAILURES = [
      ['a rede cai', () => HttpResponse.error()],
      ['o back erra', () => failure(500, 'INTERNAL_ERROR')],
    ] as const;

    it.each(
      REFRESH.flatMap(([status, code]) =>
        REFETCH_FAILURES.map(
          ([name, make]) => [status, code, name, make] as const,
        ),
      ),
    )(
      'num %i %s, com a busca da lista falhando (%s), avisa que não conseguiu atualizar',
      async (status, code, _name, make) => {
        const { user } = open({
          pages: [myListingsPage([FIRST, SECOND]), make()],
          respond: { pause: () => failure(status, code) },
        });
        const civic = await cardOf(FIRST.title);

        await perform(user, civic, 'pause');

        expect(await alertIn(civic)).toHaveTextContent(
          'Não foi possível atualizar a lista. Tente de novo.',
        );
      },
    );

    it.each(REFRESH)(
      'num %i %s, com o anúncio fora da lista nova, avisa no topo com o foco',
      async (status, code) => {
        const { user } = open({
          pages: [myListingsPage([FIRST, SECOND]), myListingsPage([SECOND])],
          respond: { pause: () => failure(status, code) },
        });
        const civic = await cardOf(FIRST.title);

        await perform(user, civic, 'pause');

        const top = await present(() => screen.queryByRole('alert'));
        expect(top).toHaveTextContent('Não encontramos este anúncio.');
        expect(top).toHaveFocus();
        expect(
          screen.queryByRole('heading', { level: 2, name: FIRST.title }),
        ).toBeNull();
      },
    );

    it('num 403 FORBIDDEN, mostra "Anúncio não encontrado." no cartão, sem buscar a lista', async () => {
      const { user, calls } = open({
        respond: { pause: () => failure(403, 'FORBIDDEN') },
      });
      const civic = await cardOf(FIRST.title);

      await perform(user, civic, 'pause');

      expect(await alertIn(civic)).toHaveTextContent('Anúncio não encontrado.');
      expect(calls).toEqual(['GET', `pause ${FIRST.id}`]);
    });

    it('num 409 LISTING_HAS_PAID_APPOINTMENT, explica a avaliação paga, sem buscar a lista', async () => {
      const { user, calls } = open({
        respond: {
          archive: () => failure(409, 'LISTING_HAS_PAID_APPOINTMENT'),
        },
      });
      const civic = await cardOf(FIRST.title);

      await perform(user, civic, 'archive');

      expect(await alertIn(civic)).toHaveTextContent(
        'Este anúncio tem uma avaliação paga em andamento. Não é possível pausar, vender ou excluir agora.',
      );
      expect(calls).toEqual(['GET', `archive ${FIRST.id}`]);
    });

    it('num 409 TRANSACTION_CONFLICT, pede para tentar de novo, sem buscar a lista', async () => {
      const { user, calls } = open({
        respond: { markSold: () => failure(409, 'TRANSACTION_CONFLICT') },
      });
      const civic = await cardOf(FIRST.title);

      await perform(user, civic, 'markSold');

      expect(await alertIn(civic)).toHaveTextContent(
        'Não foi possível concluir agora. Tente de novo em instantes.',
      );
      expect(calls).toEqual(['GET', `markSold ${FIRST.id}`]);
    });

    it.each([
      ['a rede cai', () => HttpResponse.error(), NETWORK_MESSAGE],
      [
        'o back limita as requisições',
        () => failure(429, 'TOO_MANY_REQUESTS'),
        TOO_MANY_ATTEMPTS_MESSAGE,
      ],
      ['o back erra', () => failure(500, 'INTERNAL_ERROR'), SERVER_MESSAGE],
    ])('quando %s, usa a mensagem comum', async (_name, respond, message) => {
      const { user } = open({ respond: { pause: respond } });
      const civic = await cardOf(FIRST.title);

      await perform(user, civic, 'pause');

      expect(await alertIn(civic)).toHaveTextContent(message);
    });

    it.each(ACTIONS)(
      'em %s, um 400 INVALID_ID usa a frase genérica da ação',
      async (action) => {
        const { user } = open({
          pages: [myListingsPage([listedFor(action), SECOND])],
          respond: { [action]: () => failure(400, 'INVALID_ID') },
        });
        const civic = await cardOf(FIRST.title);

        await perform(user, civic, action);

        expect(await alertIn(civic)).toHaveTextContent(CASES[action].generic);
      },
    );

    it.each(ACTIONS)(
      'em %s, um code desconhecido usa a frase genérica da ação, sem buscar a lista',
      async (action) => {
        const { user, calls } = open({
          pages: [myListingsPage([listedFor(action), SECOND])],
          respond: { [action]: () => failure(409, 'CODE_NOVO') },
        });
        const civic = await cardOf(FIRST.title);

        await perform(user, civic, action);

        expect(await alertIn(civic)).toHaveTextContent(CASES[action].generic);
        expect(calls).toEqual(['GET', `${action} ${FIRST.id}`]);
      },
    );

    it('o erro do cartão tem o foco e some na próxima ação', async () => {
      const { user } = open({
        respond: { pause: () => failure(409, 'TRANSACTION_CONFLICT') },
      });
      const civic = await cardOf(FIRST.title);
      await perform(user, civic, 'pause');
      const alert = await alertIn(civic);
      expect(alert).toHaveFocus();

      await user.click(await button(civic, 'Excluir'));

      await button(civic, 'Sim, excluir');
      expect(within(civic).queryByRole('alert')).toBeNull();
    });
  });
});
