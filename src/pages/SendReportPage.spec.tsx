import { onlineManager } from '@tanstack/react-query';
import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { delay, http, HttpResponse } from 'msw';
import { NETWORK_MESSAGE, SERVER_MESSAGE } from '../api/commonMessages';
import { clearSession, hasSession, openSession } from '../test/session';
import { loginPathFrom } from '../features/auth/safeRedirect';
import type { AnyAppointment } from '../features/reports/reportAccess';
import { sendReportPath } from '../features/reports/reportPaths';
import {
  API_URL,
  appointmentsPage,
  buyerAppointment,
  errorBody,
  inspectorAppointment,
  JOAO,
  MARIA,
  respondAppointments,
  respondMe,
  sellerAppointment,
  type ErrorResponse,
  type InspectorAppointment,
} from '../test/api';
import { renderApp } from '../test/renderApp';
import { server } from '../test/server';

const ID = '2c9b7d31-4a5e-4c8f-8b12-9e0a6d5f3c74';
const PATH = sendReportPath(ID);
const TAB_PATH = '/agendamentos?visao=avaliador';
const QUERY_KEY = ['appointments', 'detail', ID];
// Terça 15/01 às 14:00 em São Paulo.
const STARTS_AT = '2030-01-15T17:00:00.000Z';
// Três horas depois do início.
const NOW = '2030-01-15T20:00:00.000Z';

const TITLE = 'Laudo da avaliação';
const BACK = 'Voltar para Pedidos para avaliar';
const SEND = 'Enviar laudo';
const SENDING = 'Enviando…';
const REVIEW = 'Não, revisar';
const YES = 'Sim, enviar';
const QUESTION =
  'Quer mesmo enviar o laudo? Depois de enviado, ele não pode ser alterado.';
const WARNING = 'Depois de enviado, o laudo não pode ser alterado.';
const NOT_FOUND = 'Não encontramos esta avaliação.';
const NOT_INSPECTOR = 'Só o avaliador pode enviar o laudo.';
const ALREADY_SENT = 'O laudo desta avaliação já foi enviado.';
const CANNOT = 'Esta avaliação não pode receber laudo.';
const TOO_EARLY_PAGE = 'O laudo pode ser enviado a partir de 15/01 às 14:00.';
const SENT_NOTICE = 'Laudo enviado. A avaliação foi concluída.';
const RESULT_REQUIRED = 'Escolha OK, Atenção ou Problema.';
const NOTE_REQUIRED = 'Conte o que você viu neste item.';
const NOTE_TOO_LONG = 'A observação pode ter até 500 caracteres.';
const CONCLUSION_SIZE = 'O parecer precisa ter de 20 a 2000 caracteres.';
const CHANGED = 'Esta avaliação mudou. Confira e tente de novo.';
const UNCHECKED =
  'Esta avaliação mudou, e não conseguimos conferir a situação dela. Tente de novo.';
const TOO_EARLY_SEND =
  'O laudo só pode ser enviado a partir do horário da avaliação.';
const CONFLICT = 'Não foi possível enviar agora. Tente de novo em instantes.';
const GENERIC =
  'Não foi possível enviar o laudo. Confira os campos e tente de novo.';
const CONCLUSION = 'Carro em bom estado geral, sem pendências.';
const ITEMS = [
  'Motor',
  'Lataria e pintura',
  'Suspensão e freios',
  'Documentos',
] as const;

function accepted(
  overrides: Partial<InspectorAppointment> = {},
): InspectorAppointment {
  return inspectorAppointment({
    id: ID,
    status: 'ACCEPTED',
    startsAt: STARTS_AT,
    endsAt: '2030-01-15T18:00:00.000Z',
    expiresAt: null,
    availableActions: ['CANCEL', 'COMPLETE_WITH_REPORT'],
    ...overrides,
  });
}

function completed(): InspectorAppointment {
  return accepted({ status: 'COMPLETED', availableActions: [] });
}

function failure(status: number, code: string) {
  return HttpResponse.json(
    { ...errorBody(status, 'INTERNAL_ERROR', 'Texto do back'), code },
    { status },
  );
}

type Answer = AnyAppointment | Response;
type Respond = () => Answer | Promise<Answer>;

interface ReportRequest {
  id: string;
  body: unknown;
  authorization: string | null;
}

interface Options {
  path?: string;
  account?: typeof JOAO | typeof MARIA;
  detail?: Respond;
  report?: (request: ReportRequest) => Answer | Promise<Answer>;
  /** O instante em que a tela abre; o padrão é depois do início. */
  now?: string;
}

/** A tela aberta com o servidor simulado; `setDetail` troca o GET seguinte. */
function open({
  path = PATH,
  account = JOAO,
  detail = () => accepted(),
  report = () => completed(),
  now = NOW,
}: Options = {}) {
  vi.setSystemTime(new Date(now));
  openSession(account);
  let answerDetail = detail;
  const detailRequests: { id: string; authorization: string | null }[] = [];
  const reportRequests: ReportRequest[] = [];
  const readHandler = http.get<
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
      : HttpResponse.json(result, { headers: { 'Cache-Control': 'no-store' } });
  });
  const sendHandler = http.post<
    { id: string },
    never,
    AnyAppointment | ErrorResponse
  >(`${API_URL}/appointments/:id/report`, async ({ params, request }) => {
    const received: ReportRequest = {
      id: params.id,
      body: await request.json(),
      authorization: request.headers.get('Authorization'),
    };
    reportRequests.push(received);
    const result = await report(received);
    return result instanceof Response ? result : HttpResponse.json(result);
  });
  const list = respondAppointments(appointmentsPage([completed()]));
  server.use(
    respondMe(account.user).handler,
    readHandler,
    sendHandler,
    list.handler,
  );
  return {
    ...renderApp(path),
    detailRequests,
    reportRequests,
    setDetail: (next: Respond) => {
      answerDetail = next;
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
const button = (name: string) =>
  present(() => screen.queryByRole('button', { name }));
const alertBox = () => present(() => screen.queryByRole('alert'));
/** O formulário está na tela. */
const ready = () => button(SEND);
const group = (name: string) => within(screen.getByRole('group', { name }));
const note = (item: string) =>
  group(item).getByRole('textbox', { name: 'Observação' });
const conclusion = () => screen.getByRole('textbox', { name: 'Parecer geral' });

type User = ReturnType<typeof renderApp>['user'];

async function choose(user: User, item: string, result: string) {
  await user.click(group(item).getByRole('button', { name: result }));
}

async function write(user: User, field: HTMLElement, text: string) {
  await user.click(field);
  await user.paste(text);
}

/** Os quatro itens em OK e o parecer preenchido. */
async function fillValid(user: User) {
  await ready();
  for (const item of ITEMS) await choose(user, item, 'OK');
  await write(user, conclusion(), CONCLUSION);
}

async function ask(user: User) {
  await user.click(await ready());
}

async function confirm(user: User) {
  await user.click(await button(YES));
}

/** Derruba e devolve a rede: a consulta do agendamento busca de novo. */
function reconnect() {
  onTestFinished(() => onlineManager.setOnline(true));
  act(() => onlineManager.setOnline(false));
  act(() => onlineManager.setOnline(true));
}

/** Uma resposta que só chega quando o teste quiser. */
function deferred() {
  let release: () => void = () => {};
  const promise = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { promise, release };
}

describe('tela Enviar laudo', () => {
  beforeEach(() => {
    clearSession();
    // Só o Date é falso: os timers do MSW e do waitFor seguem reais.
    vi.useFakeTimers({ toFake: ['Date'] });
  });

  afterEach(() => {
    vi.useRealTimers();
    clearSession();
  });

  describe('decisão da tela', () => {
    it('com um id que não é uuid, diz que não encontrou, sem pedir nada', async () => {
      const { detailRequests } = open({
        path: '/agendamentos/abc/enviar-laudo',
      });

      await byText(NOT_FOUND);

      expect(detailRequests).toHaveLength(0);
    });

    it('com 404 APPOINTMENT_NOT_FOUND, diz que não encontrou', async () => {
      open({ detail: () => failure(404, 'APPOINTMENT_NOT_FOUND') });

      await byText(NOT_FOUND);
    });

    it('com 400 INVALID_ID, diz que não encontrou', async () => {
      open({ detail: () => failure(400, 'INVALID_ID') });

      await byText(NOT_FOUND);
    });

    it('com 404 de um code desconhecido, diz que não encontrou', async () => {
      open({ detail: () => failure(404, 'CODE_NOVO') });

      await byText(NOT_FOUND);
    });

    it('o comprador que abre o link direto não vê o formulário', async () => {
      open({
        account: MARIA,
        detail: () =>
          buyerAppointment({
            id: ID,
            status: 'ACCEPTED',
            availableActions: ['CANCEL'],
          }),
      });

      await byText(NOT_INSPECTOR);

      expect(screen.queryByRole('button', { name: SEND })).toBeNull();
      expect(screen.queryByRole('textbox')).toBeNull();
    });

    it('o vendedor que abre o link direto não vê o formulário', async () => {
      open({
        account: MARIA,
        detail: () => sellerAppointment({ id: ID, status: 'ACCEPTED' }),
      });

      await byText(NOT_INSPECTOR);

      expect(screen.queryByRole('textbox')).toBeNull();
    });

    it('sem a ação e com a avaliação concluída, diz que o laudo já foi enviado', async () => {
      open({ detail: () => completed() });

      await byText(ALREADY_SENT);

      expect(screen.queryByRole('textbox')).toBeNull();
    });

    it('com o laudo já enviado, tem o link "Ver laudo" abaixo da frase, fora do parágrafo', async () => {
      open({ detail: () => completed() });
      const sentence = await byText(ALREADY_SENT);

      const link = await present(() =>
        screen.queryByRole('link', { name: 'Ver laudo' }),
      );

      expect(link).toHaveAttribute('href', `/agendamentos/${ID}/laudo`);
      expect(link).toHaveClass('border-line', 'h-11');
      expect(link.closest('p')).toBeNull();
      expect(
        sentence.compareDocumentPosition(link) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });

    it('quando o aviso de já enviado toma o lugar do formulário, o foco vai para a frase, com o link abaixo', async () => {
      const { setDetail } = open();
      await ready();
      setDetail(() => completed());

      reconnect();

      const sentence = await byText(ALREADY_SENT);
      await waitFor(() => expect(sentence).toHaveFocus());
      expect(screen.queryByRole('link', { name: 'Ver laudo' })).not.toBeNull();
    });

    it('a avaliação que não pode receber laudo não tem o link "Ver laudo"', async () => {
      open({
        detail: () => accepted({ status: 'CANCELLED', availableActions: [] }),
      });

      await byText(CANNOT);

      expect(screen.queryByRole('link', { name: 'Ver laudo' })).toBeNull();
    });

    it('sem a ação em outro status, diz que a avaliação não pode receber laudo', async () => {
      open({
        detail: () => accepted({ status: 'CANCELLED', availableActions: [] }),
      });

      await byText(CANNOT);
    });

    it('antes do horário, mostra quando dá para enviar, sem formulário', async () => {
      open({ now: '2030-01-15T16:59:59.999Z' });

      await byText(TOO_EARLY_PAGE);

      expect(screen.queryByRole('textbox')).toBeNull();
      expect(screen.queryByRole('button', { name: SEND })).toBeNull();
    });

    it('no instante exato do horário, abre o formulário', async () => {
      open({ now: STARTS_AT });

      await ready();

      expect(conclusion()).toBeVisible();
    });

    it('mostra "Carregando…" enquanto a resposta não vem', async () => {
      const { queryClient, detailRequests } = open({
        detail: async () => {
          await delay('infinite');
          return accepted();
        },
      });
      // Antes disso, o "Carregando…" na tela é o da sessão (RequireAuth).
      await waitFor(() => expect(detailRequests).toHaveLength(1));

      const loading = await byText('Carregando…');

      expect(loading).toHaveAttribute('role', 'status');
      await queryClient.cancelQueries();
    });

    it('num erro do servidor sem dados, mostra o alerta, e "Tentar de novo" busca outra vez', async () => {
      let failed = false;
      const { user } = open({
        detail: () => {
          if (failed) return accepted();
          failed = true;
          return failure(500, 'INTERNAL_ERROR');
        },
      });

      expect(await alertBox()).toHaveTextContent(SERVER_MESSAGE);
      await user.click(await button('Tentar de novo'));

      await ready();
    });

    it('numa falha de rede sem dados, mostra a mensagem de falta de conexão', async () => {
      open({ detail: () => HttpResponse.error() });

      expect(await alertBox()).toHaveTextContent(NETWORK_MESSAGE);
    });

    it('mostra o título e o link de volta para a aba Pedidos para avaliar', async () => {
      open();
      await ready();

      expect(
        screen.getByRole('heading', { level: 1, name: TITLE }),
      ).toBeVisible();
      expect(screen.getByRole('link', { name: BACK })).toHaveAttribute(
        'href',
        TAB_PATH,
      );
    });

    it('sem token, vai para o login com o from', async () => {
      const { currentPath } = renderApp(PATH);

      await waitFor(() => expect(currentPath()).toBe(loginPathFrom(PATH)));
    });
  });

  describe('busca nova com o formulário aberto', () => {
    it('uma falha do servidor não o desmonta e mantém o texto', async () => {
      const { user, queryClient, setDetail } = open();
      await ready();
      await write(user, conclusion(), CONCLUSION);
      setDetail(() => failure(500, 'INTERNAL_ERROR'));

      reconnect();
      await waitFor(() =>
        expect(queryClient.getQueryState(QUERY_KEY)?.status).toBe('error'),
      );

      expect(conclusion()).toHaveValue(CONCLUSION);
      expect(screen.getByRole('button', { name: SEND })).toBeVisible();
    });

    it('uma falha de rede não o desmonta e mantém o texto', async () => {
      const { user, queryClient, setDetail } = open();
      await ready();
      await write(user, conclusion(), CONCLUSION);
      setDetail(() => HttpResponse.error());

      reconnect();
      await waitFor(() =>
        expect(queryClient.getQueryState(QUERY_KEY)?.status).toBe('error'),
      );

      expect(conclusion()).toHaveValue(CONCLUSION);
    });

    it('uma busca que dá certo não apaga o que foi digitado', async () => {
      const { user, detailRequests, setDetail } = open();
      await ready();
      await write(user, conclusion(), CONCLUSION);
      await write(user, note('Motor'), 'Ruído na partida');
      // Com o relógio parado o dataUpdatedAt não mudaria, e uma remontagem do
      // formulário passaria despercebida: a busca nova chega um minuto depois,
      // com outro comprador.
      vi.setSystemTime(new Date('2030-01-15T20:01:00.000Z'));
      setDetail(() =>
        accepted({ buyer: { ...accepted().buyer, name: 'Outro Comprador' } }),
      );

      reconnect();
      await waitFor(() => expect(detailRequests).toHaveLength(2));

      const card = within(
        await present(() =>
          screen.queryByRole('region', { name: 'Avaliação' }),
        ),
      );
      await waitFor(() =>
        expect(card.getByText('Outro Comprador')).toBeInTheDocument(),
      );
      expect(conclusion()).toHaveValue(CONCLUSION);
      expect(note('Motor')).toHaveValue('Ruído na partida');
    });

    it('um 404 numa busca nova troca o formulário, mesmo com o dado antigo', async () => {
      const { setDetail } = open();
      await ready();
      setDetail(() => failure(404, 'APPOINTMENT_NOT_FOUND'));

      reconnect();

      await byText(NOT_FOUND);
      expect(screen.queryByRole('textbox')).toBeNull();
    });

    it('se a busca nova traz a avaliação concluída, diz que o laudo já foi enviado', async () => {
      const { setDetail } = open();
      await ready();
      setDetail(() => completed());

      reconnect();

      await byText(ALREADY_SENT);
    });
  });

  describe('formulário', () => {
    it('tem um grupo por item, na ordem, sem nenhum resultado marcado', async () => {
      open();
      await ready();

      const groups = ITEMS.map((name) => screen.getByRole('group', { name }));

      groups.slice(1).forEach((current, index) => {
        const previous = groups[index]!;
        expect(
          previous.compareDocumentPosition(current) &
            Node.DOCUMENT_POSITION_FOLLOWING,
        ).toBeTruthy();
      });
      for (const item of ITEMS) {
        for (const result of ['OK', 'Atenção', 'Problema']) {
          expect(
            group(item).getByRole('button', { name: result }),
          ).toHaveAttribute('aria-pressed', 'false');
        }
      }
    });

    it('diz que a observação é opcional sem resultado e em OK', async () => {
      const { user } = open();
      await ready();

      expect(note('Motor')).toHaveAccessibleDescription('Opcional.');
      await choose(user, 'Motor', 'OK');
      expect(note('Motor')).toHaveAccessibleDescription('Opcional.');
    });

    it('diz que a observação é obrigatória em Atenção e em Problema', async () => {
      const { user } = open();
      await ready();
      const required = 'Obrigatória: conte o que você viu.';

      await choose(user, 'Motor', 'Atenção');
      expect(note('Motor')).toHaveAccessibleDescription(required);
      await choose(user, 'Motor', 'Problema');
      expect(note('Motor')).toHaveAccessibleDescription(required);
    });

    it('trocar o resultado mantém o texto da observação', async () => {
      const { user } = open();
      await ready();
      await choose(user, 'Motor', 'Atenção');
      await write(user, note('Motor'), 'Ruído na partida');

      await choose(user, 'Motor', 'Problema');

      expect(note('Motor')).toHaveValue('Ruído na partida');
    });

    it('explica o parecer geral', async () => {
      open();
      await ready();

      expect(conclusion()).toHaveAccessibleDescription(
        'Resumo da avaliação, de 20 a 2000 caracteres. O comprador e o vendedor também leem.',
      );
    });

    it('mostra o cartão Avaliação com o carro, o comprador, o vendedor e o horário', async () => {
      open();
      await ready();

      const card = within(screen.getByRole('region', { name: 'Avaliação' }));

      for (const label of ['Carro', 'Comprador', 'Vendedor', 'Quando']) {
        expect(card.getByText(label)).toBeVisible();
      }
      expect(card.getByText('Honda Civic EXL 2.0')).toBeVisible();
      expect(card.getByText('Maria Souza')).toBeVisible();
      expect(card.getByText('Carlos Vendedor')).toBeVisible();
      expect(card.getByText('Ter 15/01 · 14:00')).toBeVisible();
    });

    it('avisa que o laudo não pode ser alterado depois de enviado', async () => {
      open();
      await ready();

      expect(screen.getByText(WARNING)).toBeVisible();
    });

    it('não tem fotos nem a linha Onde', async () => {
      open();
      await ready();

      expect(screen.queryByText('Onde')).toBeNull();
      expect(screen.queryByText(/foto/i)).toBeNull();
    });
  });

  describe('validação', () => {
    it('com o formulário vazio, mostra os erros, foca o primeiro chip e não envia', async () => {
      const { user, reportRequests } = open();
      await ask(user);

      expect(await screen.findAllByText(RESULT_REQUIRED)).toHaveLength(4);
      expect(screen.getByText(CONCLUSION_SIZE)).toBeVisible();
      expect(group('Motor').getByRole('button', { name: 'OK' })).toHaveFocus();
      expect(screen.queryByText(QUESTION)).toBeNull();
      expect(reportRequests).toHaveLength(0);
    });

    it('leva o foco ao primeiro erro na ordem da tela: a observação do Motor vem antes do resultado do item seguinte', async () => {
      const { user } = open();
      await ready();
      await choose(user, 'Motor', 'Problema');
      await write(user, conclusion(), CONCLUSION);

      await ask(user);

      await waitFor(() => expect(note('Motor')).toHaveFocus());
    });

    it('leva o foco ao parecer quando só ele tem erro', async () => {
      const { user } = open();
      await ready();
      for (const item of ITEMS) await choose(user, item, 'OK');

      await ask(user);

      await waitFor(() => expect(conclusion()).toHaveFocus());
      expect(conclusion()).toHaveAccessibleDescription(CONCLUSION_SIZE);
    });

    it('tira o erro de um item quando ele é corrigido', async () => {
      const { user } = open();
      await ask(user);
      expect(await screen.findAllByText(RESULT_REQUIRED)).toHaveLength(4);

      await choose(user, 'Motor', 'OK');

      expect(screen.getAllByText(RESULT_REQUIRED)).toHaveLength(3);
    });

    it('pede a observação de um item em Atenção sem texto', async () => {
      const { user } = open();
      await ready();
      await choose(user, 'Motor', 'Atenção');

      await ask(user);

      expect(
        await within(screen.getByRole('group', { name: 'Motor' })).findByText(
          NOTE_REQUIRED,
        ),
      ).toBeVisible();
    });

    it('recusa uma observação de 501 caracteres', async () => {
      const { user } = open();
      await ready();
      await choose(user, 'Motor', 'Atenção');
      await write(user, note('Motor'), 'a'.repeat(501));

      await ask(user);

      expect(
        await within(screen.getByRole('group', { name: 'Motor' })).findByText(
          NOTE_TOO_LONG,
        ),
      ).toBeVisible();
    });

    it('recusa um parecer de 19 caracteres', async () => {
      const { user } = open();
      await fillValid(user);
      await user.clear(conclusion());
      await write(user, conclusion(), 'a'.repeat(19));

      await ask(user);

      expect(await screen.findByText(CONCLUSION_SIZE)).toBeVisible();
    });
  });

  describe('confirmação', () => {
    it('com tudo válido, "Enviar laudo" não envia: pergunta antes', async () => {
      const { user, reportRequests } = open();
      await fillValid(user);

      await ask(user);

      await byText(QUESTION);
      expect(reportRequests).toHaveLength(0);
    });

    it('põe o foco em "Não, revisar"', async () => {
      const { user } = open();
      await fillValid(user);

      await ask(user);

      expect(await button(REVIEW)).toHaveFocus();
    });

    it('liga os dois botões à pergunta por aria-describedby', async () => {
      const { user } = open();
      await fillValid(user);

      await ask(user);

      expect(await button(REVIEW)).toHaveAccessibleDescription(QUESTION);
      expect(await button(YES)).toHaveAccessibleDescription(QUESTION);
    });

    it('deixa os campos visíveis e desabilitados', async () => {
      const { user } = open();
      await fillValid(user);

      await ask(user);

      await button(YES);
      expect(conclusion()).toBeVisible();
      expect(conclusion()).toBeDisabled();
      expect(note('Motor')).toBeDisabled();
      expect(group('Motor').getByRole('button', { name: 'OK' })).toBeDisabled();
    });

    it('"Não, revisar" devolve o botão com o foco e mantém o que foi digitado', async () => {
      const { user } = open();
      await fillValid(user);
      await ask(user);

      await user.click(await button(REVIEW));

      expect(await button(SEND)).toHaveFocus();
      expect(conclusion()).toHaveValue(CONCLUSION);
      expect(conclusion()).toBeEnabled();
    });

    it('tira o botão "Enviar laudo" enquanto pergunta', async () => {
      const { user } = open();
      await fillValid(user);

      await ask(user);

      await byText(QUESTION);
      expect(screen.queryByRole('button', { name: SEND })).toBeNull();
    });
  });

  describe('envio', () => {
    it('manda o corpo com a ordem dos itens, os textos sem as pontas e o Authorization', async () => {
      const { user, reportRequests } = open();
      await ready();
      await choose(user, 'Motor', 'Atenção');
      await write(user, note('Motor'), '  Ruído na partida  ');
      for (const item of ITEMS.slice(1)) await choose(user, item, 'OK');
      await write(user, conclusion(), `  ${CONCLUSION}  `);
      await ask(user);

      await confirm(user);

      await waitFor(() => expect(reportRequests).toHaveLength(1));
      expect(reportRequests[0]).toEqual({
        id: ID,
        authorization: `Bearer ${JOAO.token}`,
        body: {
          items: [
            { item: 'ENGINE', result: 'ATTENTION', note: 'Ruído na partida' },
            { item: 'BODYWORK_PAINT', result: 'OK' },
            { item: 'SUSPENSION_BRAKES', result: 'OK' },
            { item: 'DOCUMENTS', result: 'OK' },
          ],
          conclusion: CONCLUSION,
        },
      });
    });

    it('dois cliques seguidos em "Sim, enviar" mandam um POST só', async () => {
      const held = deferred();
      const { user, reportRequests } = open({
        report: async () => {
          await held.promise;
          return completed();
        },
      });
      await fillValid(user);
      await ask(user);
      const yes = await button(YES);

      fireEvent.click(yes);
      fireEvent.click(yes);
      held.release();

      await waitFor(() => expect(reportRequests).toHaveLength(1));
    });

    it('mostra "Enviando…" no botão e deixa os campos desabilitados durante o envio', async () => {
      const held = deferred();
      const { user } = open({
        report: async () => {
          await held.promise;
          return completed();
        },
      });
      await fillValid(user);
      await ask(user);

      await confirm(user);

      const sending = await button(SENDING);
      expect(sending).toBeDisabled();
      expect(conclusion()).toBeDisabled();
      held.release();
    });

    it('no sucesso, vai para a aba Pedidos para avaliar com replace e o aviso focado', async () => {
      const { user, router, currentPath } = open();
      await fillValid(user);
      await ask(user);

      await confirm(user);

      await waitFor(() => expect(currentPath()).toBe(TAB_PATH));
      expect(router.state.historyAction).toBe('REPLACE');
      const notice = await present(() => screen.queryByText(SENT_NOTICE));
      expect(notice).toHaveAttribute('role', 'status');
      expect(notice).toHaveFocus();
    });

    it('no sucesso, invalida o prefixo das listas do avaliador', async () => {
      const { user, queryClient } = open();
      const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
      await fillValid(user);
      await ask(user);

      await confirm(user);

      await waitFor(() =>
        expect(invalidate).toHaveBeenCalledWith(
          expect.objectContaining({ queryKey: ['appointments', 'INSPECTOR'] }),
        ),
      );
    });

    it('no sucesso, não busca o agendamento de novo', async () => {
      const { user, currentPath, detailRequests } = open();
      await fillValid(user);
      await ask(user);

      await confirm(user);

      await waitFor(() => expect(currentPath()).toBe(TAB_PATH));
      expect(detailRequests).toHaveLength(1);
    });

    it('quem sai da tela durante o envio não é levado para a aba, mas a lista é invalidada', async () => {
      const held = deferred();
      const { user, router, queryClient, currentPath, reportRequests } = open({
        report: async () => {
          await held.promise;
          return completed();
        },
      });
      const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
      await fillValid(user);
      await ask(user);
      await confirm(user);
      await waitFor(() => expect(reportRequests).toHaveLength(1));

      await act(() => router.navigate('/'));
      held.release();

      await waitFor(() =>
        expect(invalidate).toHaveBeenCalledWith(
          expect.objectContaining({ queryKey: ['appointments', 'INSPECTOR'] }),
        ),
      );
      expect(currentPath()).toBe('/');
    });
  });

  describe('erros do envio', () => {
    /** Abre, preenche, e envia; devolve o que o teste precisa depois. */
    async function sendWith(options: Options) {
      const page = open(options);
      await fillValid(page.user);
      await ask(page.user);
      await confirm(page.user);
      return page;
    }

    it('com INVALID_STATE, busca o agendamento de novo antes da mensagem', async () => {
      const { detailRequests } = await sendWith({
        report: () => failure(409, 'INVALID_STATE'),
      });

      expect(await alertBox()).toHaveTextContent(CHANGED);
      expect(detailRequests).toHaveLength(2);
    });

    it('com STATE_CHANGED, busca o agendamento de novo antes da mensagem', async () => {
      const { detailRequests } = await sendWith({
        report: () => failure(409, 'STATE_CHANGED'),
      });

      expect(await alertBox()).toHaveTextContent(CHANGED);
      expect(detailRequests).toHaveLength(2);
    });

    it('com APPOINTMENT_NOT_FOUND, busca de novo e mostra que não encontrou', async () => {
      let calls = 0;
      await sendWith({
        detail: () => {
          calls += 1;
          return calls === 1
            ? accepted()
            : failure(404, 'APPOINTMENT_NOT_FOUND');
        },
        report: () => failure(404, 'APPOINTMENT_NOT_FOUND'),
      });

      await byText(NOT_FOUND);
    });

    it('com INVALID_STATE e a busca trazendo o laudo já gravado, mostra que já foi enviado', async () => {
      let calls = 0;
      await sendWith({
        detail: () => {
          calls += 1;
          return calls === 1 ? accepted() : completed();
        },
        report: () => failure(409, 'INVALID_STATE'),
      });

      await byText(ALREADY_SENT);
      expect(screen.queryByRole('alert')).toBeNull();
    });

    it('com INVALID_STATE e a busca trazendo o laudo já gravado, leva o foco ao aviso', async () => {
      let calls = 0;
      await sendWith({
        detail: () => {
          calls += 1;
          return calls === 1 ? accepted() : completed();
        },
        report: () => failure(409, 'INVALID_STATE'),
      });

      const notice = await byText(ALREADY_SENT);
      await waitFor(() => expect(notice).toHaveFocus());
    });

    it('se a busca depois do erro falha no servidor, diz que não conseguiu conferir', async () => {
      let calls = 0;
      await sendWith({
        detail: () => {
          calls += 1;
          return calls === 1 ? accepted() : failure(500, 'INTERNAL_ERROR');
        },
        report: () => failure(409, 'INVALID_STATE'),
      });

      expect(await alertBox()).toHaveTextContent(UNCHECKED);
    });

    it('se a busca depois do erro falha por rede, diz que não conseguiu conferir', async () => {
      let calls = 0;
      await sendWith({
        detail: () => {
          calls += 1;
          return calls === 1 ? accepted() : HttpResponse.error();
        },
        report: () => failure(409, 'INVALID_STATE'),
      });

      expect(await alertBox()).toHaveTextContent(UNCHECKED);
    });

    it('com REPORT_TOO_EARLY, mostra a mensagem do horário, sem buscar de novo', async () => {
      const { detailRequests } = await sendWith({
        report: () => failure(409, 'REPORT_TOO_EARLY'),
      });

      expect(await alertBox()).toHaveTextContent(TOO_EARLY_SEND);
      expect(detailRequests).toHaveLength(1);
    });

    it('com TRANSACTION_CONFLICT, pede para tentar em instantes', async () => {
      await sendWith({ report: () => failure(409, 'TRANSACTION_CONFLICT') });

      expect(await alertBox()).toHaveTextContent(CONFLICT);
    });

    it('numa falha de rede, mostra a mensagem de falta de conexão', async () => {
      await sendWith({ report: () => HttpResponse.error() });

      expect(await alertBox()).toHaveTextContent(NETWORK_MESSAGE);
    });

    it('com 400 VALIDATION_FAILED, mostra a frase genérica', async () => {
      await sendWith({ report: () => failure(400, 'VALIDATION_FAILED') });

      expect(await alertBox()).toHaveTextContent(GENERIC);
    });

    it('mostra o erro com o foco, fecha a confirmação, libera os campos e mantém o texto', async () => {
      await sendWith({ report: () => failure(409, 'REPORT_TOO_EARLY') });

      const alert = await alertBox();

      expect(alert).toHaveFocus();
      expect(screen.queryByText(QUESTION)).toBeNull();
      expect(conclusion()).toBeEnabled();
      expect(conclusion()).toHaveValue(CONCLUSION);
      expect(screen.getByRole('button', { name: SEND })).toBeVisible();
    });

    it('depois de um erro, dá para enviar de novo', async () => {
      let calls = 0;
      const { user, reportRequests } = await sendWith({
        report: () => {
          calls += 1;
          return calls === 1 ? failure(409, 'REPORT_TOO_EARLY') : completed();
        },
      });
      await alertBox();

      await ask(user);
      await confirm(user);

      await waitFor(() => expect(reportRequests).toHaveLength(2));
    });
  });

  describe('fluxos completos', () => {
    it('laudo gravado com a resposta perdida: a nova tentativa dá INVALID_STATE e a busca mostra que já foi enviado', async () => {
      let sends = 0;
      let reads = 0;
      const { user } = open({
        detail: () => {
          reads += 1;
          return reads === 1 ? accepted() : completed();
        },
        report: () => {
          sends += 1;
          return sends === 1
            ? HttpResponse.error()
            : failure(409, 'INVALID_STATE');
        },
      });
      await fillValid(user);
      await ask(user);
      await confirm(user);
      expect(await alertBox()).toHaveTextContent(NETWORK_MESSAGE);

      await ask(user);
      await confirm(user);

      await byText(ALREADY_SENT);
    });

    it('com 401 no envio, derruba a sessão e vai para o login', async () => {
      const { user, currentPath } = open({
        report: () => failure(401, 'UNAUTHENTICATED'),
      });
      await fillValid(user);
      await ask(user);

      await confirm(user);

      await waitFor(() => expect(currentPath()).toBe(loginPathFrom(PATH)));
      expect(hasSession()).toBe(false);
    });
  });
});
