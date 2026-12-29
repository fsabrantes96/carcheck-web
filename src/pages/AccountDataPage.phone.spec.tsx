import { onlineManager } from '@tanstack/react-query';
import { act, screen, waitFor, within } from '@testing-library/react';
import { delay, HttpResponse } from 'msw';
import {
  NETWORK_MESSAGE,
  SERVER_MESSAGE,
  TOO_MANY_ATTEMPTS_MESSAGE,
} from '../api/commonMessages';
import { loginPathFrom } from '../features/auth/safeRedirect';
import {
  errorBody,
  JOAO,
  MARIA,
  meBySession,
  respondConfirmPhone,
  respondPersonalData,
  respondPhone,
  respondRequestPhoneCode,
  respondSavePersonalData,
  type CurrentUser,
} from '../test/api';
import { renderApp } from '../test/renderApp';
import { server } from '../test/server';
import { serverSession } from '../test/serverSession';
import { clearSession, openSession } from '../test/session';

const PATH = '/meus-dados';
const CARD = 'Celular';
const OTHER_CARD = 'CPF e nascimento';
const PHONE = 'Celular com DDD';
const CODE = 'Código de 6 números';
const SEND = 'Enviar código';
const SENDING = 'Enviando…';
const CONFIRM = 'Confirmar';
const CONFIRMING = 'Confirmando…';
const RESEND = 'Enviar outro código';
const CHANGE_NUMBER = 'Mudar o número';
const SWAP = 'Trocar celular';
const CANCEL = 'Cancelar';
const RETRY = 'Tentar de novo';
const CONFIRMED_BADGE = 'Confirmado';
const CONFIRMED = 'Celular confirmado.';
const RESENT = 'Enviamos outro código. O anterior não vale mais.';
const ALREADY_CONFIRMED = 'Este celular já está confirmado na sua conta.';
const KEEPS_CURRENT =
  'O número atual continua valendo até você confirmar o novo.';
const CODE_SENT =
  'Enviamos um código por SMS para (15) 99999-1234. Ele vale por 10 minutos.';
const LOAD_ERROR = 'Não foi possível carregar seu celular. Tente de novo.';
const OTHER_LOAD_ERROR = 'Não foi possível carregar seus dados. Tente de novo.';
const INVALID_PHONE = 'Informe um celular com DDD (ex.: (15) 99999-1234).';
const INVALID_CODE = 'Digite os 6 números do código.';
const WRONG_CODE = 'Código errado. Confira e tente de novo.';
const EXPIRED_CODE = 'Este código não vale mais. Peça outro.';
const PHONE_TAKEN = 'Este celular já está em uso em outra conta.';
const CONFLICT = 'Não foi possível concluir agora. Tente de novo em instantes.';
const TOO_SOON =
  'Você acabou de pedir um código. Espere um minuto e tente de novo.';
const DAILY_LIMIT = 'Você já pediu códigos demais. Tente de novo mais tarde.';
const SMS_FAILED =
  'Não foi possível enviar o SMS agora. Tente de novo em instantes.';
const SEND_GENERIC = 'Não foi possível enviar o código. Tente de novo.';
const CONFIRM_GENERIC = 'Não foi possível confirmar o celular. Tente de novo.';
const REFUSED =
  'Confirme o seu e-mail para continuar. Veja o aviso no topo da página.';
const NOTICE_TITLE = 'Confirme o seu e-mail';

const TYPED = '(15) 99999-1234';
const DIGITS = '15999991234';
const MASKED = '(15) *****-1234';
const OLD_MASKED = '(11) *****-4321';
const SMS_CODE = '482915';

interface Options {
  user?: CurrentUser;
  load?: Parameters<typeof respondPhone>[0];
  personal?: Parameters<typeof respondPersonalData>[0];
  request?: Parameters<typeof respondRequestPhoneCode>[0];
  confirm?: Parameters<typeof respondConfirmPhone>[0];
  save?: Parameters<typeof respondSavePersonalData>[0];
}

function open({
  user: account = MARIA.user,
  load,
  personal,
  request,
  confirm,
  save,
}: Options = {}) {
  openSession({ user: account });
  const read = respondPhone(load);
  const data = respondPersonalData(personal);
  const code = respondRequestPhoneCode(request);
  const check = respondConfirmPhone(confirm);
  const post = respondSavePersonalData(save);
  server.use(
    meBySession(),
    read.handler,
    data.handler,
    code.handler,
    check.handler,
    post.handler,
  );
  return { ...renderApp(PATH), read, data, code, check, post };
}

/** Espera o elemento aparecer, falhando por asserção quando ele não vem. */
async function present(query: () => HTMLElement | null): Promise<HTMLElement> {
  await waitFor(() => {
    expect(query()).not.toBeNull();
    expect(query()).toBeInTheDocument();
  });
  return query()!;
}

const card = (name = CARD) =>
  present(() => screen.queryByRole('region', { name }));

async function inCard(name = CARD) {
  return within(await card(name));
}

async function button(name: string) {
  const scope = await inCard();
  return present(() => scope.queryByRole('button', { name }));
}

async function textbox(name: string) {
  const scope = await inCard();
  return present(() => scope.queryByRole('textbox', { name }));
}

async function byText(text: string) {
  const scope = await inCard();
  return present(() => scope.queryByText(text));
}

async function withRole(role: 'alert' | 'status', text: string) {
  return present(
    () =>
      screen
        .queryAllByRole(role)
        .find((element) => element.textContent === text) ?? null,
  );
}

type User = ReturnType<typeof renderApp>['user'];

async function fill(user: User, field: string, text: string) {
  const input = await textbox(field);
  await user.clear(input);
  await user.click(input);
  if (text !== '') await user.paste(text);
}

/** Pede o código para o número e espera a parte do código. */
async function askCode(user: User, phone = TYPED) {
  await fill(user, PHONE, phone);
  await user.click(await button(SEND));
  await textbox(CODE);
}

async function confirmCode(user: User, code = SMS_CODE) {
  await fill(user, CODE, code);
  await user.click(await button(CONFIRM));
}

function failure(status: number, code: string) {
  return HttpResponse.json(
    { ...errorBody(status, 'INTERNAL_ERROR', 'texto do back'), code },
    { status },
  );
}

/** Cai e volta a rede, o que faz as queries ativas buscarem de novo. */
function refetchByReconnect() {
  onTestFinished(() => onlineManager.setOnline(true));
  act(() => onlineManager.setOnline(false));
  act(() => onlineManager.setOnline(true));
}

function submitTwice(name: string) {
  const form = screen.getByRole<HTMLFormElement>('form', { name });
  act(() => {
    form.requestSubmit();
    form.requestSubmit();
  });
}

/** Um pedido ou uma confirmação que só responde quando o teste quiser. */
async function never(): Promise<Response> {
  await delay('infinite');
  return HttpResponse.error();
}

describe('tela Meus dados: celular', () => {
  beforeEach(() => {
    clearSession();
  });

  describe('consultas', () => {
    it('mostra o carregamento até o celular chegar', async () => {
      const { queryClient } = open({
        load: async () => {
          await delay('infinite');
          return { phoneMasked: null };
        },
      });

      const scope = await inCard();
      await present(() => scope.queryByText('Carregando…'));
      await queryClient.cancelQueries();
    });

    it('com a busca do celular falhando, a outra parte funciona e "Tentar de novo" busca outra vez', async () => {
      let fail = true;
      const { user } = open({
        load: () =>
          fail ? failure(500, 'INTERNAL_ERROR') : { phoneMasked: null },
      });
      await withRole('alert', LOAD_ERROR);
      const other = await inCard(OTHER_CARD);
      await present(() => other.queryByRole('textbox', { name: 'CPF' }));

      fail = false;
      await user.click(await button(RETRY));

      await textbox(PHONE);
    });

    it('com a busca do CPF falhando, a parte do celular funciona', async () => {
      open({ personal: () => failure(500, 'INTERNAL_ERROR') });

      await withRole('alert', OTHER_LOAD_ERROR);

      await textbox(PHONE);
    });

    it.each([
      ['falha', () => failure(500, 'INTERNAL_ERROR')],
      ['traz um celular', () => ({ phoneMasked: OLD_MASKED })],
    ])('uma busca nova que %s não apaga o digitado', async (_, second) => {
      let calls = 0;
      const { user, read } = open({
        load: () => {
          calls += 1;
          return calls === 1 ? { phoneMasked: null } : second();
        },
      });
      await fill(user, PHONE, TYPED);

      refetchByReconnect();
      await waitFor(() => expect(read.calls()).toBe(2));
      await act(() => delay(20));

      expect(await textbox(PHONE)).toHaveValue(TYPED);
    });
    it('apagar o campo depois de uma busca que trouxe um celular mantém o formulário', async () => {
      let calls = 0;
      const { user, read } = open({
        load: () => {
          calls += 1;
          return { phoneMasked: calls === 1 ? null : OLD_MASKED };
        },
      });
      await fill(user, PHONE, TYPED);
      refetchByReconnect();
      await waitFor(() => expect(read.calls()).toBe(2));
      await byText(KEEPS_CURRENT);

      await user.clear(await textbox(PHONE));

      expect(await textbox(PHONE)).toHaveValue('');
    });
  });

  describe('número', () => {
    it('pede o celular com teclado de telefone e a ajuda', async () => {
      open();

      const input = await textbox(PHONE);

      expect(input).toHaveAttribute('type', 'tel');
      expect(input).toHaveAttribute('autocomplete', 'tel-national');
      expect(input).toHaveAccessibleDescription('Ex.: (15) 99999-1234');
    });

    it.each([
      '15999991234',
      '(15) 99999-1234',
      '15 99999 1234',
      '+55 15 99999-1234',
      '+55(15)99999-1234',
      '  15999991234  ',
    ])('aceita "%s" e envia só o DDD e o número', async (typed) => {
      const { user, code } = open();

      await askCode(user, typed);

      expect(code.requests).toEqual([{ phone: DIGITS }]);
    });

    it.each([
      ['vazio', ''],
      ['sem DDD', '99999-1234'],
      ['com 10 dígitos', '1599991234'],
      ['com 12 dígitos', '159999912345'],
      ['sem o 9 no começo do número', '(15) 89999-1234'],
      ['com 55 sem o +', '55 15 99999-1234'],
      ['com outro país', '+1 15 99999-1234'],
      ['com letra', '15 9999a-1234'],
      ['com ponto', '15.99999.1234'],
    ])('recusa o celular %s', async (_, typed) => {
      const { user, code } = open();
      await fill(user, PHONE, typed);

      await user.click(await button(SEND));

      await byText(INVALID_PHONE);
      await waitFor(async () => expect(await textbox(PHONE)).toHaveFocus());
      expect(code.requests).toHaveLength(0);
    });

    it('mudar o campo tira o erro', async () => {
      const { user } = open();
      await user.click(await button(SEND));
      await byText(INVALID_PHONE);

      await user.type(await textbox(PHONE), '1');

      expect((await inCard()).queryByText(INVALID_PHONE)).toBeNull();
    });

    it('no sucesso, abre a parte do código com o foco no campo', async () => {
      const { user } = open();

      await askCode(user);

      await byText(CODE_SENT);
      const input = await textbox(CODE);
      await waitFor(() => expect(input).toHaveFocus());
      expect(input).toHaveAttribute('inputmode', 'numeric');
      expect(input).toHaveAttribute('autocomplete', 'one-time-code');
    });

    it('mostra "Enviando…" com tudo desabilitado e envia um POST só', async () => {
      const { user, code, queryClient } = open({ request: never });
      await fill(user, PHONE, TYPED);

      submitTwice(CARD);

      expect(await button(SENDING)).toBeDisabled();
      expect(await textbox(PHONE)).toBeDisabled();
      await waitFor(() => expect(code.requests).toHaveLength(1));
      await act(() => delay(20));
      expect(code.requests).toHaveLength(1);
      await queryClient.cancelQueries();
    });

    it('um envio em andamento não desabilita a outra parte', async () => {
      const { user, queryClient } = open({ request: never });
      await fill(user, PHONE, TYPED);

      await user.click(await button(SEND));

      await button(SENDING);
      const other = await inCard(OTHER_CARD);
      expect(other.getByRole('textbox', { name: 'CPF' })).toBeEnabled();
      expect(other.getByRole('button', { name: 'Continuar' })).toBeEnabled();
      await queryClient.cancelQueries();
    });

    it('VALIDATION_FAILED mostra o erro no campo, com o foco', async () => {
      const { user } = open({
        request: () => failure(400, 'VALIDATION_FAILED'),
      });
      await fill(user, PHONE, TYPED);

      await user.click(await button(SEND));

      await byText(INVALID_PHONE);
      await waitFor(async () => expect(await textbox(PHONE)).toHaveFocus());
      expect(await textbox(PHONE)).toHaveValue(TYPED);
    });

    it.each([
      ['PHONE_CODE_TOO_SOON', 429, TOO_SOON],
      ['PHONE_CODE_DAILY_LIMIT', 429, DAILY_LIMIT],
      ['SMS_SEND_FAILED', 503, SMS_FAILED],
      ['TOO_MANY_REQUESTS', 429, TOO_MANY_ATTEMPTS_MESSAGE],
      ['INTERNAL_ERROR', 500, SERVER_MESSAGE],
      ['TRANSACTION_CONFLICT', 409, SEND_GENERIC],
      ['CODE_NOVO', 418, SEND_GENERIC],
    ])(
      '%s mostra a mensagem e fica no formulário',
      async (code, status, message) => {
        const { user } = open({ request: () => failure(status, code) });
        await fill(user, PHONE, TYPED);

        await user.click(await button(SEND));

        await withRole('alert', message);
        expect(await textbox(PHONE)).toHaveValue(TYPED);
      },
    );

    it('PHONE_ALREADY_CONFIRMED busca o celular e avisa', async () => {
      let confirmed = false;
      const { user, read } = open({
        load: () => ({ phoneMasked: confirmed ? MASKED : null }),
        request: () => {
          confirmed = true;
          return failure(409, 'PHONE_ALREADY_CONFIRMED');
        },
      });
      await fill(user, PHONE, TYPED);

      await user.click(await button(SEND));

      const notice = await withRole('status', ALREADY_CONFIRMED);
      await waitFor(() => expect(notice).toHaveFocus());
      await byText(MASKED);
      expect(read.calls()).toBe(2);
    });
  });

  describe('código', () => {
    it.each([
      ['vazio', ''],
      ['com 5 números', '48291'],
      ['com 7 números', '4829150'],
      ['com letra', '48291a'],
    ])('recusa o código %s sem enviar', async (_, typed) => {
      const { user, check } = open();
      await askCode(user);

      await confirmCode(user, typed);

      await byText(INVALID_CODE);
      await waitFor(async () => expect(await textbox(CODE)).toHaveFocus());
      expect(check.requests).toHaveLength(0);
    });

    it('"Confirmar" envia o código, sem os espaços das pontas', async () => {
      const { user, check } = open();
      await askCode(user);

      await confirmCode(user, ` ${SMS_CODE} `);

      await waitFor(() => expect(check.requests).toEqual([{ code: SMS_CODE }]));
    });

    it('no sucesso, mostra o celular confirmado com o aviso em foco, sem outra busca', async () => {
      const { user, read } = open();
      await askCode(user);

      await confirmCode(user);

      const notice = await withRole('status', CONFIRMED);
      await waitFor(() => expect(notice).toHaveFocus());
      await byText(MASKED);
      await byText(CONFIRMED_BADGE);
      await button(SWAP);
      expect((await inCard()).queryByRole('textbox')).toBeNull();
      expect(read.calls()).toBe(1);
    });

    it('mostra "Confirmando…" com tudo desabilitado e envia um POST só', async () => {
      const { user, check, code, queryClient } = open({ confirm: never });
      await askCode(user);
      await fill(user, CODE, SMS_CODE);

      submitTwice(CARD);

      expect(await button(CONFIRMING)).toBeDisabled();
      expect(await textbox(CODE)).toBeDisabled();
      expect(await button(RESEND)).toBeDisabled();
      expect(await button(CHANGE_NUMBER)).toBeDisabled();
      await waitFor(() => expect(check.requests).toHaveLength(1));
      await act(() => delay(20));
      expect(check.requests).toHaveLength(1);
      expect(code.requests).toHaveLength(1);
      await queryClient.cancelQueries();
    });

    it('PHONE_CODE_INVALID mostra o erro no campo, com o foco, e mudar o campo o tira', async () => {
      const { user } = open({
        confirm: () => failure(400, 'PHONE_CODE_INVALID'),
      });
      await askCode(user);

      await confirmCode(user);

      await byText(WRONG_CODE);
      await waitFor(async () => expect(await textbox(CODE)).toHaveFocus());
      await user.type(await textbox(CODE), '1');
      expect((await inCard()).queryByText(WRONG_CODE)).toBeNull();
    });

    it('PHONE_CODE_EXPIRED sem o celular confirmado mostra o erro no campo', async () => {
      const { user, read } = open({
        confirm: () => failure(400, 'PHONE_CODE_EXPIRED'),
      });
      await askCode(user);

      await confirmCode(user);

      await byText(EXPIRED_CODE);
      await waitFor(async () => expect(await textbox(CODE)).toHaveFocus());
      expect(read.calls()).toBe(2);
    });

    it('com a resposta da confirmação perdida, o PHONE_CODE_EXPIRED seguinte vale como sucesso', async () => {
      let confirmed = false;
      const { user } = open({
        load: () => ({ phoneMasked: confirmed ? MASKED : null }),
        confirm: () => {
          if (confirmed) return failure(400, 'PHONE_CODE_EXPIRED');
          confirmed = true;
          return HttpResponse.error();
        },
      });
      await askCode(user);
      await confirmCode(user);
      await withRole('alert', NETWORK_MESSAGE);

      await user.click(await button(CONFIRM));

      await withRole('status', CONFIRMED);
      await byText(MASKED);
    });

    it('vale como sucesso também se outra busca já trouxe o número novo', async () => {
      let confirmed = false;
      const { user, read } = open({
        load: () => ({ phoneMasked: confirmed ? MASKED : null }),
        confirm: () => {
          if (confirmed) return failure(400, 'PHONE_CODE_EXPIRED');
          confirmed = true;
          return HttpResponse.error();
        },
      });
      await askCode(user);
      await confirmCode(user);
      await withRole('alert', NETWORK_MESSAGE);
      refetchByReconnect();
      await waitFor(() => expect(read.calls()).toBe(2));
      await act(() => delay(20));

      await user.click(await button(CONFIRM));

      await withRole('status', CONFIRMED);
    });

    it('PHONE_CODE_EXPIRED com o número que já era o confirmado não vale como sucesso', async () => {
      const { user } = open({
        load: { phoneMasked: MASKED },
        confirm: () => failure(400, 'PHONE_CODE_EXPIRED'),
      });
      await user.click(await button(SWAP));
      await askCode(user);

      await confirmCode(user);

      await byText(EXPIRED_CODE);
    });

    it('PHONE_ALREADY_REGISTERED volta ao formulário com o erro no campo', async () => {
      const { user } = open({
        confirm: () => failure(409, 'PHONE_ALREADY_REGISTERED'),
      });
      await askCode(user);

      await confirmCode(user);

      await byText(PHONE_TAKEN);
      await waitFor(async () => expect(await textbox(PHONE)).toHaveFocus());
      expect(await textbox(PHONE)).toHaveValue(TYPED);
    });

    it.each([
      ['sem rede', () => HttpResponse.error(), NETWORK_MESSAGE],
      [
        'TRANSACTION_CONFLICT',
        () => failure(409, 'TRANSACTION_CONFLICT'),
        CONFLICT,
      ],
      [
        'no limite por IP',
        () => failure(429, 'TOO_MANY_REQUESTS'),
        TOO_MANY_ATTEMPTS_MESSAGE,
      ],
      ['com 500', () => failure(500, 'INTERNAL_ERROR'), SERVER_MESSAGE],
      [
        'com code desconhecido',
        () => failure(418, 'CODE_NOVO'),
        CONFIRM_GENERIC,
      ],
    ])(
      '%s, fica na parte do código e deixa tentar de novo',
      async (_, respond, message) => {
        const { user, check } = open({ confirm: respond });
        await askCode(user);

        await confirmCode(user);

        await withRole('alert', message);
        expect(await textbox(CODE)).toHaveValue(SMS_CODE);
        await user.click(await button(CONFIRM));
        await waitFor(() => expect(check.requests).toHaveLength(2));
      },
    );

    it('"Enviar outro código" pede para o mesmo número, limpa o campo e o erro e avisa', async () => {
      const { user, code } = open({
        confirm: () => failure(400, 'PHONE_CODE_INVALID'),
      });
      await askCode(user);
      await confirmCode(user);
      await byText(WRONG_CODE);

      await user.click(await button(RESEND));

      const notice = await withRole('status', RESENT);
      await waitFor(() => expect(notice).toHaveFocus());
      expect(await textbox(CODE)).toHaveValue('');
      expect((await inCard()).queryByText(WRONG_CODE)).toBeNull();
      expect(code.requests).toEqual([{ phone: DIGITS }, { phone: DIGITS }]);
    });

    it.each([
      ['PHONE_CODE_TOO_SOON', 429, TOO_SOON],
      ['PHONE_CODE_DAILY_LIMIT', 429, DAILY_LIMIT],
      ['SMS_SEND_FAILED', 503, SMS_FAILED],
      ['CODE_NOVO', 418, SEND_GENERIC],
    ])(
      '%s no "Enviar outro código" mostra a mensagem na parte do código',
      async (errorCode, status, message) => {
        let calls = 0;
        const { user } = open({
          request: () => {
            calls += 1;
            return calls === 1 ? undefined : failure(status, errorCode);
          },
        });
        await askCode(user);
        await fill(user, CODE, SMS_CODE);

        await user.click(await button(RESEND));

        await withRole('alert', message);
        expect(await textbox(CODE)).toHaveValue(SMS_CODE);
      },
    );

    it('PHONE_ALREADY_CONFIRMED no "Enviar outro código" mostra o celular confirmado', async () => {
      let calls = 0;
      const { user } = open({
        load: () => ({ phoneMasked: calls < 2 ? null : MASKED }),
        request: () => {
          calls += 1;
          return calls === 1
            ? undefined
            : failure(409, 'PHONE_ALREADY_CONFIRMED');
        },
      });
      await askCode(user);

      await user.click(await button(RESEND));

      await withRole('status', ALREADY_CONFIRMED);
      await byText(MASKED);
    });

    it('um aviso novo substitui o anterior', async () => {
      const { user } = open();
      await askCode(user);
      await user.click(await button(RESEND));
      await withRole('status', RESENT);

      await confirmCode(user);

      await withRole('status', CONFIRMED);
      expect(screen.queryByText(RESENT)).toBeNull();
    });

    it('"Mudar o número" volta ao formulário com o número e o foco nele', async () => {
      const { user } = open();
      await askCode(user);

      await user.click(await button(CHANGE_NUMBER));

      expect(await textbox(PHONE)).toHaveValue(TYPED);
      await waitFor(async () => expect(await textbox(PHONE)).toHaveFocus());
      expect(
        (await inCard()).queryByRole('textbox', { name: CODE }),
      ).toBeNull();
    });
  });

  describe('celular confirmado', () => {
    it('mostra o número mascarado, o selo e "Trocar celular"', async () => {
      open({ load: { phoneMasked: OLD_MASKED } });

      await byText(OLD_MASKED);
      await byText(CONFIRMED_BADGE);
      await button(SWAP);
      expect((await inCard()).queryByRole('textbox')).toBeNull();
    });

    it('"Trocar celular" abre o formulário vazio, com o foco no campo e o aviso', async () => {
      const { user } = open({ load: { phoneMasked: OLD_MASKED } });

      await user.click(await button(SWAP));

      const input = await textbox(PHONE);
      expect(input).toHaveValue('');
      await waitFor(() => expect(input).toHaveFocus());
      await byText(KEEPS_CURRENT);
      await button(CANCEL);
    });

    it('sem celular confirmado, não há "Cancelar"', async () => {
      open();

      await textbox(PHONE);

      expect(
        (await inCard()).queryByRole('button', { name: CANCEL }),
      ).toBeNull();
    });

    it('"Cancelar" volta ao celular atual, com o foco em "Trocar celular"', async () => {
      const { user } = open({ load: { phoneMasked: OLD_MASKED } });
      await user.click(await button(SWAP));
      await fill(user, PHONE, TYPED);

      await user.click(await button(CANCEL));

      await byText(OLD_MASKED);
      await waitFor(async () => expect(await button(SWAP)).toHaveFocus());
      expect((await inCard()).queryByRole('textbox')).toBeNull();
      await user.click(await button(SWAP));
      expect(await textbox(PHONE)).toHaveValue('');
    });

    it('troca o celular: confirma o novo e mostra o novo mascarado', async () => {
      const { user } = open({ load: { phoneMasked: OLD_MASKED } });
      await user.click(await button(SWAP));
      await askCode(user);

      await confirmCode(user);

      await withRole('status', CONFIRMED);
      await byText(MASKED);
      expect((await inCard()).queryByText(OLD_MASKED)).toBeNull();
    });
  });

  describe('rede, sessão e e-mail', () => {
    it('offline, o pedido do código falha na hora e não sai de novo quando a rede volta', async () => {
      const { user, code } = open({ request: () => HttpResponse.error() });
      await fill(user, PHONE, TYPED);
      onTestFinished(() => onlineManager.setOnline(true));
      act(() => onlineManager.setOnline(false));

      await user.click(await button(SEND));

      await withRole('alert', NETWORK_MESSAGE);
      act(() => onlineManager.setOnline(true));
      await act(() => delay(20));
      expect(code.requests).toHaveLength(1);
    });

    it('offline, a confirmação falha na hora e não sai de novo quando a rede volta', async () => {
      const { user, check } = open({ confirm: () => HttpResponse.error() });
      await askCode(user);
      await fill(user, CODE, SMS_CODE);
      onTestFinished(() => onlineManager.setOnline(true));
      act(() => onlineManager.setOnline(false));

      await user.click(await button(CONFIRM));

      await withRole('alert', NETWORK_MESSAGE);
      act(() => onlineManager.setOnline(true));
      await act(() => delay(20));
      expect(check.requests).toHaveLength(1);
    });

    it('a confirmação que chega depois de outro login não entra na consulta', async () => {
      let release = () => {};
      const held = new Promise<void>((resolve) => {
        release = resolve;
      });
      const { user, check, queryClient } = open({
        confirm: async () => {
          await held;
          return { phoneMasked: MASKED };
        },
      });
      await askCode(user);
      await confirmCode(user);
      await waitFor(() => expect(check.requests).toHaveLength(1));

      openSession({ user: JOAO.user });
      release();
      await waitFor(() => expect(queryClient.isMutating()).toBe(0));

      expect(queryClient.getQueryData(['account', 'phone'])).toEqual({
        phoneMasked: null,
      });
      expect(screen.queryByText(CONFIRMED)).toBeNull();
    });

    it('com a sessão vencida (401) no pedido, vai para o login com o from', async () => {
      const { user, currentPath } = open({
        request: () => {
          serverSession.end();
          return failure(401, 'UNAUTHENTICATED');
        },
      });
      await fill(user, PHONE, TYPED);

      await user.click(await button(SEND));

      await waitFor(() => expect(currentPath()).toBe(loginPathFrom(PATH)));
    });

    it('com a sessão vencida (401) na confirmação, vai para o login com o from', async () => {
      const { user, currentPath } = open({
        confirm: () => {
          serverSession.end();
          return failure(401, 'UNAUTHENTICATED');
        },
      });
      await askCode(user);

      await confirmCode(user);

      await waitFor(() => expect(currentPath()).toBe(loginPathFrom(PATH)));
    });

    it('o envio recusado com EMAIL_NOT_VERIFIED traz o aviso e a mensagem', async () => {
      const { user } = open({
        request: () => failure(403, 'EMAIL_NOT_VERIFIED'),
      });
      await fill(user, PHONE, TYPED);

      await user.click(await button(SEND));

      await withRole('alert', REFUSED);
      await present(() =>
        screen.queryByRole('heading', { name: NOTICE_TITLE }),
      );
    });

    it('com emailVerified false, o aviso não trava o formulário do celular', async () => {
      open({ user: { ...MARIA.user, emailVerified: false } });

      await present(() =>
        screen.queryByRole('heading', { name: NOTICE_TITLE }),
      );
      expect(await button(SEND)).toBeEnabled();
    });

    it('um envio aceito na outra parte não tira o aviso do envio recusado nesta', async () => {
      const { user } = open({
        request: () => failure(403, 'EMAIL_NOT_VERIFIED'),
      });
      await fill(user, PHONE, TYPED);
      await user.click(await button(SEND));
      await withRole('alert', REFUSED);
      const other = await inCard(OTHER_CARD);

      await user.type(
        other.getByRole('textbox', { name: 'CPF' }),
        '52998224725',
      );
      await user.type(
        other.getByRole('textbox', { name: 'Data de nascimento' }),
        '20051990',
      );
      await user.click(other.getByRole('button', { name: 'Continuar' }));
      await user.click(
        await present(() => other.queryByRole('button', { name: 'Salvar' })),
      );
      await withRole('status', 'Dados salvos.');

      expect(
        screen.getByRole('heading', { name: NOTICE_TITLE }),
      ).toBeInTheDocument();
    });
  });

  it('o celular e o código não aparecem na URL, no storage, na chave de consulta nem no console', async () => {
    const written = vi.spyOn(Storage.prototype, 'setItem');
    const logs = (['log', 'info', 'warn', 'error', 'debug'] as const).map(
      (method) => vi.spyOn(console, method),
    );
    onTestFinished(() => void vi.restoreAllMocks());
    const { user, queryClient, currentPath, router } = open();

    await askCode(user);
    await confirmCode(user);
    await withRole('status', CONFIRMED);

    const seen = JSON.stringify([
      written.mock.calls,
      logs.map((spy) => spy.mock.calls),
      queryClient
        .getQueryCache()
        .getAll()
        .map((query) => query.queryKey),
      router.state.location.state,
      currentPath(),
    ]);
    expect(seen).not.toContain(DIGITS);
    expect(seen).not.toContain(TYPED);
    expect(seen).not.toContain(SMS_CODE);
    expect(currentPath()).toBe(PATH);
  });
});
