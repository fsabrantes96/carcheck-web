import { onlineManager } from '@tanstack/react-query';
import { act, screen, waitFor, within } from '@testing-library/react';
import { delay, http, HttpResponse } from 'msw';
import {
  NETWORK_MESSAGE,
  SERVER_MESSAGE,
  TOO_MANY_ATTEMPTS_MESSAGE,
} from '../api/commonMessages';
import { tokenStore } from '../api/tokenStore';
import { loginPathFrom } from '../features/auth/safeRedirect';
import type { AnyAppointment } from '../features/reports/reportAccess';
import { reportPath } from '../features/reports/reportPaths';
import {
  API_URL,
  buyerAppointment,
  errorBody,
  inspectionReport,
  inspectorAppointment,
  JOAO,
  MARIA,
  respondMe,
  sellerAppointment,
  type ErrorResponse,
  type InspectionReport,
} from '../test/api';
import { renderApp } from '../test/renderApp';
import { server } from '../test/server';

const ID = '2c9b7d31-4a5e-4c8f-8b12-9e0a6d5f3c74';
// Literal de propósito: o reportPath tem o teste dele.
const PATH = `/agendamentos/${ID}/laudo`;
const DETAIL_KEY = ['appointments', 'detail', ID];
const REPORT_KEY = ['appointments', 'report', ID];
const NOW = '2030-01-15T20:00:00.000Z';
const LATER = '2030-01-15T20:01:00.000Z';

const TITLE = 'Laudo da avaliação';
const BACK = 'Voltar para Meus agendamentos';
const RETRY = 'Tentar de novo';
const NOT_FOUND = 'Não encontramos esta avaliação.';
const NO_REPORT = 'Esta avaliação não tem laudo.';
const LOAD_ERROR = 'Não foi possível carregar o laudo. Tente de novo.';
const WARNING =
  'O laudo mostra o que o avaliador viu no dia da avaliação. Ele não é garantia do carro.';
const CONCLUSION = 'Carro em bom estado geral, com ressalvas nos freios.';

function completedInspector() {
  return inspectorAppointment({
    id: ID,
    status: 'COMPLETED',
    availableActions: [],
  });
}

function completedBuyer() {
  return buyerAppointment({
    id: ID,
    status: 'COMPLETED',
    availableActions: [],
  });
}

function completedSeller() {
  return sellerAppointment({
    id: ID,
    status: 'COMPLETED',
    availableActions: [],
  });
}

function failure(status: number, code: string) {
  return HttpResponse.json(
    { ...errorBody(status, 'INTERNAL_ERROR', 'Texto do back'), code },
    { status },
  );
}

/** Uma resposta que nunca chega. */
async function never(): Promise<Response> {
  await delay('infinite');
  return HttpResponse.error();
}

type DetailRespond = () => AnyAppointment | Response | Promise<Response>;
type ReportRespond = () => InspectionReport | Response | Promise<Response>;

interface Received {
  id: string;
  authorization: string | null;
}

interface Options {
  path?: string;
  account?: typeof JOAO | typeof MARIA;
  detail?: DetailRespond;
  report?: ReportRespond;
}

const NO_STORE = { headers: { 'Cache-Control': 'no-store' } };

/** A tela aberta com o servidor simulado; os `set` trocam o GET seguinte. */
function open({
  path = PATH,
  account = JOAO,
  detail = completedInspector,
  report = () => inspectionReport(),
}: Options = {}) {
  vi.setSystemTime(new Date(NOW));
  tokenStore.set(account.token);
  let answerDetail = detail;
  let answerReport = report;
  const detailRequests: Received[] = [];
  const reportRequests: Received[] = [];
  const detailHandler = http.get<
    { id: string },
    never,
    AnyAppointment | ErrorResponse
  >(`${API_URL}/appointments/:id`, async ({ params, request }) => {
    detailRequests.push({
      id: params.id,
      authorization: request.headers.get('Authorization'),
    });
    const result = await answerDetail();
    return result instanceof Response
      ? result
      : HttpResponse.json(result, NO_STORE);
  });
  const reportHandler = http.get<
    { id: string },
    never,
    InspectionReport | ErrorResponse
  >(`${API_URL}/appointments/:id/report`, async ({ params, request }) => {
    reportRequests.push({
      id: params.id,
      authorization: request.headers.get('Authorization'),
    });
    const result = await answerReport();
    return result instanceof Response
      ? result
      : HttpResponse.json(result, NO_STORE);
  });
  server.use(respondMe(account.user).handler, detailHandler, reportHandler);
  return {
    ...renderApp(path),
    detailRequests,
    reportRequests,
    setDetail: (next: DetailRespond) => {
      answerDetail = next;
    },
    setReport: (next: ReportRespond) => {
      answerReport = next;
    },
  };
}

/**
 * Espera o elemento aparecer, falhando por asserção (e não pelo erro do
 * findBy) quando ele não vem.
 */
async function present(query: () => HTMLElement | null): Promise<HTMLElement> {
  await waitFor(() => {
    expect(query()).not.toBeNull();
    expect(query()).toBeInTheDocument();
  });
  return query()!;
}

const byText = (text: string) => present(() => screen.queryByText(text));
const alertBox = () => present(() => screen.queryByRole('alert'));
const backLink = () =>
  present(() => screen.queryByRole('link', { name: BACK }));
const region = (name: string) =>
  present(() => screen.queryByRole('region', { name }));
/** O laudo está na tela. */
const ready = () => region('Itens avaliados');

async function items() {
  return within(await ready()).getAllByRole('listitem');
}

async function card() {
  return within(await region('Avaliação'));
}

/** O valor de uma linha do cartão, pelo rótulo. */
async function cardValue(label: string) {
  return (await card()).getByText(label).nextElementSibling?.textContent;
}

/** Derruba e devolve a rede: as duas consultas buscam de novo. */
function reconnect() {
  vi.setSystemTime(new Date(LATER));
  onTestFinished(() => onlineManager.setOnline(true));
  act(() => onlineManager.setOnline(false));
  act(() => onlineManager.setOnline(true));
}

function setMachineTimeZone(timeZone: string) {
  onTestFinished(() => {
    vi.unstubAllEnvs();
  });
  vi.stubEnv('TZ', timeZone);
}

const QUERIES = ['detail', 'report'] as const;
type QueryName = (typeof QUERIES)[number];

/** Opções da tela com uma das duas consultas respondendo `respond`. */
function only(
  query: QueryName,
  respond: () => Response | Promise<Response>,
): Options {
  return query === 'detail' ? { detail: respond } : { report: respond };
}

describe('tela Ver laudo', () => {
  beforeEach(() => {
    tokenStore.clear();
    // Só o Date é falso: os timers do MSW e do waitFor seguem reais.
    vi.useFakeTimers({ toFake: ['Date'] });
  });

  afterEach(() => {
    vi.useRealTimers();
    tokenStore.clear();
  });

  it('o reportPath é /agendamentos/:id/laudo', () => {
    expect(reportPath(ID)).toBe(`/agendamentos/${ID}/laudo`);
  });

  describe('leitura pelos três participantes', () => {
    it.each([
      ['comprador', MARIA, completedBuyer, '/agendamentos?visao=comprador'],
      ['vendedor', MARIA, completedSeller, '/agendamentos?visao=vendedor'],
      ['avaliador', JOAO, completedInspector, '/agendamentos?visao=avaliador'],
    ] as const)(
      'o %s vê o laudo, com o link de volta para a aba dele',
      async (_, account, detail, href) => {
        open({ account, detail });

        await ready();

        expect(
          screen.getByRole('heading', { level: 1, name: TITLE }),
        ).toBeVisible();
        await waitFor(() =>
          expect(screen.getByRole('link', { name: BACK })).toHaveAttribute(
            'href',
            href,
          ),
        );
      },
    );

    it('sem o agendamento carregado, o link volta para Meus agendamentos', async () => {
      open({ detail: () => failure(500, 'INTERNAL_ERROR') });

      await alertBox();

      expect(await backLink()).toHaveAttribute('href', '/agendamentos');
    });

    it('manda o Authorization nas duas requisições, com o id da URL', async () => {
      const { detailRequests, reportRequests } = open();

      await ready();

      const expected = { id: ID, authorization: `Bearer ${JOAO.token}` };
      expect(detailRequests).toEqual([expected]);
      expect(reportRequests).toEqual([expected]);
    });

    it('sem token, vai para o login com o from', async () => {
      const { currentPath } = renderApp(PATH);

      await waitFor(() => expect(currentPath()).toBe(loginPathFrom(PATH)));
    });
  });

  describe('conteúdo', () => {
    it('lista os itens na ordem da resposta, com o nome e o resultado', async () => {
      open({
        report: () =>
          inspectionReport({
            items: [
              { item: 'DOCUMENTS', result: 'OK', note: null },
              { item: 'ENGINE', result: 'PROBLEM', note: 'Vazamento.' },
            ],
          }),
      });

      const [first, second] = await items();

      expect(
        within(first!).getByRole('heading', { level: 3 }),
      ).toHaveTextContent('Documentos');
      expect(within(first!).getByText('OK')).toBeVisible();
      expect(
        within(second!).getByRole('heading', { level: 3 }),
      ).toHaveTextContent('Motor');
      expect(within(second!).getByText('Problema')).toBeVisible();
      expect(within(second!).getByText('Vazamento.')).toBeVisible();
    });

    it.each([
      ['nula', null],
      ['vazia', ''],
    ])('com a observação %s, o item não tem a linha dela', async (_, note) => {
      open({
        report: () =>
          inspectionReport({
            items: [{ item: 'ENGINE', result: 'OK', note }],
          }),
      });

      const [item] = await items();

      expect(item).toHaveTextContent('Motor');
      // Só o nome e o resultado.
      expect(item!.children).toHaveLength(2);
    });

    it('preserva as quebras de linha e quebra palavras longas na observação e no parecer', async () => {
      open({
        report: () =>
          inspectionReport({
            items: [
              { item: 'ENGINE', result: 'ATTENTION', note: 'Ruído\nVazamento' },
            ],
            conclusion: 'Primeira linha\nSegunda linha',
          }),
      });

      await ready();

      const note = screen.getByText('Ruído Vazamento');
      const conclusion = screen.getByText('Primeira linha Segunda linha');
      expect(note.textContent).toBe('Ruído\nVazamento');
      expect(conclusion.textContent).toBe('Primeira linha\nSegunda linha');
      for (const element of [note, conclusion]) {
        expect(element).toHaveClass(
          'whitespace-pre-line',
          '[overflow-wrap:anywhere]',
        );
      }
    });

    it('mostra o parecer e a observação como texto, nunca como HTML', async () => {
      const html = '<img src=x> <b>negrito</b>';
      open({
        report: () =>
          inspectionReport({
            items: [{ item: 'ENGINE', result: 'PROBLEM', note: html }],
            conclusion: html,
          }),
      });

      await ready();

      expect(screen.getAllByText(html)).toHaveLength(2);
      expect(screen.getByRole('main').querySelector('img, b')).toBeNull();
    });

    it('mostra o parecer na seção Parecer geral', async () => {
      open();

      const section = await region('Parecer geral');

      expect(within(section).getByText(CONCLUSION)).toBeVisible();
      expect(
        within(section).getByRole('heading', { level: 2 }),
      ).toHaveTextContent('Parecer geral');
    });

    it.each([
      ['OK', 'OK', ['bg-verified-soft', 'text-verified-dark']],
      ['ATTENTION', 'Atenção', ['bg-warning-soft', 'text-warning']],
      ['PROBLEM', 'Problema', ['border', 'border-danger', 'text-danger']],
    ] as const)(
      'o selo de %s diz "%s", no tom dele',
      async (result, label, classes) => {
        open({
          report: () =>
            inspectionReport({
              items: [{ item: 'ENGINE', result, note: null }],
            }),
        });

        const [item] = await items();

        expect(within(item!).getByText(label)).toHaveClass(...classes);
      },
    );

    it('com item e resultado desconhecidos, diz "Outro item" e "Resultado não reconhecido"', async () => {
      open({
        report: () =>
          inspectionReport({
            // Valores que o front não conhece; o cast é só no teste.
            items: [
              {
                item: 'TIRES' as never,
                result: 'WORN' as never,
                note: 'Carecas.',
              },
            ],
          }),
      });

      const [item] = await items();

      expect(
        within(item!).getByRole('heading', { level: 3 }),
      ).toHaveTextContent('Outro item');
      expect(within(item!).getByText('Resultado não reconhecido')).toHaveClass(
        'bg-subtle',
        'text-ink-muted',
      );
      expect(within(item!).getByText('Carecas.')).toBeVisible();
    });

    it('mostra dois itens desconhecidos, sem aviso de key repetida', async () => {
      const error = vi.spyOn(console, 'error');
      onTestFinished(() => error.mockRestore());
      open({
        report: () =>
          inspectionReport({
            items: [
              { item: 'TIRES' as never, result: 'OK', note: null },
              { item: 'GLASS' as never, result: 'OK', note: null },
            ],
          }),
      });

      const listed = await items();

      expect(listed).toHaveLength(2);
      expect(screen.getAllByText('Outro item')).toHaveLength(2);
      expect(
        error.mock.calls.filter(([first]) =>
          String(first).includes('same key'),
        ),
      ).toEqual([]);
    });

    it('mostra o cartão Avaliação com as seis linhas, na ordem', async () => {
      open();

      const summary = await card();

      expect(
        summary.getAllByRole('term').map((term) => term.textContent),
      ).toEqual([
        'Carro',
        'Avaliador',
        'Comprador',
        'Vendedor',
        'Quando',
        'Laudo enviado em',
      ]);
      expect(await cardValue('Carro')).toBe('Honda Civic EXL 2.0');
      expect(await cardValue('Avaliador')).toBe('João Lima');
      expect(await cardValue('Comprador')).toBe('Maria Souza');
      expect(await cardValue('Vendedor')).toBe('Carlos Vendedor');
      expect(await cardValue('Quando')).toBe('15/01/2030 às 14:00');
      expect(await cardValue('Laudo enviado em')).toBe('15/01/2030 às 16:30');
    });

    it('mostra as datas em Brasília, e não no fuso da máquina', async () => {
      setMachineTimeZone('Asia/Tokyo');
      open({
        detail: () => ({
          ...completedInspector(),
          startsAt: '2030-01-16T02:30:00.000Z',
        }),
        report: () =>
          inspectionReport({ submittedAt: '2030-01-16T03:30:00.000Z' }),
      });

      expect(await cardValue('Quando')).toBe('15/01/2030 às 23:30');
      expect(await cardValue('Laudo enviado em')).toBe('16/01/2030 às 00:30');
    });

    it('com uma data ilegível, a linha dela não aparece', async () => {
      open({
        detail: () => ({ ...completedInspector(), startsAt: 'ontem' }),
        report: () => inspectionReport({ submittedAt: 'anteontem' }),
      });

      const summary = await card();

      expect(summary.getByText('Carro')).toBeVisible();
      expect(summary.queryByText('Quando')).toBeNull();
      expect(summary.queryByText('Laudo enviado em')).toBeNull();
    });

    it('mostra o aviso de que o laudo não é garantia', async () => {
      open();

      expect(await byText(WARNING)).toHaveClass('bg-warning-soft');
    });

    it('põe o laudo antes do cartão da avaliação, e o aviso depois do cartão', async () => {
      open();

      const report = await ready();
      const summary = await region('Avaliação');
      const warning = await byText(WARNING);

      for (const [before, after] of [
        [report, summary],
        [summary, warning],
      ] as const) {
        expect(
          before.compareDocumentPosition(after) &
            Node.DOCUMENT_POSITION_FOLLOWING,
        ).toBeTruthy();
      }
    });

    it.each([
      ['comprador', MARIA, completedBuyer],
      ['avaliador', JOAO, completedInspector],
    ] as const)(
      'não mostra valores, comissão nem repasse ao %s',
      async (_, account, detail) => {
        open({ account, detail });
        await ready();
        await card();

        const { textContent } = screen.getByRole('main');

        expect(textContent).not.toMatch(/R\$/);
        expect(textContent).not.toMatch(/R\$\s*120/);
        expect(textContent).not.toMatch(/10\s*%/);
      },
    );

    it('não tem endereço, fotos nem botões', async () => {
      open({
        detail: () => ({
          ...completedInspector(),
          meetingAddress: 'Rua Secreta, 10',
        }),
      });
      await ready();
      await card();

      const main = screen.getByRole('main');

      expect(main.textContent).not.toContain('Rua Secreta');
      expect(main.querySelector('img')).toBeNull();
      expect(within(main).queryByRole('button')).toBeNull();
    });
  });

  describe('decisão da tela', () => {
    it('com um id que não é uuid, diz que não encontrou, sem pedir nada', async () => {
      const { detailRequests, reportRequests } = open({
        path: '/agendamentos/abc/laudo',
      });

      await byText(NOT_FOUND);

      expect(detailRequests).toHaveLength(0);
      expect(reportRequests).toHaveLength(0);
    });

    describe.each(QUERIES)('na consulta %s', (query) => {
      it.each([
        [404, 'APPOINTMENT_NOT_FOUND'],
        [400, 'INVALID_ID'],
        [404, 'CODE_NOVO'],
      ])('com %i %s, diz que não encontrou', async (status, code) => {
        open(only(query, () => failure(status, code)));

        await byText(NOT_FOUND);
      });
    });

    it('com REPORT_NOT_FOUND, diz que a avaliação não tem laudo', async () => {
      open({ report: () => failure(404, 'REPORT_NOT_FOUND') });

      await byText(NO_REPORT);

      expect(screen.queryByText(NOT_FOUND)).toBeNull();
      expect(screen.queryByRole('alert')).toBeNull();
    });

    it('com REPORT_NOT_FOUND antes de o agendamento chegar, já diz que não tem laudo', async () => {
      const { queryClient } = open({
        detail: never,
        report: () => failure(404, 'REPORT_NOT_FOUND'),
      });

      await byText(NO_REPORT);

      expect(await backLink()).toHaveAttribute('href', '/agendamentos');
      await queryClient.cancelQueries();
    });

    it('o agendamento não encontrado vale mais que o REPORT_NOT_FOUND', async () => {
      open({
        detail: () => failure(404, 'APPOINTMENT_NOT_FOUND'),
        report: () => failure(404, 'REPORT_NOT_FOUND'),
      });

      await byText(NOT_FOUND);

      expect(screen.queryByText(NO_REPORT)).toBeNull();
    });

    describe.each(QUERIES)('sem o dado da consulta %s', (query) => {
      it.each([
        ['500', () => failure(500, 'INTERNAL_ERROR'), SERVER_MESSAGE],
        [
          '429',
          () => failure(429, 'TOO_MANY_REQUESTS'),
          TOO_MANY_ATTEMPTS_MESSAGE,
        ],
        ['falha de rede', () => HttpResponse.error(), NETWORK_MESSAGE],
        ['code desconhecido', () => failure(403, 'CODE_NOVO'), LOAD_ERROR],
      ] as const)('com %s, mostra o alerta', async (_, respond, message) => {
        open(only(query, respond));

        expect(await alertBox()).toHaveTextContent(message);
        expect(screen.getByRole('button', { name: RETRY })).toBeEnabled();
      });
    });

    it('"Tentar de novo" refaz as duas consultas', async () => {
      const { user, detailRequests, reportRequests, setDetail } = open({
        detail: () => failure(500, 'INTERNAL_ERROR'),
      });
      await alertBox();
      await waitFor(() => expect(reportRequests).toHaveLength(1));
      setDetail(completedInspector);

      await user.click(screen.getByRole('button', { name: RETRY }));

      await ready();
      expect(detailRequests).toHaveLength(2);
      expect(reportRequests).toHaveLength(2);
    });

    it.each(QUERIES)(
      'com a consulta %s falha e a outra sem resposta, o "Tentar de novo" fica desabilitado',
      async (query) => {
        const other = query === 'detail' ? 'report' : 'detail';
        const { queryClient } = open({
          ...only(query, () => failure(500, 'INTERNAL_ERROR')),
          ...only(other, never),
        });

        await alertBox();

        expect(screen.getByRole('button', { name: RETRY })).toBeDisabled();
        await queryClient.cancelQueries();
      },
    );

    it.each(QUERIES)(
      'com a consulta %s já carregada, uma busca nova dela que falha não vira erro enquanto a outra carrega',
      async (loaded) => {
        const other = loaded === 'detail' ? 'report' : 'detail';
        const key = loaded === 'detail' ? DETAIL_KEY : REPORT_KEY;
        const { user, queryClient, setDetail, setReport } = open(
          only(other, () => failure(500, 'INTERNAL_ERROR')),
        );
        await alertBox();
        const retry = screen.getByRole('button', { name: RETRY });
        await waitFor(() => expect(retry).toBeEnabled());
        const setLoaded = loaded === 'detail' ? setDetail : setReport;
        const setOther = loaded === 'detail' ? setReport : setDetail;
        setLoaded(() => failure(500, 'INTERNAL_ERROR'));
        setOther(never);

        await user.click(retry);
        await waitFor(() => {
          const state = queryClient.getQueryState(key);
          expect(state?.status).toBe('error');
          expect(state?.data).toBeDefined();
        });

        expect(screen.getByText('Carregando…')).toBeVisible();
        expect(screen.queryByRole('alert')).toBeNull();
        await queryClient.cancelQueries();
      },
    );

    it.each(QUERIES)(
      'mostra "Carregando…" enquanto só a consulta %s não respondeu',
      async (query) => {
        const { queryClient, detailRequests, reportRequests } = open(
          only(query, never),
        );
        // Antes disso, o "Carregando…" na tela é o da sessão (RequireAuth).
        await waitFor(() => {
          expect(detailRequests).toHaveLength(1);
          expect(reportRequests).toHaveLength(1);
        });

        const loading = await byText('Carregando…');

        expect(loading).toHaveAttribute('role', 'status');
        expect(screen.queryByRole('region')).toBeNull();
        await queryClient.cancelQueries();
      },
    );
  });

  it('ao sair da tela, o agendamento e o laudo não ficam em memória', async () => {
    const { router, queryClient } = open();
    await ready();
    expect(queryClient.getQueryData(DETAIL_KEY)).toBeDefined();
    expect(queryClient.getQueryData(REPORT_KEY)).toBeDefined();

    await act(() => router.navigate('/'));

    await waitFor(() => {
      expect(queryClient.getQueryState(DETAIL_KEY)).toBeUndefined();
      expect(queryClient.getQueryState(REPORT_KEY)).toBeUndefined();
    });
  });

  describe('busca nova com o laudo na tela', () => {
    it('uma que dá certo mostra o dado novo', async () => {
      const { setReport } = open();
      await ready();
      setReport(() => inspectionReport({ conclusion: 'Parecer atualizado.' }));

      reconnect();

      await byText('Parecer atualizado.');
    });

    describe.each(QUERIES)('na consulta %s', (query) => {
      const KEY = query === 'detail' ? DETAIL_KEY : REPORT_KEY;

      it.each([
        ['500', () => failure(500, 'INTERNAL_ERROR')],
        ['429', () => failure(429, 'TOO_MANY_REQUESTS')],
        ['falha de rede', () => HttpResponse.error()],
      ] as const)('uma %s não tira o laudo', async (_, respond) => {
        const { queryClient, setDetail, setReport } = open();
        await ready();
        (query === 'detail' ? setDetail : setReport)(respond);

        reconnect();
        await waitFor(() =>
          expect(queryClient.getQueryState(KEY)?.status).toBe('error'),
        );

        expect(screen.getByText(CONCLUSION)).toBeVisible();
        expect(screen.queryByRole('alert')).toBeNull();
      });

      it('um 404 tira o laudo, mesmo com o dado antigo', async () => {
        const { setDetail, setReport } = open();
        await ready();
        (query === 'detail' ? setDetail : setReport)(() =>
          failure(404, 'APPOINTMENT_NOT_FOUND'),
        );

        reconnect();

        await byText(NOT_FOUND);
        expect(screen.queryByText(CONCLUSION)).toBeNull();
      });
    });

    it('um REPORT_NOT_FOUND tira o laudo', async () => {
      const { setReport } = open();
      await ready();
      setReport(() => failure(404, 'REPORT_NOT_FOUND'));

      reconnect();

      await byText(NO_REPORT);
      expect(screen.queryByText(CONCLUSION)).toBeNull();
    });
  });
});
