import { onlineManager } from '@tanstack/react-query';
import { act, screen, waitFor, within } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
import { HttpResponse } from 'msw';
import {
  adminInspector,
  adminInspectorsPage,
  ADMINA,
  errorBody,
  inspectorsPage,
  meBySession,
  respondAdminAction,
  respondAdminInspectors,
  type AdminInspector,
  type AdminInspectorsRequest,
} from '../test/api';
import { renderApp } from '../test/renderApp';
import { server } from '../test/server';
import { serverSession } from '../test/serverSession';
import { clearSession, openSession } from '../test/session';

const PATH = '/admin/avaliadores';
const ADMIN_ONLY = 'Esta página é para administradores.';
const NETWORK =
  'Sem conexão com o servidor. Verifique sua internet e tente de novo.';

const VERIFY_QUESTION =
  'Quer mesmo verificar este avaliador? Ele recebe um aviso por e-mail e, com o perfil completo, aparece na busca.';
const VERIFY_WARNING =
  'Antes, confira fora do site quem é a pessoa e a experiência dela.';
const UNVERIFY_QUESTION =
  'Quer mesmo tirar a verificação? O avaliador sai da busca e não consegue aceitar pedidos.';
const NONE_WARNING = 'Ele não tem avaliação confirmada.';
const CHANGED = 'Este perfil mudou. A lista foi atualizada.';
const CHANGED_NOT_REFRESHED =
  'Este perfil mudou, e não foi possível atualizar a lista. Tente de novo.';

const ANA = adminInspector();
const BRUNO = adminInspector({
  id: '00000000-0000-4000-8000-0000000000b1',
  name: 'Bruno Reis',
  email: 'bruno@example.com',
});
const CARLA = adminInspector({
  id: '00000000-0000-4000-8000-0000000000c1',
  name: 'Carla Dias',
  email: 'carla@example.com',
  verified: true,
});

function filler(count: number): AdminInspector[] {
  return Array.from({ length: count }, (_, index) =>
    adminInspector({
      id: `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
      name: `Perfil ${index + 1}`,
    }),
  );
}

interface Options {
  path?: string;
  /** Resposta das ações; sem ela, o back simulado muda o perfil. */
  answer?: (id: string) => Response | Promise<Response | undefined> | undefined;
  /** A partir daqui a lista responde isto (erro). */
  listFails?: () => boolean;
}

/** Back simulado: a lista reflete o que as ações mudaram. */
function open(initial: AdminInspector[], options: Options = {}) {
  let items = initial;
  const list = respondAdminInspectors((request: AdminInspectorsRequest) => {
    if (options.listFails?.()) return HttpResponse.error();
    const wanted = request.status === 'VERIFIED';
    const all = items.filter((item) => item.verified === wanted);
    const page = Number(request.page);
    return adminInspectorsPage(
      all.slice((page - 1) * 20, page * 20),
      all.length,
      page,
    );
  });
  const act_ = (verified: boolean) => async (id: string) => {
    const answer = await options.answer?.(id);
    if (answer) return answer;
    items = items.map((item) =>
      item.id === id ? { ...item, verified } : item,
    );
    return items.find((item) => item.id === id) as AdminInspector;
  };
  const verify = respondAdminAction('verify', act_(true));
  const unverify = respondAdminAction('unverify', act_(false));
  openSession(ADMINA);
  server.use(meBySession(), list.handler, verify.handler, unverify.handler);
  return {
    ...renderApp(options.path ?? PATH),
    list,
    verify,
    unverify,
    remove: (id: string) => {
      items = items.filter((item) => item.id !== id);
    },
  };
}

async function cardOf(name: string): Promise<HTMLElement> {
  const heading = await screen.findByRole('heading', { level: 2, name });
  return heading.closest('article') as HTMLElement;
}

function buttonIn(card: HTMLElement, name: string) {
  return within(card).getByRole('button', { name });
}

/** Abre a confirmação do cartão e diz que sim. */
async function confirmVerify(user: UserEvent, name: string) {
  const card = await cardOf(name);
  await user.click(buttonIn(card, 'Verificar'));
  await user.click(buttonIn(card, 'Sim, verificar'));
}

async function confirmUnverify(user: UserEvent, name: string) {
  const card = await cardOf(name);
  await user.click(buttonIn(card, 'Tirar verificação'));
  await user.click(buttonIn(card, 'Sim, tirar'));
}

/** O aviso do topo, pelo texto. */
async function notice(message: string) {
  const element = await screen.findByText(message);
  await waitFor(() => expect(element).toHaveFocus());
  return element;
}

function gone(name: string) {
  return screen.queryByRole('heading', { level: 2, name });
}

function deferred() {
  let release: () => void = () => {};
  const waiting = new Promise<undefined>((resolve) => {
    release = () => resolve(undefined);
  });
  return { waiting, release };
}

function fail(status: number, code: Parameters<typeof errorBody>[1]) {
  return HttpResponse.json(errorBody(status, code, 'texto do back'), {
    status,
  });
}

describe('AdminInspectorsPage: verificar e tirar a verificação', () => {
  beforeEach(() => {
    clearSession();
  });

  describe('verificar', () => {
    it('pergunta dentro do cartão antes de enviar, com o foco no "Não, voltar"', async () => {
      const { user, verify } = open([ANA]);
      const card = await cardOf(ANA.name);

      await user.click(buttonIn(card, 'Verificar'));

      expect(within(card).getByText(VERIFY_QUESTION)).toBeInTheDocument();
      expect(within(card).getByText(VERIFY_WARNING)).toBeInTheDocument();
      const no = buttonIn(card, 'Não, voltar');
      expect(no).toHaveFocus();
      const description = `${VERIFY_QUESTION} ${VERIFY_WARNING}`;
      expect(no).toHaveAccessibleDescription(description);
      expect(buttonIn(card, 'Sim, verificar')).toHaveAccessibleDescription(
        description,
      );
      expect(
        within(card).queryByRole('button', { name: 'Verificar' }),
      ).toBeNull();
      expect(verify.requests).toHaveLength(0);
    });

    it('ao desistir, fecha a confirmação e devolve o foco ao "Verificar"', async () => {
      const { user, verify } = open([ANA]);
      const card = await cardOf(ANA.name);
      await user.click(buttonIn(card, 'Verificar'));

      await user.click(buttonIn(card, 'Não, voltar'));

      expect(within(card).queryByText(VERIFY_QUESTION)).toBeNull();
      expect(buttonIn(card, 'Verificar')).toHaveFocus();
      expect(verify.requests).toHaveLength(0);
    });

    it('envia um POST só, mostra "Verificando…" e bloqueia os outros cartões', async () => {
      const pending = deferred();
      const { user, verify } = open([ANA, BRUNO], {
        answer: () => pending.waiting,
      });
      const card = await cardOf(ANA.name);
      await user.click(buttonIn(card, 'Verificar'));

      await user.dblClick(buttonIn(card, 'Sim, verificar'));

      expect(buttonIn(card, 'Verificando…')).toBeDisabled();
      expect(buttonIn(card, 'Não, voltar')).toBeDisabled();
      expect(buttonIn(await cardOf(BRUNO.name), 'Verificar')).toBeDisabled();
      await waitFor(() => expect(verify.requests).toEqual([ANA.id]));

      pending.release();
      await notice('Avaliador verificado.');
      expect(verify.requests).toEqual([ANA.id]);
    });

    it('no sucesso, o cartão sai da aba, o topo avisa com o foco e a lista é buscada de novo', async () => {
      const { user, list } = open([ANA, BRUNO]);
      await cardOf(ANA.name);
      const before = list.requests.length;

      await confirmVerify(user, ANA.name);

      const message = await notice('Avaliador verificado.');
      expect(message).toHaveAttribute('role', 'status');
      expect(gone(ANA.name)).toBeNull();
      expect(buttonIn(await cardOf(BRUNO.name), 'Verificar')).toBeEnabled();
      expect(list.requests.length).toBeGreaterThan(before);
    });

    it('com a busca nova falhando depois do sucesso, o cartão não volta', async () => {
      let broken = false;
      const { user } = open([ANA, BRUNO], {
        listFails: () => broken,
        answer: () => {
          broken = true;
          return undefined;
        },
      });

      await confirmVerify(user, ANA.name);

      await notice('Avaliador verificado.');
      expect(await screen.findByText(NETWORK)).toBeInTheDocument();
      expect(gone(ANA.name)).toBeNull();
      expect(gone(BRUNO.name)).not.toBeNull();
    });

    it('invalida as consultas de avaliadores e o próprio perfil', async () => {
      const { user, queryClient } = open([ANA]);
      await cardOf(ANA.name);
      const inspectors = ['inspectors', 'SP', 'Boituva'];
      queryClient.setQueryData(inspectors, inspectorsPage([]));
      queryClient.setQueryData(['inspector-profile'], null);

      await confirmVerify(user, ANA.name);

      await notice('Avaliador verificado.');
      expect(queryClient.getQueryState(inspectors)?.isInvalidated).toBe(true);
      expect(
        queryClient.getQueryState(['inspector-profile'])?.isInvalidated,
      ).toBe(true);
    });
  });

  describe('tirar a verificação', () => {
    const VERIFIED = `${PATH}?status=verificados`;

    it.each([
      [0, NONE_WARNING],
      [
        1,
        'A avaliação confirmada continua marcada. Combine com as pessoas o que fazer.',
      ],
      [
        2,
        'As 2 avaliações confirmadas continuam marcadas. Combine com as pessoas o que fazer.',
      ],
    ])(
      'com %s avaliações confirmadas, pergunta e avisa o que acontece',
      async (upcomingAppointments, warning) => {
        const { user, unverify } = open([{ ...CARLA, upcomingAppointments }], {
          path: VERIFIED,
        });
        const card = await cardOf(CARLA.name);

        await user.click(buttonIn(card, 'Tirar verificação'));

        expect(within(card).getByText(UNVERIFY_QUESTION)).toBeInTheDocument();
        expect(within(card).getByText(warning)).toBeInTheDocument();
        const no = buttonIn(card, 'Não, manter');
        expect(no).toHaveFocus();
        expect(no).toHaveAccessibleDescription(
          `${UNVERIFY_QUESTION} ${warning}`,
        );
        expect(buttonIn(card, 'Sim, tirar')).toBeEnabled();
        expect(unverify.requests).toHaveLength(0);
      },
    );

    it('ao desistir, devolve o foco ao "Tirar verificação"', async () => {
      const { user, unverify } = open([CARLA], { path: VERIFIED });
      const card = await cardOf(CARLA.name);
      await user.click(buttonIn(card, 'Tirar verificação'));

      await user.click(buttonIn(card, 'Não, manter'));

      expect(buttonIn(card, 'Tirar verificação')).toHaveFocus();
      expect(unverify.requests).toHaveLength(0);
    });

    it('envia um POST só, mostra "Tirando…" e, no sucesso, tira o cartão e avisa', async () => {
      const pending = deferred();
      const { user, unverify, verify } = open([CARLA], {
        path: VERIFIED,
        answer: () => pending.waiting,
      });
      const card = await cardOf(CARLA.name);
      await user.click(buttonIn(card, 'Tirar verificação'));

      await user.dblClick(buttonIn(card, 'Sim, tirar'));

      expect(buttonIn(card, 'Tirando…')).toBeDisabled();
      pending.release();
      await notice('Verificação tirada.');
      expect(gone(CARLA.name)).toBeNull();
      expect(unverify.requests).toEqual([CARLA.id]);
      expect(verify.requests).toHaveLength(0);
      expect(
        screen.getByText('Nenhum avaliador verificado.'),
      ).toBeInTheDocument();
    });
  });

  describe('uma confirmação por vez, e o que fecha os avisos', () => {
    it('abrir a confirmação de outro cartão fecha a primeira', async () => {
      const { user } = open([ANA, BRUNO]);
      await user.click(buttonIn(await cardOf(ANA.name), 'Verificar'));

      await user.click(buttonIn(await cardOf(BRUNO.name), 'Verificar'));

      expect(screen.getAllByText(VERIFY_QUESTION)).toHaveLength(1);
      expect(buttonIn(await cardOf(ANA.name), 'Verificar')).toBeEnabled();
    });

    it('trocar de aba fecha a confirmação, mesmo voltando', async () => {
      const { user } = open([ANA, CARLA]);
      await user.click(buttonIn(await cardOf(ANA.name), 'Verificar'));

      await user.click(screen.getByRole('link', { name: 'Verificados' }));
      await cardOf(CARLA.name);
      await user.click(screen.getByRole('link', { name: 'Aguardando' }));

      const card = await cardOf(ANA.name);
      expect(within(card).queryByText(VERIFY_QUESTION)).toBeNull();
    });

    it('trocar de página fecha a confirmação, mesmo voltando', async () => {
      const { user } = open(filler(25));
      await user.click(buttonIn(await cardOf('Perfil 1'), 'Verificar'));

      await user.click(screen.getByRole('link', { name: 'Próxima' }));
      await cardOf('Perfil 21');
      await user.click(screen.getByRole('link', { name: 'Anterior' }));

      const card = await cardOf('Perfil 1');
      expect(within(card).queryByText(VERIFY_QUESTION)).toBeNull();
    });

    it('trocar de página fecha o aviso', async () => {
      const { user } = open(filler(25));
      await confirmVerify(user, 'Perfil 1');
      await notice('Avaliador verificado.');

      await user.click(screen.getByRole('link', { name: 'Próxima' }));

      await waitFor(() =>
        expect(screen.queryByText('Avaliador verificado.')).toBeNull(),
      );
    });

    it('verificar o único item da página 2 volta à página 1 com o aviso e o foco, e trocar de aba o fecha', async () => {
      const { user, currentPath, router } = open(filler(21), {
        path: `${PATH}?pagina=2`,
      });

      await confirmVerify(user, 'Perfil 21');

      await cardOf('Perfil 1');
      expect(currentPath()).toBe(PATH);
      expect(router.state.historyAction).toBe('REPLACE');
      const message = await notice('Avaliador verificado.');
      expect(message).toBeInTheDocument();

      await user.click(screen.getByRole('link', { name: 'Verificados' }));
      await cardOf('Perfil 21');
      expect(screen.queryByText('Avaliador verificado.')).toBeNull();
      await user.click(screen.getByRole('link', { name: 'Aguardando' }));
      await cardOf('Perfil 1');
      expect(screen.queryByText('Avaliador verificado.')).toBeNull();
    });

    it('a resposta que chega depois de trocar de aba não mostra aviso', async () => {
      const pending = deferred();
      const { user, verify } = open([ANA, BRUNO, CARLA], {
        answer: () => pending.waiting,
      });
      await confirmVerify(user, ANA.name);
      await user.click(screen.getByRole('link', { name: 'Verificados' }));
      expect(
        buttonIn(await cardOf(CARLA.name), 'Tirar verificação'),
      ).toBeDisabled();

      pending.release();

      await waitFor(() =>
        expect(
          buttonIn(
            screen
              .getByRole('heading', { name: CARLA.name })
              .closest('article') as HTMLElement,
            'Tirar verificação',
          ),
        ).toBeEnabled(),
      );
      expect(screen.queryByText('Avaliador verificado.')).toBeNull();
      expect(verify.requests).toEqual([ANA.id]);
    });
  });

  describe('erros', () => {
    it.each([
      [409, 'INVALID_STATE'],
      [404, 'INSPECTOR_NOT_FOUND'],
    ] as const)(
      'com %s %s, busca a lista de novo e avisa no topo',
      async (status, code) => {
        const context = open([ANA, BRUNO], {
          answer: (id) => {
            context.remove(id);
            return fail(status, code);
          },
        });

        await confirmVerify(context.user, ANA.name);

        const message = await notice(CHANGED);
        expect(message).toHaveAttribute('role', 'alert');
        expect(gone(ANA.name)).toBeNull();
        expect(gone(BRUNO.name)).not.toBeNull();
        expect(screen.queryByText('texto do back')).toBeNull();
      },
    );

    it('com INVALID_STATE e a busca falhando, diz que não deu para atualizar', async () => {
      let broken = false;
      const { user } = open([ANA], {
        listFails: () => broken,
        answer: () => {
          broken = true;
          return fail(409, 'INVALID_STATE');
        },
      });

      await confirmVerify(user, ANA.name);

      await notice(CHANGED_NOT_REFRESHED);
      expect(screen.queryByText(CHANGED)).toBeNull();
      expect(
        screen.getByRole('button', { name: 'Tentar de novo' }),
      ).toBeInTheDocument();
    });

    it('com o perfil mudado no único item da página 2, volta à página 1 e mantém o aviso', async () => {
      const context = open(filler(21), {
        path: `${PATH}?pagina=2`,
        answer: (id) => {
          context.remove(id);
          return fail(409, 'INVALID_STATE');
        },
      });

      await confirmVerify(context.user, 'Perfil 21');

      await cardOf('Perfil 1');
      expect(context.currentPath()).toBe(PATH);
      await notice(CHANGED);
    });

    it.each([
      [
        'TRANSACTION_CONFLICT',
        () => fail(409, 'TRANSACTION_CONFLICT'),
        'Não foi possível concluir agora. Tente de novo em instantes.',
      ],
      ['sem rede', () => HttpResponse.error(), NETWORK],
      [
        '429',
        () => fail(429, 'TOO_MANY_REQUESTS'),
        'Muitas tentativas. Aguarde um minuto e tente de novo.',
      ],
      [
        '500',
        () => fail(500, 'INTERNAL_ERROR'),
        'O servidor está com problemas. Tente de novo em instantes.',
      ],
      [
        'um code desconhecido',
        () => fail(409, 'CODE_NOVO' as never),
        'Não foi possível verificar o avaliador. Tente de novo.',
      ],
    ])(
      'com %s, mostra a mensagem no cartão, com o foco, sem buscar a lista',
      async (_, answer, text) => {
        const { user, list } = open([ANA], { answer });
        const card = await cardOf(ANA.name);
        const before = list.requests.length;

        await confirmVerify(user, ANA.name);

        const alert = await within(card).findByRole('alert');
        expect(alert).toHaveTextContent(text);
        expect(alert).toHaveFocus();
        expect(buttonIn(card, 'Verificar')).toBeEnabled();
        expect(list.requests).toHaveLength(before);
        expect(screen.queryByText('texto do back')).toBeNull();
      },
    );

    it('com um code desconhecido ao tirar, usa a frase de tirar', async () => {
      const { user } = open([CARLA], {
        path: `${PATH}?status=verificados`,
        answer: () => fail(400, 'CODE_NOVO' as never),
      });

      await confirmUnverify(user, CARLA.name);

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Não foi possível tirar a verificação. Tente de novo.',
      );
    });

    it('abrir a confirmação de novo apaga a mensagem', async () => {
      const { user } = open([ANA], { answer: () => HttpResponse.error() });
      await confirmVerify(user, ANA.name);
      await screen.findByRole('alert');

      await user.click(buttonIn(await cardOf(ANA.name), 'Verificar'));

      expect(screen.queryByRole('alert')).toBeNull();
    });

    it('com 403 FORBIDDEN, mostra a frase no lugar da lista, sem "Tentar de novo"', async () => {
      const { user } = open([ANA], { answer: () => fail(403, 'FORBIDDEN') });

      await confirmVerify(user, ANA.name);

      expect(await screen.findByText(ADMIN_ONLY)).toBeInTheDocument();
      expect(gone(ANA.name)).toBeNull();
      expect(
        screen.queryByRole('button', { name: 'Tentar de novo' }),
      ).toBeNull();
    });

    it('com 403 FORBIDDEN numa ação, o foco vai para a frase, anunciada', async () => {
      const { user } = open([ANA], { answer: () => fail(403, 'FORBIDDEN') });

      await confirmVerify(user, ANA.name);

      const sentence = await notice(ADMIN_ONLY);
      expect(sentence).toHaveAttribute('role', 'alert');
    });

    it('com a sessão vencida (401), vai para o login com o from', async () => {
      const { user, currentPath } = open([ANA], {
        answer: () => {
          serverSession.end();
          return fail(401, 'UNAUTHENTICATED');
        },
      });

      await confirmVerify(user, ANA.name);

      await waitFor(() =>
        expect(currentPath()).toBe('/login?from=%2Fadmin%2Favaliadores'),
      );
    });

    it('offline, falha na hora e não envia sozinha depois', async () => {
      const { user, verify } = open([ANA], {
        answer: () => HttpResponse.error(),
      });
      await cardOf(ANA.name);
      onTestFinished(() => onlineManager.setOnline(true));
      act(() => onlineManager.setOnline(false));

      await confirmVerify(user, ANA.name);

      expect(await screen.findByRole('alert')).toHaveTextContent(NETWORK);
      await act(async () => {
        onlineManager.setOnline(true);
        await Promise.resolve();
      });
      expect(verify.requests).toHaveLength(1);
    });
  });
});
