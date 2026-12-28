import { act, screen, waitFor, within } from '@testing-library/react';
import { delay, HttpResponse } from 'msw';
import {
  adminInspector,
  adminInspectorsPage,
  ADMINA,
  errorBody,
  JOAO,
  MARIA,
  meBySession,
  respondAdminInspectors,
  type AdminInspector,
} from '../test/api';
import { renderApp } from '../test/renderApp';
import { server } from '../test/server';
import { serverSession } from '../test/serverSession';
import { clearSession, openSession } from '../test/session';

const PATH = '/admin/avaliadores';
const ADMIN_ONLY = 'Esta página é para administradores.';
const GENERIC = 'Não foi possível carregar os avaliadores. Tente de novo.';

const ANA = adminInspector();
const BRUNO = adminInspector({
  id: '00000000-0000-4000-8000-0000000000b1',
  name: 'Bruno Reis',
  email: 'bruno@example.com',
});

function open(
  respond: Parameters<typeof respondAdminInspectors>[0],
  path = PATH,
) {
  openSession(ADMINA);
  const list = respondAdminInspectors(respond);
  server.use(meBySession(), list.handler);
  return { ...renderApp(path), list };
}

async function cardOf(name: string): Promise<HTMLElement> {
  const heading = await screen.findByRole('heading', { level: 2, name });
  return heading.closest('article') as HTMLElement;
}

/** O cartão de um perfil só, com os campos do teste. */
async function cardWith(
  overrides: Partial<AdminInspector>,
): Promise<HTMLElement> {
  open(adminInspectorsPage([adminInspector(overrides)]));
  return cardOf(overrides.name ?? ANA.name);
}

function fail(status: number, code: Parameters<typeof errorBody>[1]) {
  return HttpResponse.json(errorBody(status, code, 'texto do back'), {
    status,
  });
}

describe('AdminInspectorsPage', () => {
  beforeEach(() => {
    clearSession();
  });

  describe('acesso', () => {
    it('sem sessão, vai para o login com o from', async () => {
      const { currentPath } = renderApp(PATH);

      await waitFor(() =>
        expect(currentPath()).toBe('/login?from=%2Fadmin%2Favaliadores'),
      );
    });

    it.each([
      ['um usuário comum', MARIA],
      ['um avaliador', JOAO],
    ])(
      'para %s, diz que a página é de administradores e não consulta nada',
      async (_, account) => {
        openSession(account);
        const list = respondAdminInspectors(adminInspectorsPage([ANA]));
        server.use(meBySession(), list.handler);

        renderApp(PATH);

        expect(await screen.findByText(ADMIN_ONLY)).toBeInTheDocument();
        expect(
          screen.getByRole('link', { name: 'Página inicial' }),
        ).toHaveAttribute('href', '/');
        expect(list.requests).toHaveLength(0);
      },
    );

    it('com a role ADMIN, mostra o título e a lista', async () => {
      open(adminInspectorsPage([ANA, BRUNO]));

      expect(
        await screen.findByRole('heading', {
          level: 1,
          name: 'Verificar avaliadores',
        }),
      ).toBeInTheDocument();
      await cardOf(ANA.name);
      expect(
        screen
          .getAllByRole('heading', { level: 2 })
          .map((heading) => heading.textContent),
      ).toEqual([ANA.name, BRUNO.name]);
    });

    it('com 403 FORBIDDEN na lista, mostra a frase no lugar dela, sem "Tentar de novo"', async () => {
      open(() => fail(403, 'FORBIDDEN'));

      expect(await screen.findByText(ADMIN_ONLY)).toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: 'Tentar de novo' }),
      ).toBeNull();
      expect(screen.queryByText(GENERIC)).toBeNull();
    });
  });

  describe('depois de um 403', () => {
    it('a lista em cache não volta quando a busca seguinte falha por rede', async () => {
      let next: () => Response | ReturnType<typeof adminInspectorsPage> = () =>
        adminInspectorsPage([ANA]);
      const { queryClient, list } = open(() => next());
      await cardOf(ANA.name);
      const refetch = () =>
        act(() => queryClient.refetchQueries({ queryKey: ['admin'] }));
      next = () => fail(403, 'FORBIDDEN');
      await refetch();
      await screen.findByText(ADMIN_ONLY);
      const before = list.requests.length;

      next = () => HttpResponse.error();
      await refetch();
      // O TanStack Query avisa a tela num timer: sem a espera, a asserção
      // olharia o render anterior.
      await act(() => new Promise((resolve) => setTimeout(resolve, 20)));

      expect(list.requests.length).toBeGreaterThan(before);
      expect(screen.getByText(ADMIN_ONLY)).toBeInTheDocument();
      expect(
        screen.queryByRole('heading', { level: 2, name: ANA.name }),
      ).toBeNull();
    });
  });

  describe('abas e páginas', () => {
    it.each([
      ['sem parâmetro', PATH, 'PENDING', '1'],
      ['status=verificados', `${PATH}?status=verificados`, 'VERIFIED', '1'],
      ['status desconhecido', `${PATH}?status=todos`, 'PENDING', '1'],
      ['pagina=2', `${PATH}?pagina=2`, 'PENDING', '2'],
      ['pagina=200', `${PATH}?pagina=200`, 'PENDING', '200'],
      [
        'verificados na pagina=3',
        `${PATH}?status=verificados&pagina=3`,
        'VERIFIED',
        '3',
      ],
      ['pagina=0', `${PATH}?pagina=0`, 'PENDING', '1'],
      ['pagina=01', `${PATH}?pagina=01`, 'PENDING', '1'],
      ['pagina=201', `${PATH}?pagina=201`, 'PENDING', '1'],
      ['pagina=1.5', `${PATH}?pagina=1.5`, 'PENDING', '1'],
      ['pagina=abc', `${PATH}?pagina=abc`, 'PENDING', '1'],
    ])('com %s, pede a página certa', async (_, path, status, page) => {
      const { list } = open(
        adminInspectorsPage([ANA], 4000, Number(page)),
        path,
      );

      await cardOf(ANA.name);

      expect(list.requests[0]).toEqual({ status, page, limit: '20' });
    });

    it('as abas são links, com a ativa marcada, e trocar volta à página 1 consultando só a outra', async () => {
      const { list, user, currentPath } = open(
        adminInspectorsPage([ANA], 45, 2),
        `${PATH}?pagina=2`,
      );
      await cardOf(ANA.name);
      const pending = screen.getByRole('link', { name: 'Aguardando' });
      const verified = screen.getByRole('link', { name: 'Verificados' });
      expect(pending).toHaveAttribute('aria-current', 'page');
      expect(verified).not.toHaveAttribute('aria-current');
      expect(list.requests.map((request) => request.status)).not.toContain(
        'VERIFIED',
      );
      list.requests.length = 0;

      await user.click(verified);

      await waitFor(() =>
        expect(currentPath()).toBe(`${PATH}?status=verificados`),
      );
      await waitFor(() => expect(list.requests.length).toBeGreaterThan(0));
      expect(list.requests).toEqual(
        list.requests.map(() => ({
          status: 'VERIFIED',
          page: '1',
          limit: '20',
        })),
      );
      expect(verified).toHaveAttribute('aria-current', 'page');
    });

    it('pagina pela Pagination, mantendo a aba', async () => {
      const { user, currentPath, list } = open(
        adminInspectorsPage([ANA], 45),
        `${PATH}?status=verificados`,
      );
      await cardOf(ANA.name);
      expect(screen.getByText('Página 1 de 3')).toBeInTheDocument();

      await user.click(screen.getByRole('link', { name: 'Próxima' }));

      await waitFor(() =>
        expect(currentPath()).toBe(`${PATH}?status=verificados&pagina=2`),
      );
      await waitFor(() =>
        expect(list.requests.at(-1)).toEqual({
          status: 'VERIFIED',
          page: '2',
          limit: '20',
        }),
      );
    });

    it('com uma página só, não mostra a paginação', async () => {
      open(adminInspectorsPage([ANA]));
      await cardOf(ANA.name);

      expect(screen.queryByRole('navigation', { name: 'Páginas' })).toBeNull();
    });

    it.each([
      ['', `${PATH}?pagina=3`, `${PATH}?pagina=2`],
      [
        ' dos verificados',
        `${PATH}?status=verificados&pagina=9`,
        `${PATH}?status=verificados&pagina=2`,
      ],
    ])(
      'numa página vazia%s com perfis em outras, vai para a última que existe, com replace',
      async (_, from, to) => {
        const { currentPath, router } = open(
          (request) =>
            request.page === '2'
              ? adminInspectorsPage([ANA], 21, 2)
              : adminInspectorsPage([], 21, Number(request.page)),
          from,
        );

        await cardOf(ANA.name);

        expect(currentPath()).toBe(to);
        expect(router.state.historyAction).toBe('REPLACE');
      },
    );

    it.each([
      ['Aguardando', PATH, 'Nenhum perfil aguardando verificação.'],
      [
        'Verificados',
        `${PATH}?status=verificados`,
        'Nenhum avaliador verificado.',
      ],
    ])('na aba %s vazia, diz que não há ninguém', async (_, path, message) => {
      open(adminInspectorsPage([]), path);

      expect(await screen.findByText(message)).toBeInTheDocument();
    });

    it('numa página além do fim de uma lista vazia, mostra o vazio sem redirecionar', async () => {
      const { currentPath } = open(
        adminInspectorsPage([], 0, 3),
        `${PATH}?pagina=3`,
      );

      await screen.findByText('Nenhum perfil aguardando verificação.');

      expect(currentPath()).toBe(`${PATH}?pagina=3`);
    });
  });

  describe('erros da consulta', () => {
    it.each([
      [
        'sem rede',
        () => HttpResponse.error(),
        'Sem conexão com o servidor. Verifique sua internet e tente de novo.',
      ],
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
      ['um code desconhecido', () => fail(400, 'CODE_NOVO' as never), GENERIC],
    ])('com %s, mostra a mensagem', async (_, respond, message) => {
      open(respond);

      expect(await screen.findByRole('alert')).toHaveTextContent(message);
      expect(screen.queryByText('texto do back')).toBeNull();
    });

    it('"Tentar de novo" busca outra vez e mostra a lista', async () => {
      let broken = true;
      const { user } = open(() =>
        broken ? HttpResponse.error() : adminInspectorsPage([ANA]),
      );
      const retry = await screen.findByRole('button', {
        name: 'Tentar de novo',
      });
      broken = false;

      await user.click(retry);

      await cardOf(ANA.name);
      expect(screen.queryByRole('alert')).toBeNull();
    });

    it('com a sessão vencida (401), vai para o login com o from', async () => {
      const { currentPath } = open(() => {
        serverSession.end();
        return fail(401, 'UNAUTHENTICATED');
      });

      await waitFor(() =>
        expect(currentPath()).toBe('/login?from=%2Fadmin%2Favaliadores'),
      );
    });

    it('enquanto carrega, mostra o carregando', async () => {
      const { queryClient } = open(async () => {
        await delay('infinite');
        return adminInspectorsPage([]);
      });

      expect(await screen.findByText('Carregando…')).toBeInTheDocument();
      await queryClient.cancelQueries();
    });
  });

  describe('cartão', () => {
    it('mostra o nome, o selo, o e-mail como mailto, a cidade, o endereço, o preço, as especialidades, a bio e a data do perfil', async () => {
      const card = await cardWith({
        specialties: ['ENGINE', 'BRAKES'],
        bio: 'Mecânica há 15 anos.',
        basePriceCents: 12000,
        // 01/12 em UTC, mas ainda 30/11 em Brasília.
        createdAt: '2026-12-01T02:00:00.000Z',
      });
      const inside = within(card);

      expect(inside.getByText('Aguardando verificação')).toBeInTheDocument();
      expect(
        inside.getByRole('link', { name: 'ana@example.com' }),
      ).toHaveAttribute('href', 'mailto:ana@example.com');
      expect(inside.getByText('Cidade: Boituva - SP')).toBeInTheDocument();
      expect(
        inside.getByText('Rua das Oficinas, 123, Centro, CEP 18550-000'),
      ).toBeInTheDocument();
      expect(inside.getByText('R$ 120')).toBeInTheDocument();
      expect(inside.getByText('Motor, Freios')).toBeInTheDocument();
      expect(inside.getByText('Mecânica há 15 anos.')).toBeInTheDocument();
      expect(
        inside.getByText('Perfil criado em 30/11/2026'),
      ).toBeInTheDocument();
      expect(inside.queryByText('E-mail não confirmado')).toBeNull();
    });

    it('mostra o complemento quando há', async () => {
      const card = await cardWith({
        address: {
          street: 'Rua A',
          number: 'S/N',
          complement: 'Galpão 2',
          neighborhood: 'Vila Nova',
          zipCode: '18270000',
        },
      });

      expect(
        within(card).getByText(
          'Rua A, S/N, Galpão 2, Vila Nova, CEP 18270-000',
        ),
      ).toBeInTheDocument();
    });

    it('sem endereço, avisa que não aparece na busca e mostra a cidade do perfil', async () => {
      const card = await cardWith({
        address: null,
        neighborhood: null,
        city: 'Tatuí',
        state: 'SP',
      });

      expect(
        within(card).getByText(
          'Sem endereço cadastrado: não aparece na busca.',
        ),
      ).toBeInTheDocument();
      expect(within(card).getByText('Cidade: Tatuí - SP')).toBeInTheDocument();
    });

    it('diz quando o e-mail não foi confirmado', async () => {
      const card = await cardWith({ emailVerified: false });

      expect(
        within(card).getByText('E-mail não confirmado'),
      ).toBeInTheDocument();
    });

    it('ignora uma especialidade desconhecida', async () => {
      const card = await cardWith({
        specialties: ['ENGINE', 'FUNILARIA' as never],
      });

      expect(within(card).getByText('Motor')).toBeInTheDocument();
      expect(card).not.toHaveTextContent('FUNILARIA');
    });

    it.each([
      [true, 'Verificado por Alice Admin em 05/12/2026'],
      [false, 'Verificação tirada por Alice Admin em 05/12/2026'],
    ])(
      'com lastChange verified %s, diz quem mudou e quando',
      async (verified, line) => {
        const card = await cardWith({
          verified,
          lastChange: {
            verified,
            at: '2026-12-05T15:00:00.000Z',
            adminName: 'Alice Admin',
          },
        });

        expect(within(card).getByText(line)).toBeInTheDocument();
      },
    );

    it('verificado sem lastChange, mostra o selo e diz que não há registro', async () => {
      const card = await cardWith({ verified: true, lastChange: null });

      expect(
        within(card).getByText('Avaliador verificado'),
      ).toBeInTheDocument();
      expect(
        within(card).getByText('Verificado sem registro de quem fez.'),
      ).toBeInTheDocument();
    });

    it('sem verificação e sem lastChange, não fala de quem verificou', async () => {
      const card = await cardWith({});

      expect(card).not.toHaveTextContent('Verificado');
      expect(card).not.toHaveTextContent('Verificação tirada');
    });

    it.each([
      [1, '1 avaliação confirmada'],
      [2, '2 avaliações confirmadas'],
    ])('com %s avaliações por acontecer, diz quantas', async (count, line) => {
      const card = await cardWith({ upcomingAppointments: count });

      expect(within(card).getByText(line)).toBeInTheDocument();
    });

    it('sem avaliação por acontecer, não fala delas', async () => {
      const card = await cardWith({ upcomingAppointments: 0 });

      expect(card).not.toHaveTextContent('confirmada');
    });

    it('quebra textos longos sem espaço', async () => {
      const long = 'x'.repeat(300);
      const card = await cardWith({ name: long, bio: `${long}y` });

      expect(within(card).getByRole('heading', { name: long })).toHaveClass(
        '[overflow-wrap:anywhere]',
      );
      expect(within(card).getByText(`${long}y`).closest('div')).toHaveClass(
        '[overflow-wrap:anywhere]',
      );
    });
  });
});
