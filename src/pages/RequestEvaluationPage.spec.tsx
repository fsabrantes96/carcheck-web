import { screen, waitFor, within } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
import { HttpResponse } from 'msw';
import { NETWORK_MESSAGE, SERVER_MESSAGE } from '../api/commonMessages';
import { clearSession, openSession } from '../test/session';
import { formatPrice } from '../features/listings/format';
import {
  buyerAppointment,
  errorBody,
  inspector,
  inspectorsPage,
  listing,
  loginByEmail,
  MARIA,
  meBySession,
  respondCreateAppointment,
  respondInspectors,
  respondListing,
  respondMe,
  respondRequestVerification,
  respondSlots,
  slotsResponse,
  type SlotsResponse,
} from '../test/api';
import { renderApp } from '../test/renderApp';
import { server } from '../test/server';

const CIVIC = listing();
const PATH = `/anuncios/${CIVIC.id}/pedir-avaliacao`;
const ANA = inspector();
const BRUNO = inspector({
  id: '9c0a6f3e-5d2b-4e8a-8f7c-2b1d4e6a8c10',
  name: 'Bruno Alves',
  neighborhood: null,
  basePriceCents: 15000,
});
const CAIO = inspector({
  id: '1e7b9d24-3a5c-4b6f-9d8e-7c6b5a4f3e21',
  name: 'Caio Mota',
  city: 'Tatuí',
});

const TUE_14 = '2030-01-15T17:00:00.000Z';
const TUE_15 = '2030-01-15T18:00:00.000Z';
const WED_09 = '2030-01-16T12:00:00.000Z';
const SLOTS = slotsResponse([TUE_14, TUE_15, WED_09]);
const SLOTS_WITHOUT_TUE_14 = slotsResponse([TUE_15, WED_09]);

const NOTICE =
  'Nesta versão de teste, você paga direto ao avaliador, no dia da avaliação. O CarCheck não cobra nada.';
const PASSWORD = 'senha-secreta-123';

/** Registra os quatro endpoints da tela; o que não vier usa o padrão. */
function serve(
  overrides: {
    listing?: Parameters<typeof respondListing>[0];
    inspectors?: Parameters<typeof respondInspectors>[0];
    slots?: Parameters<typeof respondSlots>[0];
    create?: Parameters<typeof respondCreateAppointment>[0];
  } = {},
) {
  const detail = respondListing(overrides.listing ?? CIVIC);
  const inspectors = respondInspectors(
    overrides.inspectors ?? inspectorsPage([ANA, BRUNO]),
  );
  const slots = respondSlots(overrides.slots ?? SLOTS);
  const create = respondCreateAppointment(
    overrides.create ?? buyerAppointment(),
  );
  server.use(detail.handler, inspectors.handler, slots.handler, create.handler);
  return { detail, inspectors, slots, create };
}

/** Devolve cada resposta na ordem das chamadas; a última se repete. */
function inOrder(...responses: SlotsResponse[]) {
  let calls = 0;
  return () => responses[Math.min(calls++, responses.length - 1)]!;
}

/**
 * Troca os espaços sem quebra (como os do formatPrice) por espaço comum: o
 * toHaveTextContent normaliza o texto da tela, mas não o esperado.
 */
function plain(text: string) {
  return text.replace(/\s/g, ' ');
}

function failure(status: number, code: Parameters<typeof errorBody>[1]) {
  return HttpResponse.json(errorBody(status, code, 'Texto do back'), {
    status,
  });
}

async function openPage() {
  const app = renderApp(PATH);
  await screen.findByRole('heading', { level: 1, name: 'Pedir avaliação' });
  return app;
}

async function pickInspector(user: UserEvent, name: RegExp) {
  await user.click(await screen.findByRole('button', { name }));
}

/** Escolhe a Ana, o dia Ter 15 e o horário 14:00. */
async function fillOrder(user: UserEvent) {
  await pickInspector(user, /Ana Lima/);
  await user.click(await screen.findByRole('button', { name: 'Ter 15' }));
  await user.click(screen.getByRole('button', { name: '14:00' }));
}

function sendButton() {
  return screen.getByRole('button', { name: 'Enviar pedido' });
}

function summary() {
  return screen.getByRole('region', { name: 'Resumo do pedido' });
}

function buttonNames(group: string) {
  return within(screen.getByRole('group', { name: group }))
    .getAllByRole('button')
    .map((button) => button.textContent);
}

describe('tela Pedir avaliação', () => {
  beforeEach(() => {
    clearSession();
  });

  describe('acesso', () => {
    it('sem login, vai para o login levando o caminho da tela no from', async () => {
      serve();

      const { currentPath } = renderApp(PATH);

      await waitFor(() =>
        expect(currentPath()).toBe(`/login?from=${encodeURIComponent(PATH)}`),
      );
    });

    it('depois de entrar, volta para a tela do pedido', async () => {
      serve();
      server.use(loginByEmail(MARIA), meBySession());

      const { user, currentPath } = renderApp(PATH);
      await user.click(await screen.findByLabelText('E-mail'));
      await user.paste(MARIA.user.email);
      await user.click(screen.getByLabelText('Senha'));
      await user.paste(PASSWORD);
      await user.click(screen.getByRole('button', { name: 'Entrar' }));

      expect(
        await screen.findByRole('heading', {
          level: 1,
          name: 'Pedir avaliação',
        }),
      ).toBeInTheDocument();
      expect(currentPath()).toBe(PATH);
    });
  });

  describe('logado', () => {
    beforeEach(() => {
      openSession(MARIA);
      server.use(respondMe(MARIA.user).handler);
    });

    describe('topo', () => {
      it('mostra a trilha com o link do anúncio e a página atual', async () => {
        serve();

        await openPage();

        const trail = screen.getByRole('navigation', { name: 'Trilha' });
        expect(
          within(trail).getByRole('link', { name: CIVIC.title }),
        ).toHaveAttribute('href', `/anuncios/${CIVIC.id}`);
        expect(within(trail).getByText('Pedir avaliação')).toHaveAttribute(
          'aria-current',
          'page',
        );
      });

      it('tem a seta de voltar para o anúncio', async () => {
        serve();

        await openPage();

        expect(
          screen.getByRole('link', { name: 'Voltar para o anúncio' }),
        ).toHaveAttribute('href', `/anuncios/${CIVIC.id}`);
      });

      it('mostra o resumo do carro com título, preço e cidade', async () => {
        serve();

        await openPage();

        const car = screen.getByRole('region', { name: 'Carro' });
        expect(car).toHaveTextContent(CIVIC.title);
        expect(car).toHaveTextContent(
          plain(`${formatPrice(CIVIC.priceCents)} · Boituva`),
        );
      });

      it('mostra o aviso de que o pagamento é direto ao avaliador', async () => {
        serve();

        await openPage();

        expect(screen.getAllByText(NOTICE).length).toBeGreaterThan(0);
      });

      it('mostra o erro do anúncio com "Tentar de novo" e busca de novo ao clicar', async () => {
        let calls = 0;
        const { detail } = serve({
          listing: () =>
            calls++ === 0 ? failure(500, 'INTERNAL_ERROR') : CIVIC,
        });

        const { user } = renderApp(PATH);

        expect(await screen.findByRole('alert')).toHaveTextContent(
          SERVER_MESSAGE,
        );
        await user.click(
          screen.getByRole('button', { name: 'Tentar de novo' }),
        );

        expect(
          await screen.findByRole('heading', {
            level: 1,
            name: 'Pedir avaliação',
          }),
        ).toBeInTheDocument();
        expect(detail.requests.length).toBe(2);
      });

      it('mostra "Anúncio não encontrado" quando o anúncio saiu do ar', async () => {
        serve({ listing: () => failure(404, 'LISTING_NOT_FOUND') });

        renderApp(PATH);

        expect(
          await screen.findByRole('heading', {
            name: 'Anúncio não encontrado',
          }),
        ).toBeInTheDocument();
        expect(
          screen.getByRole('link', { name: 'Ver anúncios' }),
        ).toBeInTheDocument();
      });
    });

    describe('avaliadores', () => {
      it('pede os avaliadores da cidade do carro, do menor preço, até 50', async () => {
        const { inspectors } = serve();

        await openPage();

        await waitFor(() => expect(inspectors.requests.length).toBe(1));
        expect(inspectors.requests[0]).toEqual({
          city: 'Boituva',
          state: 'SP',
          sort: 'PRICE_ASC',
          limit: '50',
          authorization: null,
        });
      });

      it('mostra a ordem e a frase com o total de avaliadores', async () => {
        serve();

        await openPage();

        expect(
          await screen.findByText('Do menor para o maior preço'),
        ).toBeInTheDocument();
        expect(
          screen.getByText('2 avaliadores verificados atendem em Boituva'),
        ).toBeInTheDocument();
      });

      it('mostra os chips de cidade com a do carro primeiro e marcada', async () => {
        serve();

        await openPage();

        await screen.findByRole('button', { name: /Ana Lima/ });
        expect(buttonNames('Cidade')).toEqual([
          'Boituva',
          'Tatuí',
          'Cerquilho',
          'Iperó',
        ]);
        expect(
          within(screen.getByRole('group', { name: 'Cidade' })).getByRole(
            'button',
            { name: 'Boituva' },
          ),
        ).toHaveAttribute('aria-pressed', 'true');
      });

      it('põe como primeiro chip a cidade do carro que não está na lista', async () => {
        const { inspectors } = serve({
          listing: listing({ city: 'Sorocaba' }),
        });

        await openPage();

        await waitFor(() => expect(inspectors.requests.length).toBe(1));
        expect(buttonNames('Cidade')).toEqual([
          'Sorocaba',
          'Boituva',
          'Tatuí',
          'Cerquilho',
          'Iperó',
        ]);
        expect(inspectors.requests[0]).toMatchObject({
          city: 'Sorocaba',
          state: 'SP',
        });
      });

      it('mostra no cartão o nome, o bairro, o selo e o preço', async () => {
        serve();

        await openPage();

        const card = await screen.findByRole('button', { name: /Ana Lima/ });
        expect(card).toHaveTextContent('AL');
        expect(card).toHaveTextContent('Ana Lima');
        expect(card).toHaveTextContent('Centro');
        expect(card).toHaveTextContent('Avaliador verificado');
        expect(card).toHaveTextContent(plain(formatPrice(ANA.basePriceCents)));
      });

      it('não mostra bairro no cartão do avaliador que não tem', async () => {
        serve();

        await openPage();

        const card = await screen.findByRole('button', { name: /Bruno Alves/ });
        expect(card).toHaveTextContent('BA');
        expect(card).toHaveTextContent(
          plain(formatPrice(BRUNO.basePriceCents)),
        );
        expect(card).not.toHaveTextContent('Centro');
      });

      it('marca o cartão escolhido com aria-pressed', async () => {
        serve();

        const { user } = await openPage();
        const ana = await screen.findByRole('button', { name: /Ana Lima/ });
        expect(ana).toHaveAttribute('aria-pressed', 'false');

        await user.click(ana);

        expect(ana).toHaveAttribute('aria-pressed', 'true');
        expect(
          screen.getByRole('button', { name: /Bruno Alves/ }),
        ).toHaveAttribute('aria-pressed', 'false');
      });

      it('troca de cidade: pede os avaliadores da nova e limpa avaliador, dia e horário', async () => {
        const { inspectors } = serve({
          inspectors: ({ city }) =>
            city === 'Tatuí'
              ? inspectorsPage([CAIO])
              : inspectorsPage([ANA, BRUNO]),
        });

        const { user } = await openPage();
        await fillOrder(user);
        await user.click(screen.getByRole('button', { name: 'Tatuí' }));

        expect(
          await screen.findByRole('button', { name: /Caio Mota/ }),
        ).toHaveAttribute('aria-pressed', 'false');
        expect(inspectors.requests.at(-1)).toMatchObject({
          city: 'Tatuí',
          state: 'SP',
        });
        expect(screen.getByRole('button', { name: 'Tatuí' })).toHaveAttribute(
          'aria-pressed',
          'true',
        );
        expect(
          screen.queryByRole('heading', { name: /Horários livres/ }),
        ).not.toBeInTheDocument();
        expect(sendButton()).toBeDisabled();
        expect(summary()).not.toHaveTextContent('Ter 15');
      });

      it('trocar de cidade e voltar não deixa avaliador, dia nem horário marcados', async () => {
        serve({
          inspectors: ({ city }) =>
            city === 'Tatuí'
              ? inspectorsPage([CAIO])
              : inspectorsPage([ANA, BRUNO]),
        });

        const { user } = await openPage();
        await fillOrder(user);
        await user.click(screen.getByRole('button', { name: 'Tatuí' }));
        await screen.findByRole('button', { name: /Caio Mota/ });
        await user.click(screen.getByRole('button', { name: 'Boituva' }));

        expect(
          await screen.findByRole('button', { name: /Ana Lima/ }),
        ).toHaveAttribute('aria-pressed', 'false');
        expect(
          screen.getByRole('button', { name: /Bruno Alves/ }),
        ).toHaveAttribute('aria-pressed', 'false');
        expect(
          screen.queryByRole('heading', { name: /Horários livres/ }),
        ).not.toBeInTheDocument();
        expect(summary()).not.toHaveTextContent('Ana Lima');
        expect(summary()).not.toHaveTextContent('14:00');
        expect(sendButton()).toBeDisabled();
      });

      it('pede a cidade do anúncio com a UF do anúncio, e as cidades fixas com SP', async () => {
        const { inspectors } = serve({
          listing: listing({ city: 'Curitiba', state: 'PR' }),
        });

        const { user } = await openPage();

        await waitFor(() =>
          expect(inspectors.requests[0]).toMatchObject({
            city: 'Curitiba',
            state: 'PR',
          }),
        );
        await user.click(screen.getByRole('button', { name: 'Tatuí' }));
        await waitFor(() =>
          expect(inspectors.requests.at(-1)).toMatchObject({
            city: 'Tatuí',
            state: 'SP',
          }),
        );
      });

      it('mostra a mensagem da lista vazia', async () => {
        serve({ inspectors: inspectorsPage([]) });

        await openPage();

        expect(
          await screen.findByText(
            'Ainda não há avaliadores verificados em Boituva. Tente outra cidade.',
          ),
        ).toBeInTheDocument();
      });

      it('mostra o erro na seção e busca de novo ao tentar de novo', async () => {
        let calls = 0;
        const { inspectors } = serve({
          inspectors: () =>
            calls++ === 0
              ? failure(500, 'INTERNAL_ERROR')
              : inspectorsPage([ANA, BRUNO]),
        });

        const { user } = await openPage();

        expect(await screen.findByRole('alert')).toHaveTextContent(
          SERVER_MESSAGE,
        );
        await user.click(
          screen.getByRole('button', { name: 'Tentar de novo' }),
        );

        expect(
          await screen.findByRole('button', { name: /Ana Lima/ }),
        ).toBeInTheDocument();
        expect(inspectors.requests.length).toBe(2);
      });
    });

    describe('horários', () => {
      it('só mostra a seção de horários depois de escolher o avaliador', async () => {
        serve();

        const { user } = await openPage();
        await screen.findByRole('button', { name: /Ana Lima/ });
        expect(
          screen.queryByRole('heading', { name: /Horários livres/ }),
        ).not.toBeInTheDocument();

        await pickInspector(user, /Ana Lima/);

        expect(
          await screen.findByRole('heading', {
            name: 'Horários livres de Ana',
          }),
        ).toBeInTheDocument();
        expect(
          screen.getByText(
            'Os dias e horários mudam conforme o avaliador escolhido.',
          ),
        ).toBeInTheDocument();
      });

      it('pede 14 dias de horários do avaliador escolhido, sem Authorization', async () => {
        const { slots } = serve();

        const { user } = await openPage();
        await pickInspector(user, /Ana Lima/);

        await waitFor(() => expect(slots.requests.length).toBe(1));
        expect(slots.requests[0]).toEqual({
          id: ANA.id,
          days: '14',
          authorization: null,
        });
      });

      it('mostra só os dias com horário, em ordem, nenhum marcado', async () => {
        serve();

        const { user } = await openPage();
        await pickInspector(user, /Ana Lima/);

        await screen.findByRole('button', { name: 'Ter 15' });
        expect(buttonNames('Dia')).toEqual(['Ter 15', 'Qua 16']);
        for (const button of within(
          screen.getByRole('group', { name: 'Dia' }),
        ).getAllByRole('button')) {
          expect(button).toHaveAttribute('aria-pressed', 'false');
        }
      });

      it('mostra os horários do dia escolhido, e troca ao escolher outro dia', async () => {
        serve();

        const { user } = await openPage();
        await pickInspector(user, /Ana Lima/);
        await user.click(await screen.findByRole('button', { name: 'Ter 15' }));

        expect(buttonNames('Horário')).toEqual(['14:00', '15:00']);
        expect(screen.getByRole('button', { name: 'Ter 15' })).toHaveAttribute(
          'aria-pressed',
          'true',
        );

        await user.click(screen.getByRole('button', { name: 'Qua 16' }));

        expect(buttonNames('Horário')).toEqual(['09:00']);
      });

      it('formata o dia e a hora pelo fuso da resposta', async () => {
        serve({
          slots: slotsResponse(['2030-01-11T01:00:00.000Z'], 'Asia/Tokyo'),
        });

        const { user } = await openPage();
        await pickInspector(user, /Ana Lima/);
        await user.click(await screen.findByRole('button', { name: 'Sex 11' }));

        expect(buttonNames('Horário')).toEqual(['10:00']);
      });

      it('troca de avaliador: limpa o dia e o horário escolhidos', async () => {
        serve();

        const { user } = await openPage();
        await fillOrder(user);
        await pickInspector(user, /Bruno Alves/);

        expect(
          await screen.findByRole('heading', {
            name: 'Horários livres de Bruno',
          }),
        ).toBeInTheDocument();
        await screen.findByRole('button', { name: 'Ter 15' });
        expect(screen.getByRole('button', { name: 'Ter 15' })).toHaveAttribute(
          'aria-pressed',
          'false',
        );
        expect(
          screen.queryByRole('button', { name: '14:00' }),
        ).not.toBeInTheDocument();
        expect(sendButton()).toBeDisabled();
        expect(summary()).not.toHaveTextContent('Ter 15');
      });

      it('busca de novo os horários ao voltar a um avaliador já visto', async () => {
        const { slots } = serve();

        const { user } = await openPage();
        await pickInspector(user, /Ana Lima/);
        await screen.findByRole('button', { name: 'Ter 15' });
        await pickInspector(user, /Bruno Alves/);
        await screen.findByRole('heading', {
          name: 'Horários livres de Bruno',
        });
        await pickInspector(user, /Ana Lima/);

        await waitFor(() =>
          expect(slots.requests.filter(({ id }) => id === ANA.id).length).toBe(
            2,
          ),
        );
      });

      it('clicar no dia que já está escolhido mantém o horário e o resumo', async () => {
        serve();

        const { user } = await openPage();
        await fillOrder(user);
        await user.click(screen.getByRole('button', { name: 'Ter 15' }));

        expect(screen.getByRole('button', { name: '14:00' })).toHaveAttribute(
          'aria-pressed',
          'true',
        );
        expect(summary()).toHaveTextContent('Ter 15 · 14:00');
        expect(sendButton()).toBeEnabled();
      });

      it('ao voltar a um avaliador já visto, não mostra a grade antiga enquanto a nova busca não chega', async () => {
        let release: () => void = () => {};
        const gate = new Promise<void>((resolve) => {
          release = resolve;
        });
        let anaCalls = 0;
        serve({
          slots: async ({ id }) => {
            if (id === ANA.id && ++anaCalls === 2) await gate;
            return SLOTS;
          },
        });

        const { user } = await openPage();
        await pickInspector(user, /Ana Lima/);
        await screen.findByRole('button', { name: 'Ter 15' });
        await pickInspector(user, /Bruno Alves/);
        await screen.findByRole('heading', {
          name: 'Horários livres de Bruno',
        });
        await pickInspector(user, /Ana Lima/);

        expect(
          await screen.findByRole('heading', {
            name: 'Horários livres de Ana',
          }),
        ).toBeInTheDocument();
        expect(screen.getByRole('status')).toHaveTextContent('Carregando…');
        expect(
          screen.queryByRole('button', { name: 'Ter 15' }),
        ).not.toBeInTheDocument();
        release();
        expect(
          await screen.findByRole('button', { name: 'Ter 15' }),
        ).toBeInTheDocument();
      });

      it('mostra a mensagem quando o avaliador não tem horários', async () => {
        serve({ slots: slotsResponse([]) });

        const { user } = await openPage();
        await pickInspector(user, /Ana Lima/);

        expect(
          await screen.findByText(
            'Este avaliador não tem horários livres nos próximos 14 dias.',
          ),
        ).toBeInTheDocument();
      });

      it('mostra "avaliador não disponível", sem tentar de novo, num 404 dos horários', async () => {
        serve({ slots: () => failure(404, 'INSPECTOR_NOT_FOUND') });

        const { user } = await openPage();
        await pickInspector(user, /Ana Lima/);

        expect(
          await screen.findByText(
            'Este avaliador não está disponível. Escolha outro.',
          ),
        ).toBeInTheDocument();
        expect(
          screen.queryByRole('button', { name: 'Tentar de novo' }),
        ).not.toBeInTheDocument();
      });

      it('mostra "avaliador não disponível", sem tentar de novo, num 409 dos horários', async () => {
        serve({ slots: () => failure(409, 'INSPECTOR_ADDRESS_MISSING') });

        const { user } = await openPage();
        await pickInspector(user, /Ana Lima/);

        expect(
          await screen.findByText(
            'Este avaliador não está disponível. Escolha outro.',
          ),
        ).toBeInTheDocument();
        expect(
          screen.queryByRole('button', { name: 'Tentar de novo' }),
        ).not.toBeInTheDocument();
      });

      it('mostra o erro dos horários na seção e busca de novo ao tentar de novo', async () => {
        let calls = 0;
        const { slots } = serve({
          slots: () => (calls++ === 0 ? failure(500, 'INTERNAL_ERROR') : SLOTS),
        });

        const { user } = await openPage();
        await pickInspector(user, /Ana Lima/);

        expect(await screen.findByRole('alert')).toHaveTextContent(
          SERVER_MESSAGE,
        );
        await user.click(
          screen.getByRole('button', { name: 'Tentar de novo' }),
        );

        expect(
          await screen.findByRole('button', { name: 'Ter 15' }),
        ).toBeInTheDocument();
        expect(slots.requests.length).toBe(2);
      });

      it('mostra erro, sem horários, quando o fuso da resposta não é válido', async () => {
        serve({ slots: slotsResponse([TUE_14], 'Marte/Olimpo') });

        const { user } = await openPage();
        await pickInspector(user, /Ana Lima/);

        expect(await screen.findByRole('alert')).toHaveTextContent(
          'Não foi possível mostrar os horários deste avaliador.',
        );
        expect(
          screen.queryByRole('button', { name: '14:00' }),
        ).not.toBeInTheDocument();
      });

      it('limpa o horário e avisa quando uma nova busca não traz mais o horário escolhido', async () => {
        serve({ slots: inOrder(SLOTS, SLOTS_WITHOUT_TUE_14) });

        const { user, queryClient } = await openPage();
        await fillOrder(user);
        expect(sendButton()).toBeEnabled();

        await queryClient.invalidateQueries();

        expect(
          await screen.findByText(
            'O horário escolhido não está mais livre. Escolha outro.',
          ),
        ).toBeInTheDocument();
        expect(
          screen.queryByRole('button', { name: '14:00' }),
        ).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: '15:00' })).toHaveAttribute(
          'aria-pressed',
          'false',
        );
        expect(sendButton()).toBeDisabled();
      });
    });

    describe('resumo e envio', () => {
      it('deixa o botão desabilitado até haver avaliador e horário', async () => {
        serve();

        const { user } = await openPage();
        await screen.findByRole('button', { name: /Ana Lima/ });
        expect(sendButton()).toBeDisabled();

        await pickInspector(user, /Ana Lima/);
        expect(sendButton()).toBeDisabled();

        await user.click(await screen.findByRole('button', { name: 'Ter 15' }));
        expect(sendButton()).toBeDisabled();

        await user.click(screen.getByRole('button', { name: '14:00' }));
        expect(sendButton()).toBeEnabled();
      });

      it('mostra no resumo o carro, o avaliador, quando e o valor', async () => {
        serve();

        const { user } = await openPage();
        await fillOrder(user);

        expect(summary()).toHaveTextContent(CIVIC.title);
        expect(summary()).toHaveTextContent('Avaliador');
        expect(summary()).toHaveTextContent('Ana Lima');
        expect(summary()).toHaveTextContent('Ter 15 · 14:00');
        expect(summary()).toHaveTextContent('R$ 120, pago ao avaliador');
        expect(summary()).toHaveTextContent('R$ 120 ao avaliador');
      });

      it('envia o anúncio, o perfil do avaliador e o startsAt como veio do horário', async () => {
        const { create } = serve();

        const { user } = await openPage();
        await fillOrder(user);
        await user.click(sendButton());

        await waitFor(() => expect(create.requests.length).toBe(1));
        expect(create.requests[0]).toEqual({
          body: {
            listingId: CIVIC.id,
            inspectorProfileId: ANA.id,
            startsAt: TUE_14,
          },
          authorization: null,
        });
      });

      it('mostra que está enviando e não aceita outro clique', async () => {
        let release: () => void = () => {};
        const gate = new Promise<void>((resolve) => {
          release = resolve;
        });
        const { create } = serve({
          create: async () => {
            await gate;
            return buyerAppointment();
          },
        });

        const { user } = await openPage();
        await fillOrder(user);
        await user.click(sendButton());
        const sending = await screen.findByRole('button', {
          name: 'Enviando…',
        });
        await user.click(sending);

        expect(sending).toBeDisabled();
        expect(create.requests.length).toBe(1);
        release();
        expect(
          await screen.findByRole('heading', { name: 'Pedido enviado' }),
        ).toBeInTheDocument();
      });
      it('com o envio em andamento, ignora as escolhas e não reabilita o envio', async () => {
        let release: () => void = () => {};
        const gate = new Promise<void>((resolve) => {
          release = resolve;
        });
        const { create } = serve({
          create: async () => {
            await gate;
            return buyerAppointment();
          },
        });

        const { user } = await openPage();
        await fillOrder(user);
        await user.click(sendButton());
        await screen.findByRole('button', { name: 'Enviando…' });

        await user.click(screen.getByRole('button', { name: '15:00' }));
        expect(screen.getByRole('button', { name: '14:00' })).toHaveAttribute(
          'aria-pressed',
          'true',
        );
        await user.click(screen.getByRole('button', { name: 'Qua 16' }));
        expect(screen.getByRole('button', { name: 'Ter 15' })).toHaveAttribute(
          'aria-pressed',
          'true',
        );
        await user.click(screen.getByRole('button', { name: /Bruno Alves/ }));
        expect(
          screen.getByRole('button', { name: /Ana Lima/ }),
        ).toHaveAttribute('aria-pressed', 'true');
        await user.click(screen.getByRole('button', { name: 'Tatuí' }));
        expect(screen.getByRole('button', { name: 'Boituva' })).toHaveAttribute(
          'aria-pressed',
          'true',
        );
        expect(
          screen.getByRole('button', { name: 'Enviando…' }),
        ).toBeDisabled();

        release();
        expect(
          await screen.findByRole('heading', { name: 'Pedido enviado' }),
        ).toBeInTheDocument();
        expect(create.requests).toEqual([
          {
            body: {
              listingId: CIVIC.id,
              inspectorProfileId: ANA.id,
              startsAt: TUE_14,
            },
            authorization: null,
          },
        ]);
      });
    });

    describe('erros do envio', () => {
      it('SLOT_UNAVAILABLE: avisa perto do botão, busca os horários de novo e limpa o horário', async () => {
        const { slots } = serve({
          slots: inOrder(SLOTS, SLOTS_WITHOUT_TUE_14),
          create: () => failure(409, 'SLOT_UNAVAILABLE'),
        });

        const { user } = await openPage();
        await fillOrder(user);
        await user.click(sendButton());

        expect(await within(summary()).findByRole('alert')).toHaveTextContent(
          'Esse horário acabou de ser ocupado. Escolha outro.',
        );
        await waitFor(() => expect(slots.requests.length).toBe(2));
        await waitFor(() => expect(sendButton()).toBeDisabled());
        expect(summary()).not.toHaveTextContent('Ter 15 · 14:00');
      });

      it('INVALID_SCHEDULE: avisa e busca os horários de novo', async () => {
        const { slots } = serve({
          slots: inOrder(SLOTS, SLOTS_WITHOUT_TUE_14),
          create: () => failure(400, 'INVALID_SCHEDULE'),
        });

        const { user } = await openPage();
        await fillOrder(user);
        await user.click(sendButton());

        expect(await screen.findByRole('alert')).toHaveTextContent(
          'Esse horário não está mais disponível para pedido. Escolha outro.',
        );
        await waitFor(() => expect(slots.requests.length).toBe(2));
      });

      it('APPOINTMENT_DUPLICATE: avisa, não busca os horários de novo e deixa enviar outra vez', async () => {
        const { slots } = serve({
          create: () => failure(409, 'APPOINTMENT_DUPLICATE'),
        });

        const { user } = await openPage();
        await fillOrder(user);
        await user.click(sendButton());

        expect(await screen.findByRole('alert')).toHaveTextContent(
          'Você já tem um pedido em andamento com este avaliador para este carro.',
        );
        expect(sendButton()).toBeEnabled();
        expect(slots.requests.length).toBe(1);
      });

      it('FORBIDDEN: avisa que não pode pedir avaliação deste anúncio', async () => {
        serve({ create: () => failure(403, 'FORBIDDEN') });

        const { user } = await openPage();
        await fillOrder(user);
        await user.click(sendButton());

        expect(await screen.findByRole('alert')).toHaveTextContent(
          'Você não pode pedir avaliação deste anúncio.',
        );
      });

      it('code desconhecido: mostra a mensagem genérica do envio, sem o texto do back', async () => {
        serve({
          create: () =>
            HttpResponse.json(
              {
                ...errorBody(409, 'INTERNAL_ERROR', 'Texto do back'),
                code: 'CODE_NOVO',
              },
              { status: 409 },
            ),
        });

        const { user } = await openPage();
        await fillOrder(user);
        await user.click(sendButton());

        const alert = await screen.findByRole('alert');
        expect(alert).toHaveTextContent(
          'Não foi possível enviar o pedido. Tente de novo.',
        );
        expect(alert).not.toHaveTextContent('Texto do back');
      });

      it('sem rede: mostra a mensagem de falta de conexão', async () => {
        serve({ create: () => HttpResponse.error() });

        const { user } = await openPage();
        await fillOrder(user);
        await user.click(sendButton());

        expect(await screen.findByRole('alert')).toHaveTextContent(
          NETWORK_MESSAGE,
        );
      });
    });

    describe('pedido enviado', () => {
      async function sendOrder(options: Parameters<typeof serve>[0] = {}) {
        serve(options);
        const app = await openPage();
        await fillOrder(app.user);
        await app.user.click(sendButton());
        const title = await screen.findByRole('heading', {
          level: 1,
          name: 'Pedido enviado',
        });
        return { ...app, title };
      }

      it('mostra o título com o foco e o texto de quem responde', async () => {
        const { title } = await sendOrder();

        expect(title).toHaveFocus();
        expect(
          screen.getByText(
            'O vendedor confirma o pedido primeiro, e depois o avaliador. Você recebe a resposta pelo CarCheck.',
          ),
        ).toBeInTheDocument();
        expect(
          screen.queryByRole('button', { name: 'Enviar pedido' }),
        ).not.toBeInTheDocument();
      });

      it('monta o resumo com os dados da resposta do POST', async () => {
        await sendOrder({
          create: buyerAppointment({
            listing: {
              id: CIVIC.id,
              title: 'Título da resposta',
              city: 'Boituva',
              state: 'SP',
            },
            inspector: { profileId: ANA.id, name: 'Nome da resposta' },
            startsAt: TUE_15,
            priceCents: 13500,
          }),
        });

        expect(summary()).toHaveTextContent('Título da resposta');
        expect(summary()).toHaveTextContent('Nome da resposta');
        expect(summary()).toHaveTextContent('Ter 15 · 15:00');
        expect(summary()).toHaveTextContent('R$ 135, pago ao avaliador');
      });

      it('formata o quando pelo fuso guardado da consulta de horários', async () => {
        // Em Tóquio, o horário das 14:00 de Brasília é Qua 16, 02:00.
        serve({ slots: slotsResponse([TUE_14], 'Asia/Tokyo') });
        const { user } = await openPage();
        await pickInspector(user, /Ana Lima/);
        await user.click(await screen.findByRole('button', { name: 'Qua 16' }));
        await user.click(screen.getByRole('button', { name: '02:00' }));
        await user.click(sendButton());
        await screen.findByRole('heading', {
          level: 1,
          name: 'Pedido enviado',
        });

        expect(summary()).toHaveTextContent('Qua 16 · 02:00');
      });

      it('mostra o prazo do vendedor quando o pedido aguarda o vendedor e há prazo', async () => {
        await sendOrder();

        expect(
          screen.getByText('O vendedor tem até 17/01 às 09:00 para responder.'),
        ).toBeInTheDocument();
      });

      it('não mostra o prazo quando a resposta não traz expiresAt', async () => {
        await sendOrder({ create: buyerAppointment({ expiresAt: null }) });

        expect(
          screen.queryByText(/O vendedor tem até/),
        ).not.toBeInTheDocument();
      });

      it('não mostra o prazo do vendedor quando o status não é AWAITING_SELLER', async () => {
        await sendOrder({ create: buyerAppointment({ status: 'REQUESTED' }) });

        expect(
          screen.queryByText(/O vendedor tem até/),
        ).not.toBeInTheDocument();
      });

      it('status desconhecido no 201: mostra a confirmação sem a frase do prazo', async () => {
        // O tipo gerado do status é fechado; o cast é só no teste.
        const { title } = await sendOrder({
          create: buyerAppointment({ status: 'ON_HOLD' as never }),
        });

        expect(title).toBeInTheDocument();
        expect(
          screen.queryByText(/O vendedor tem até/),
        ).not.toBeInTheDocument();
      });

      it('tem o botão "Ver meus agendamentos" antes do "Voltar para os anúncios"', async () => {
        await sendOrder();

        const back = screen.getByRole('link', {
          name: 'Voltar para os anúncios',
        });
        expect(back).toHaveAttribute('href', '/anuncios');
        const mine = screen.getByRole('link', {
          name: 'Ver meus agendamentos',
        });
        expect(mine).toHaveAttribute('href', '/agendamentos');
        expect(mine).toHaveClass('bg-primary');
        expect(mine.compareDocumentPosition(back)).toBe(
          Node.DOCUMENT_POSITION_FOLLOWING,
        );
      });
    });

    describe('aviso de e-mail não confirmado', () => {
      const NOTICE_TITLE = 'Confirme o seu e-mail';
      const NOTICE_LINK = `Enviamos um link para ${MARIA.user.email}. Abra o e-mail e confirme.`;
      const NOTICE_TEXT =
        'Só dá para enviar o pedido depois da confirmação. Se você já confirmou, pode continuar.';
      const REFUSED =
        'Confirme o seu e-mail para pedir a avaliação. Veja o aviso no topo da página.';
      const RESEND = 'Enviar o link de novo';

      const noticeTitle = () =>
        screen.queryByRole('heading', { name: NOTICE_TITLE });
      const noticeShown = () =>
        waitFor(() => expect(noticeTitle()).not.toBeNull());
      const refusal = () => failure(403, 'EMAIL_NOT_VERIFIED');

      function openAs(
        emailVerified: boolean,
        options: Parameters<typeof serve>[0] = {},
        link?: Parameters<typeof respondRequestVerification>[0],
      ) {
        const me = respondMe({ ...MARIA.user, emailVerified });
        const resend = respondRequestVerification(link);
        serve(options);
        server.use(me.handler, resend.handler);
        return { me };
      }

      it('com emailVerified false, mostra o aviso antes do resumo do carro, sem travar o envio', async () => {
        openAs(false);

        const { user } = await openPage();

        await noticeShown();
        const heading = noticeTitle()!;
        expect(screen.queryByText(NOTICE_LINK)).toBeInTheDocument();
        expect(screen.queryByText(NOTICE_TEXT)).toBeInTheDocument();
        expect(
          screen.queryByRole('button', { name: RESEND }),
        ).toBeInTheDocument();
        expect(
          screen
            .getByRole('heading', { level: 1, name: 'Pedir avaliação' })
            .compareDocumentPosition(heading),
        ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
        expect(
          heading.compareDocumentPosition(
            screen.getByRole('region', { name: 'Carro' }),
          ),
        ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
        await fillOrder(user);
        expect(sendButton()).toBeEnabled();
      });

      it('com emailVerified true, não mostra o aviso', async () => {
        openAs(true);

        await openPage();

        expect(noticeTitle()).toBeNull();
      });

      it('no 403, mostra a mensagem, mantém o escolhido e não busca o usuário de novo', async () => {
        const { me } = openAs(false, { create: refusal });
        const { user, queryClient } = await openPage();
        await fillOrder(user);
        const before = me.calls();

        await user.click(sendButton());

        expect(await within(summary()).findByRole('alert')).toHaveTextContent(
          REFUSED,
        );
        await waitFor(() => expect(queryClient.isFetching()).toBe(0));
        expect(me.calls()).toBe(before);
        for (const name of [/Ana Lima/, 'Ter 15', '14:00']) {
          expect(screen.getByRole('button', { name })).toHaveAttribute(
            'aria-pressed',
            'true',
          );
        }
        expect(sendButton()).toBeEnabled();
      });

      it('com o usuário em cache confirmado, o 403 traz o aviso', async () => {
        openAs(true, { create: refusal });
        const { user } = await openPage();
        await fillOrder(user);
        expect(noticeTitle()).toBeNull();

        await user.click(sendButton());

        await noticeShown();
      });

      it('o aviso do 403 continua ao trocar o horário', async () => {
        openAs(true, { create: refusal });
        const { user } = await openPage();
        await fillOrder(user);
        await user.click(sendButton());
        await noticeShown();

        await user.click(screen.getByRole('button', { name: '15:00' }));

        expect(screen.queryByRole('alert')).toBeNull();
        expect(noticeTitle()).toBeInTheDocument();
      });

      it('o aviso do 403 sai quando o envio seguinte falha por outro motivo', async () => {
        let calls = 0;
        openAs(true, {
          create: () =>
            calls++ === 0 ? refusal() : failure(500, 'INTERNAL_ERROR'),
        });
        const { user } = await openPage();
        await fillOrder(user);
        await user.click(sendButton());
        await noticeShown();

        await user.click(sendButton());

        await waitFor(() =>
          expect(screen.queryByRole('alert')).toHaveTextContent(SERVER_MESSAGE),
        );
        expect(noticeTitle()).toBeNull();
      });

      it('com o aviso na tela e o back aceitando, envia como sempre', async () => {
        openAs(false);
        const { user } = await openPage();
        await noticeShown();
        await fillOrder(user);

        await user.click(sendButton());

        expect(
          await screen.findByRole('heading', { name: 'Pedido enviado' }),
        ).toBeInTheDocument();
      });

      it('o aviso some no "Pedido enviado"', async () => {
        openAs(false);
        const { user } = await openPage();
        await noticeShown();
        await fillOrder(user);

        await user.click(sendButton());

        await screen.findByRole('heading', { name: 'Pedido enviado' });
        expect(noticeTitle()).toBeNull();
      });

      it('com o e-mail já confirmado no pedido do link, avisa sem buscar o usuário de novo', async () => {
        const { me } = openAs(false, {}, () =>
          failure(409, 'EMAIL_ALREADY_VERIFIED'),
        );
        const { user, queryClient } = await openPage();
        await noticeShown();
        const before = me.calls();

        await user.click(screen.getByRole('button', { name: RESEND }));

        await waitFor(() =>
          expect(
            screen.queryByText('O seu e-mail já está confirmado.'),
          ).not.toBeNull(),
        );
        await waitFor(() => expect(queryClient.isFetching()).toBe(0));
        expect(me.calls()).toBe(before);
        expect(noticeTitle()).toBeInTheDocument();
      });
    });

    describe('limite diário de pedidos', () => {
      it('APPOINTMENT_DAILY_LIMIT: mostra a mensagem do limite perto do botão', async () => {
        serve({ create: () => failure(429, 'APPOINTMENT_DAILY_LIMIT') });
        const { user } = await openPage();
        await fillOrder(user);

        await user.click(sendButton());

        expect(await within(summary()).findByRole('alert')).toHaveTextContent(
          'Você chegou ao limite de pedidos de avaliação em 24 horas. Os cancelados também contam. Tente de novo mais tarde.',
        );
      });
    });
  });
});
