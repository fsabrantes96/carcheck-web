import { onlineManager } from '@tanstack/react-query';
import { act, screen, within } from '@testing-library/react';
import { delay, HttpResponse } from 'msw';
import { tokenStore } from '../api/tokenStore';
import { loginPathFrom } from '../features/auth/safeRedirect';
import {
  errorBody,
  inspector,
  inspectorsPage,
  listing,
  listingsPage,
  MARIA,
  respondInspectors,
  respondListing,
  respondListings,
  respondMe,
} from '../test/api';
import { renderApp } from '../test/renderApp';
import { server } from '../test/server';

const CIVIC = listing();
const PATH = `/anuncios/${CIVIC.id}`;
const VEHICLE = { ...CIVIC.vehicle! };
const BACK_MESSAGE = 'Texto do back que a tela não deve mostrar';
const NOT_FOUND_TITLE = 'Anúncio não encontrado';

/** Registra o GET /listings/{id} no servidor do teste. */
function serve(...args: Parameters<typeof respondListing>) {
  const detail = respondListing(...args);
  server.use(detail.handler);
  return detail;
}

/** Resposta de erro com um code que pode não estar no contrato. */
function failure(status: number, code: string) {
  return HttpResponse.json(
    { ...errorBody(status, 'INTERNAL_ERROR', BACK_MESSAGE), code },
    { status },
  );
}

/** O valor (dd) da linha da ficha do carro com este rótulo (dt). */
function fichaValue(label: string): string | null {
  const term = screen.getByText(label);
  expect(term.tagName).toBe('DT');
  return term.nextElementSibling?.textContent ?? null;
}

async function findTitle() {
  return screen.findByRole('heading', { level: 1, name: CIVIC.title });
}

describe('ListingDetailPage', () => {
  beforeEach(() => {
    tokenStore.clear();
  });

  describe('conteúdo', () => {
    it('sem login, mostra título, detalhes e preço, e pede o id certo sem Authorization', async () => {
      const { requests } = serve(CIVIC);

      renderApp(PATH);

      expect(await findTitle()).toBeInTheDocument();
      expect(
        screen.getByText('2019 · 54.000 km · Boituva'),
      ).toBeInTheDocument();
      expect(screen.getByText('R$ 98.900')).toBeInTheDocument();
      expect(requests).toEqual([{ id: CIVIC.id, authorization: null }]);
    });

    it('mostra a caixa "Avalie antes de comprar"', async () => {
      serve(CIVIC);

      renderApp(PATH);

      expect(
        await screen.findByRole('heading', { name: 'Avalie antes de comprar' }),
      ).toBeInTheDocument();
      expect(
        screen.getByText(
          'Um avaliador verificado confere motor, lataria, suspensão e documentos. O vendedor leva o carro até ele, e você recebe o laudo aqui no site.',
        ),
      ).toBeInTheDocument();
    });

    it('mostra o vendedor e a cidade com o estado', async () => {
      serve(CIVIC);

      renderApp(PATH);

      expect(
        await screen.findByText(`Anunciado por ${CIVIC.sellerName}`),
      ).toBeInTheDocument();
      expect(screen.getByText('Boituva, SP')).toBeInTheDocument();
    });

    it('mostra a ficha do carro com ano, quilometragem, câmbio e combustível', async () => {
      serve(CIVIC);

      renderApp(PATH);

      expect(
        await screen.findByRole('heading', { name: 'Ficha do carro' }),
      ).toBeInTheDocument();
      expect(fichaValue('Ano')).toBe('2019');
      expect(fichaValue('Quilometragem')).toBe('54.000 km');
      expect(fichaValue('Câmbio')).toBe('Automático');
      expect(fichaValue('Combustível')).toBe('Flex');
    });

    it('mostra a descrição do vendedor', async () => {
      serve(CIVIC);

      renderApp(PATH);

      expect(
        await screen.findByRole('heading', { name: 'Descrição do vendedor' }),
      ).toBeInTheDocument();
      expect(screen.getByText(CIVIC.description)).toBeInTheDocument();
    });

    it('entrega o texto da descrição inteiro, com as quebras de linha dele', async () => {
      const description = 'Primeira linha\nSegunda linha\n\nQuarta linha';
      serve(listing({ description }));

      renderApp(PATH);

      // Sem normalizar o texto: as quebras têm que chegar ao elemento.
      expect(
        await screen.findByText(description, { normalizer: (text) => text }),
      ).toBeInTheDocument();
    });

    it('põe resumo, caixa e vendedor numa seção e mantém a ordem foto, seção, ficha, descrição', async () => {
      serve(CIVIC);

      renderApp(PATH);

      const aside = await screen.findByRole('region', {
        name: 'Resumo do anúncio',
      });
      const title = within(aside).getByRole('heading', {
        level: 1,
        name: CIVIC.title,
      });
      const box = within(aside).getByRole('heading', {
        name: 'Avalie antes de comprar',
      });
      const ficha = screen.getByRole('heading', { name: 'Ficha do carro' });
      const description = screen.getByRole('heading', {
        name: 'Descrição do vendedor',
      });
      expect(within(aside).getByText('Boituva, SP')).toBeInTheDocument();
      expect(aside).not.toContainElement(ficha);
      expect(aside).not.toContainElement(description);
      const follows = (a: Node, b: Node) =>
        Boolean(
          a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING,
        );
      expect(follows(title, box)).toBe(true);
      expect(follows(aside, ficha)).toBe(true);
      expect(follows(ficha, description)).toBe(true);
    });

    it('sem veículo, não mostra a ficha do carro e mostra só a cidade nos detalhes', async () => {
      serve(listing({ vehicle: null }));

      renderApp(PATH);

      expect(await findTitle()).toBeInTheDocument();
      expect(screen.queryByRole('heading', { name: 'Ficha do carro' })).toBe(
        null,
      );
      expect(screen.getByText('Boituva')).toBeInTheDocument();
      expect(
        screen.getByRole('heading', { name: 'Descrição do vendedor' }),
      ).toBeInTheDocument();
    });

    it.each([
      ['MANUAL', 'Manual'],
      ['AUTOMATIC', 'Automático'],
      ['CVT', 'CVT'],
      ['AUTOMATED', 'Automatizado'],
    ] as const)('mostra o câmbio %s como %s', async (transmission, label) => {
      serve(listing({ vehicle: { ...VEHICLE, transmission } }));

      renderApp(PATH);

      expect(await findTitle()).toBeInTheDocument();
      expect(fichaValue('Câmbio')).toBe(label);
    });

    it.each([
      ['GASOLINE', 'Gasolina'],
      ['ETHANOL', 'Etanol'],
      ['FLEX', 'Flex'],
      ['DIESEL', 'Diesel'],
      ['ELECTRIC', 'Elétrico'],
      ['HYBRID', 'Híbrido'],
    ] as const)('mostra o combustível %s como %s', async (fuel, label) => {
      serve(listing({ vehicle: { ...VEHICLE, fuel } }));

      renderApp(PATH);

      expect(await findTitle()).toBeInTheDocument();
      expect(fichaValue('Combustível')).toBe(label);
    });

    it('mostra "Não informado" para um câmbio e um combustível que o front não conhece', async () => {
      // Valores fora do contrato: o corpo não é tipado.
      serve(() =>
        HttpResponse.json({
          ...CIVIC,
          vehicle: {
            ...VEHICLE,
            transmission: 'ROBOTIZADO',
            fuel: 'HIDROGENIO',
          },
        }),
      );

      renderApp(PATH);

      expect(await findTitle()).toBeInTheDocument();
      expect(fichaValue('Câmbio')).toBe('Não informado');
      expect(fichaValue('Combustível')).toBe('Não informado');
    });

    it('mostra "Carregando…" enquanto o anúncio não chega', async () => {
      serve(async () => {
        await delay('infinite');
        return CIVIC;
      });

      const { queryClient } = renderApp(PATH);

      expect(await screen.findByText('Carregando…')).toBeInTheDocument();
      expect(screen.queryByRole('heading', { level: 1 })).toBeNull();
      // A resposta nunca chega: cancela a busca para o fim do teste não
      // esperar por ela (src/test/pendingQueries.ts).
      await queryClient.cancelQueries();
    });
  });

  describe('trilha', () => {
    it.each([
      ['Boituva', 'boituva'],
      ['Tatuí', 'tatui'],
      ['Cerquilho', 'cerquilho'],
      ['Iperó', 'ipero'],
    ])(
      'leva à lista de %s, a cidade do anúncio, e termina no título',
      async (city, slug) => {
        serve(listing({ city }));

        renderApp(PATH);

        const trail = await screen.findByRole('navigation', { name: 'Trilha' });
        expect(
          within(trail).getByRole('link', { name: `Carros em ${city}` }),
        ).toHaveAttribute('href', `/anuncios?cidade=${slug}`);
        expect(trail).toHaveTextContent(
          new RegExp(`Carros em ${city}\\s*›\\s*${CIVIC.title}`),
        );
      },
    );

    it('reconhece a cidade escrita em maiúsculas ou minúsculas, como o back', async () => {
      serve(listing({ city: 'TATUÍ' }));

      renderApp(PATH);

      const trail = await screen.findByRole('navigation', { name: 'Trilha' });
      expect(
        within(trail).getByRole('link', { name: 'Carros em Tatuí' }),
      ).toHaveAttribute('href', '/anuncios?cidade=tatui');
    });

    it('leva a "Anúncios" quando a cidade do anúncio não é uma das quatro', async () => {
      serve(listing({ city: 'Sorocaba' }));

      renderApp(PATH);

      const trail = await screen.findByRole('navigation', { name: 'Trilha' });
      expect(
        within(trail).getByRole('link', { name: 'Anúncios' }),
      ).toHaveAttribute('href', '/anuncios');
      expect(trail).toHaveTextContent(
        new RegExp(`Anúncios\\s*›\\s*${CIVIC.title}`),
      );
    });
  });

  describe('não encontrado', () => {
    it.each([
      { caso: '404 LISTING_NOT_FOUND', status: 404, code: 'LISTING_NOT_FOUND' },
      { caso: '400 INVALID_ID', status: 400, code: 'INVALID_ID' },
      {
        caso: '404 com code desconhecido',
        status: 404,
        code: 'CODIGO_QUE_O_FRONT_NAO_CONHECE',
      },
    ])('mostra "Anúncio não encontrado" num $caso', async (item) => {
      serve(() => failure(item.status, item.code));

      renderApp(PATH);

      expect(
        await screen.findByRole('heading', { level: 1, name: NOT_FOUND_TITLE }),
      ).toBeInTheDocument();
      expect(
        screen.getByText(
          'Este anúncio não existe ou não está mais disponível.',
        ),
      ).toBeInTheDocument();
      expect(
        screen.getByRole('link', { name: 'Ver anúncios' }),
      ).toHaveAttribute('href', '/anuncios');
      expect(
        screen.queryByRole('button', { name: 'Tentar de novo' }),
      ).toBeNull();
      expect(screen.queryByText(BACK_MESSAGE)).toBeNull();
    });

    it('troca o anúncio em cache por "Anúncio não encontrado" quando ele deixa de existir', async () => {
      serve(CIVIC);
      renderApp(PATH);
      expect(await findTitle()).toBeInTheDocument();
      serve(() => failure(404, 'LISTING_NOT_FOUND'));

      // A volta da rede busca de novo o anúncio que já está na tela.
      onTestFinished(() => onlineManager.setOnline(true));
      onlineManager.setOnline(false);
      act(() => onlineManager.setOnline(true));

      expect(
        await screen.findByRole('heading', { level: 1, name: NOT_FOUND_TITLE }),
      ).toBeInTheDocument();
      expect(screen.queryByRole('heading', { name: CIVIC.title })).toBeNull();
      expect(
        screen.queryByRole('button', { name: 'Tentar de novo' }),
      ).toBeNull();
    });
  });

  describe('erro', () => {
    it.each([
      {
        caso: '429 TOO_MANY_REQUESTS',
        status: 429,
        code: 'TOO_MANY_REQUESTS',
        mensagem: 'Muitas buscas seguidas. Aguarde um minuto e tente de novo.',
      },
      {
        caso: '500 INTERNAL_ERROR',
        status: 500,
        code: 'INTERNAL_ERROR',
        mensagem: 'O servidor está com problemas. Tente de novo em instantes.',
      },
      {
        caso: 'code desconhecido com 503',
        status: 503,
        code: 'CODIGO_QUE_O_FRONT_NAO_CONHECE',
        mensagem: 'O servidor está com problemas. Tente de novo em instantes.',
      },
      {
        caso: 'code desconhecido com 400',
        status: 400,
        code: 'CODIGO_QUE_O_FRONT_NAO_CONHECE',
        mensagem: 'Não foi possível carregar o anúncio. Tente de novo.',
      },
    ])('mostra a mensagem certa num $caso', async (item) => {
      serve(() => failure(item.status, item.code));

      renderApp(PATH);

      expect(await screen.findByRole('alert')).toHaveTextContent(item.mensagem);
      expect(screen.queryByText(BACK_MESSAGE)).toBeNull();
      expect(
        screen.getByRole('button', { name: 'Tentar de novo' }),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole('heading', { name: NOT_FOUND_TITLE }),
      ).toBeNull();
    });

    it('mostra a mensagem de falta de conexão numa falha de rede', async () => {
      serve(() => HttpResponse.error());

      renderApp(PATH);

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Sem conexão com o servidor. Verifique sua internet e tente de novo.',
      );
      expect(
        screen.getByRole('button', { name: 'Tentar de novo' }),
      ).toBeInTheDocument();
    });

    it('"Tentar de novo" recupera o anúncio', async () => {
      let calls = 0;
      serve(() => {
        calls += 1;
        return calls === 1 ? failure(500, 'INTERNAL_ERROR') : CIVIC;
      });
      const { user } = renderApp(PATH);

      await user.click(
        await screen.findByRole('button', { name: 'Tentar de novo' }),
      );

      expect(await findTitle()).toBeInTheDocument();
      expect(screen.queryByRole('alert')).toBeNull();
    });

    it('mostra o erro na hora quando está offline, sem ficar em "Carregando…"', async () => {
      onlineManager.setOnline(false);
      onTestFinished(() => onlineManager.setOnline(true));
      serve(() => HttpResponse.error());

      renderApp(PATH);

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Sem conexão com o servidor. Verifique sua internet e tente de novo.',
      );
      expect(screen.queryByText('Carregando…')).toBeNull();
    });

    it('mantém o anúncio em cache e mostra o alerta acima dele quando uma nova busca falha', async () => {
      serve(CIVIC);
      renderApp(PATH);
      expect(await findTitle()).toBeInTheDocument();
      serve(() => failure(500, 'INTERNAL_ERROR'));

      onTestFinished(() => onlineManager.setOnline(true));
      onlineManager.setOnline(false);
      act(() => onlineManager.setOnline(true));

      const alert = await screen.findByRole('alert');
      expect(alert).toHaveTextContent(
        'O servidor está com problemas. Tente de novo em instantes.',
      );
      expect(
        screen.getByRole('heading', { level: 1, name: CIVIC.title }),
      ).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: 'Tentar de novo' }),
      ).toBeInTheDocument();
      expect(
        alert.compareDocumentPosition(
          screen.getByRole('heading', { level: 1 }),
        ) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });
  });

  describe('cabeçalho', () => {
    it('sem token, "Entrar" leva ao login com o from do detalhe', async () => {
      serve(CIVIC);
      const { user, currentPath } = renderApp(PATH);
      expect(await findTitle()).toBeInTheDocument();

      await user.click(screen.getByRole('link', { name: 'Entrar' }));

      expect(currentPath()).toBe(loginPathFrom(PATH));
    });

    it('com token, mostra "Minha conta" e não chama o /auth/me', async () => {
      tokenStore.set(MARIA.token);
      const me = respondMe(MARIA.user);
      server.use(me.handler);
      serve(CIVIC);

      renderApp(PATH);

      expect(await findTitle()).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Minha conta' })).toHaveAttribute(
        'href',
        '/',
      );
      expect(screen.queryByRole('link', { name: 'Entrar' })).toBeNull();
      expect(me.calls()).toBe(0);
    });
  });

  describe('foco', () => {
    /** Lista com o Civic, e o detalhe respondendo o que o teste mandar. */
    function openFromList(...detail: Parameters<typeof respondListing>) {
      server.use(respondListings(listingsPage([CIVIC], 1)).handler);
      serve(...detail);
      return renderApp('/anuncios');
    }

    it('não leva o foco ao título quando o endereço é aberto direto', async () => {
      serve(CIVIC);

      renderApp(PATH);

      expect(await findTitle()).not.toHaveFocus();
      expect(document.body).toHaveFocus();
    });

    it('leva o foco ao título quando a pessoa chega por um clique no cartão', async () => {
      const { user } = openFromList(CIVIC);

      await user.click(await screen.findByRole('link', { name: CIVIC.title }));

      expect(await findTitle()).toHaveFocus();
    });

    it('leva o foco ao "Anúncio não encontrado" quando o cartão era de um anúncio vendido', async () => {
      const { user } = openFromList(() => failure(404, 'LISTING_NOT_FOUND'));

      await user.click(await screen.findByRole('link', { name: CIVIC.title }));

      expect(
        await screen.findByRole('heading', { level: 1, name: NOT_FOUND_TITLE }),
      ).toHaveFocus();
    });

    it('não puxa o foco de volta ao "Anúncio não encontrado" quando a busca se repete', async () => {
      const { user } = openFromList(() => failure(404, 'LISTING_NOT_FOUND'));
      await user.click(await screen.findByRole('link', { name: CIVIC.title }));
      expect(
        await screen.findByRole('heading', { level: 1, name: NOT_FOUND_TITLE }),
      ).toHaveFocus();
      const enter = screen.getByRole('link', { name: 'Entrar' });
      act(() => enter.focus());
      let release = () => {};
      const gate = new Promise<void>((resolve) => {
        release = resolve;
      });
      serve(async () => {
        await gate;
        return failure(404, 'LISTING_NOT_FOUND');
      });

      onTestFinished(() => onlineManager.setOnline(true));
      onlineManager.setOnline(false);
      act(() => onlineManager.setOnline(true));

      expect(await screen.findByText('Carregando…')).toBeInTheDocument();
      release();

      expect(
        await screen.findByRole('heading', { level: 1, name: NOT_FOUND_TITLE }),
      ).toBeInTheDocument();
      expect(enter).toHaveFocus();
    });

    it('não puxa o foco de volta ao título quando o anúncio é atualizado', async () => {
      const { user } = openFromList(CIVIC);
      await user.click(await screen.findByRole('link', { name: CIVIC.title }));
      expect(await findTitle()).toHaveFocus();
      const enter = screen.getByRole('link', { name: 'Entrar' });
      act(() => enter.focus());
      serve(listing({ priceCents: 1000000 }));

      onTestFinished(() => onlineManager.setOnline(true));
      onlineManager.setOnline(false);
      act(() => onlineManager.setOnline(true));

      expect(await screen.findByText('R$ 10.000')).toBeInTheDocument();
      expect(enter).toHaveFocus();
    });
  });

  describe('rolagem', () => {
    function spyOnScrollTo() {
      const scrollTo = vi.spyOn(window, 'scrollTo');
      onTestFinished(() => scrollTo.mockRestore());
      return scrollTo;
    }

    it('abrir o detalhe pela lista leva a rolagem ao topo', async () => {
      server.use(respondListings(listingsPage([CIVIC], 1)).handler);
      serve(CIVIC);
      const { user } = renderApp('/anuncios');
      const link = await screen.findByRole('link', { name: CIVIC.title });
      const scrollTo = spyOnScrollTo();
      scrollTo.mockClear();

      await user.click(link);

      expect(await findTitle()).toBeInTheDocument();
      expect(scrollTo).toHaveBeenCalledWith(0, 0);
    });

    it('voltar do detalhe para a lista restaura a posição em que a pessoa estava', async () => {
      server.use(respondListings(listingsPage([CIVIC], 1)).handler);
      serve(CIVIC);
      const { user, router } = renderApp('/anuncios');
      const link = await screen.findByRole('link', { name: CIVIC.title });
      const original = Object.getOwnPropertyDescriptor(window, 'scrollY');
      Object.defineProperty(window, 'scrollY', {
        value: 340,
        configurable: true,
        writable: true,
      });
      onTestFinished(() => {
        if (original) Object.defineProperty(window, 'scrollY', original);
      });
      await user.click(link);
      expect(await findTitle()).toBeInTheDocument();
      const scrollTo = spyOnScrollTo();
      scrollTo.mockClear();

      await act(() => router.navigate(-1));

      expect(
        await screen.findByRole('heading', { name: 'Carros em Boituva' }),
      ).toBeInTheDocument();
      expect(scrollTo).toHaveBeenCalledWith(0, 340);
    });
  });

  describe('pedir avaliação', () => {
    const ORDER_PATH = `${PATH}/pedir-avaliacao`;

    it('tem o botão "Pedir avaliação" que leva à tela do pedido', async () => {
      serve(CIVIC);

      renderApp(PATH);

      expect(
        await screen.findByRole('link', { name: 'Pedir avaliação' }),
      ).toHaveAttribute('href', ORDER_PATH);
    });

    it('sem login, o botão leva ao login com a tela do pedido no from', async () => {
      serve(CIVIC);

      const { user, currentPath } = renderApp(PATH);
      await user.click(
        await screen.findByRole('link', { name: 'Pedir avaliação' }),
      );

      expect(currentPath()).toBe(loginPathFrom(ORDER_PATH));
    });

    it('com login, o botão abre a tela do pedido', async () => {
      tokenStore.set(MARIA.token);
      serve(CIVIC);
      server.use(
        respondMe(MARIA.user).handler,
        respondInspectors(inspectorsPage([inspector()])).handler,
      );

      const { user, currentPath } = renderApp(PATH);
      await user.click(
        await screen.findByRole('link', { name: 'Pedir avaliação' }),
      );

      expect(
        await screen.findByRole('heading', {
          level: 1,
          name: 'Pedir avaliação',
        }),
      ).toBeInTheDocument();
      expect(currentPath()).toBe(ORDER_PATH);
    });
  });
});
