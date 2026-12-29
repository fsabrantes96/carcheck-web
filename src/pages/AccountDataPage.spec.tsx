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
  respondMe,
  respondPersonalData,
  respondPhone,
  respondSavePersonalData,
  type CurrentUser,
  type PersonalData,
} from '../test/api';
import { renderApp } from '../test/renderApp';
import { server } from '../test/server';
import { serverSession } from '../test/serverSession';
import { clearSession, openSession } from '../test/session';

const PATH = '/meus-dados';
const TITLE = 'Meus dados';
const PRIVACY = 'Nenhum outro usuário do site vê estes dados.';
const CARD = 'CPF e nascimento';
const CPF = 'CPF';
const BIRTH_DATE = 'Data de nascimento';
const CONTINUE = 'Continuar';
const FIX = 'Corrigir';
const SAVE = 'Salvar';
const SAVING = 'Salvando…';
const REVIEW = 'Confira antes de salvar. Depois, não dá para mudar pelo site.';
const SAVED = 'Dados salvos.';
const LOCKED = 'Estes dados não podem ser mudados pelo site.';
const ALREADY_SAVED = 'Seus dados já estavam salvos.';
const LOAD_ERROR = 'Não foi possível carregar seus dados. Tente de novo.';
const RETRY = 'Tentar de novo';
const INVALID_CPF = 'Informe um CPF válido.';
const INVALID_DATE = 'Informe uma data válida (ex.: 20/05/1990).';
const CPF_TAKEN = 'Este CPF já está em uso em outra conta.';
const UNDERAGE = 'É preciso ter 18 anos ou mais.';
const CHECK_DATA = 'Confira o CPF e a data de nascimento.';
const GENERIC = 'Não foi possível salvar os dados. Tente de novo.';
const REFUSED =
  'Confirme o seu e-mail para continuar. Veja o aviso no topo da página.';
const NOTICE_TITLE = 'Confirme o seu e-mail';
const NOTICE_TEXT =
  'Só dá para salvar estes dados depois da confirmação. Se você já confirmou, pode continuar.';

const TYPED_CPF = '529.982.247-25';
const DIGITS = '52998224725';
const TYPED_DATE = '20/05/1990';
const SAVED_DATA: PersonalData = {
  cpfMasked: '***.***.***-25',
  birthDate: '1990-05-20',
};

interface Options {
  user?: CurrentUser;
  load?: Parameters<typeof respondPersonalData>[0];
  save?: Parameters<typeof respondSavePersonalData>[0];
}

function open({ user: account = MARIA.user, load, save }: Options = {}) {
  openSession({ user: account });
  const read = respondPersonalData(load);
  const post = respondSavePersonalData(save);
  const phone = respondPhone();
  server.use(meBySession(), read.handler, post.handler, phone.handler);
  return { ...renderApp(PATH), read, post };
}

/** Espera o elemento aparecer, falhando por asserção quando ele não vem. */
async function present(query: () => HTMLElement | null): Promise<HTMLElement> {
  await waitFor(() => {
    expect(query()).not.toBeNull();
    expect(query()).toBeInTheDocument();
  });
  return query()!;
}

const card = () => present(() => screen.queryByRole('region', { name: CARD }));

async function inCard() {
  return within(await card());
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

async function fillAll(user: User, cpf = TYPED_CPF, birthDate = TYPED_DATE) {
  await fill(user, CPF, cpf);
  await fill(user, BIRTH_DATE, birthDate);
}

async function review(user: User) {
  await fillAll(user);
  await user.click(await button(CONTINUE));
  await byText(REVIEW);
}

async function save(user: User) {
  await review(user);
  await user.click(await button(SAVE));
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

describe('tela Meus dados: CPF e data de nascimento', () => {
  beforeEach(() => {
    clearSession();
  });

  describe('acesso', () => {
    it('sem sessão, vai para o login com o from', async () => {
      const { currentPath } = renderApp(PATH);

      await waitFor(() => expect(currentPath()).toBe(loginPathFrom(PATH)));
    });

    it('mostra o título e quem vê os dados', async () => {
      open();

      await present(() =>
        screen.queryByRole('heading', { level: 1, name: TITLE }),
      );
      expect(screen.getByText(PRIVACY)).toBeInTheDocument();
    });

    it.each([
      ['sem a role', MARIA],
      ['com a role INSPECTOR', JOAO],
    ])('%s, a página inicial tem o link "Meus dados"', async (_, account) => {
      openSession(account);
      server.use(respondMe(account.user).handler);

      renderApp('/');

      const link = await present(() =>
        screen.queryByRole('link', { name: TITLE }),
      );
      expect(link).toHaveAttribute('href', PATH);
    });
  });

  describe('consulta', () => {
    it('mostra o carregamento até os dados chegarem', async () => {
      const { queryClient } = open({
        load: async () => {
          await delay('infinite');
          return SAVED_DATA;
        },
      });

      const scope = await inCard();
      await present(() => scope.queryByText('Carregando…'));
      await queryClient.cancelQueries();
    });

    it('mostra o erro da busca, e "Tentar de novo" busca outra vez', async () => {
      let fail = true;
      const { user } = open({
        load: () => (fail ? failure(500, 'INTERNAL_ERROR') : { ...SAVED_DATA }),
      });
      await withRole('alert', LOAD_ERROR);

      fail = false;
      await user.click(await button(RETRY));

      await byText('CPF: ***.***.***-25');
    });

    it.each([
      ['falha', () => failure(500, 'INTERNAL_ERROR')],
      ['responde', () => ({ cpfMasked: null, birthDate: null })],
    ])('uma busca nova que %s não apaga o digitado', async (_, second) => {
      let calls = 0;
      const { user, read } = open({
        load: () => {
          calls += 1;
          return calls === 1 ? { cpfMasked: null, birthDate: null } : second();
        },
      });
      await fillAll(user);

      refetchByReconnect();
      await waitFor(() => expect(read.calls()).toBe(2));
      await act(() => delay(20));

      expect(await textbox(CPF)).toHaveValue(TYPED_CPF);
      expect(await textbox(BIRTH_DATE)).toHaveValue(TYPED_DATE);
    });

    it('com os dados salvos, mostra o CPF mascarado e a data, sem botão', async () => {
      open({ load: SAVED_DATA });

      await byText('CPF: ***.***.***-25');
      await byText('Nascimento: 20/05/1990');
      await byText(LOCKED);
      expect((await inCard()).queryByRole('button')).toBeNull();
      expect((await inCard()).queryByRole('textbox')).toBeNull();
    });
  });

  describe('validação', () => {
    it('pede só os números, com a ajuda de cada campo', async () => {
      open();

      const cpf = await textbox(CPF);
      const birthDate = await textbox(BIRTH_DATE);

      expect(cpf).toHaveAttribute('inputmode', 'numeric');
      expect(cpf).toHaveAccessibleDescription(
        'Só os números ou 000.000.000-00',
      );
      expect(birthDate).toHaveAttribute('inputmode', 'numeric');
      expect(birthDate).toHaveAccessibleDescription(
        'Só os números ou dd/mm/aaaa',
      );
    });

    it.each(['52998224725', '529.982.247-25', '  529.982.247-25  '])(
      'aceita o CPF "%s"',
      async (cpf) => {
        const { user } = open();
        await fillAll(user, cpf);

        await user.click(await button(CONTINUE));

        await byText('CPF: 529.982.247-25');
      },
    );

    it.each([
      ['vazio', ''],
      ['com 10 dígitos', '5299822472'],
      ['com 12 dígitos', '529982247250'],
      ['com a pontuação pela metade', '529.982.24725'],
      ['com outra pontuação', '529.982.247/25'],
      ['com letra', '5299822472a'],
      ['com o primeiro dígito verificador errado', '52998224733'],
      ['com o segundo dígito verificador errado', '52998224724'],
      ['com os 11 dígitos 1', '11111111111'],
      ['com os 11 dígitos 0', '000.000.000-00'],
    ])('recusa o CPF %s', async (_, cpf) => {
      const { user } = open();
      await fillAll(user, cpf);

      await user.click(await button(CONTINUE));

      await byText(INVALID_CPF);
      expect((await inCard()).queryByText(REVIEW)).toBeNull();
      expect(await textbox(CPF)).toHaveFocus();
    });

    it.each([
      ['20051990', '20/05/1990'],
      ['20/05/1990', '20/05/1990'],
      ['  20/05/1990  ', '20/05/1990'],
      ['29022000', '29/02/2000'],
      ['01011900', '01/01/1900'],
      ['01/01/2099', '01/01/2099'],
    ])('aceita a data "%s"', async (typed, shown) => {
      const { user } = open();
      await fillAll(user, TYPED_CPF, typed);

      await user.click(await button(CONTINUE));

      await byText(`Nascimento: ${shown}`);
    });

    it.each([
      ['vazia', ''],
      ['de 30 de fevereiro', '30/02/1990'],
      ['de 29 de fevereiro em ano comum', '29021990'],
      ['de 31 de abril', '31/04/1990'],
      ['com o mês 13', '20/13/1990'],
      ['com o dia 0', '00/05/1990'],
      ['antes de 1900', '31/12/1899'],
      ['no formato aaaa-mm-dd', '1990-05-20'],
      ['com 7 dígitos', '2005199'],
      ['com uma barra só', '20/051990'],
    ])('recusa a data %s', async (_, date) => {
      const { user } = open();
      await fillAll(user, TYPED_CPF, date);

      await user.click(await button(CONTINUE));

      await byText(INVALID_DATE);
      expect((await inCard()).queryByText(REVIEW)).toBeNull();
      expect(await textbox(BIRTH_DATE)).toHaveFocus();
    });

    it('com os dois errados, foca o CPF, e mudar um campo tira só o erro dele', async () => {
      const { user } = open();
      await user.click(await button(CONTINUE));
      await byText(INVALID_CPF);
      expect(await textbox(CPF)).toHaveFocus();

      await user.type(await textbox(CPF), '5');

      expect((await inCard()).queryByText(INVALID_CPF)).toBeNull();
      await byText(INVALID_DATE);
    });
  });

  describe('conferência', () => {
    it('abre sem enviar nada, com os valores formatados e o foco em "Corrigir"', async () => {
      const { user, post } = open();
      await fillAll(user, DIGITS, '20051990');

      await user.click(await button(CONTINUE));

      await byText(REVIEW);
      await byText('CPF: 529.982.247-25');
      await byText('Nascimento: 20/05/1990');
      await waitFor(async () => expect(await button(FIX)).toHaveFocus());
      expect((await inCard()).queryByRole('textbox')).toBeNull();
      expect(post.requests).toHaveLength(0);
    });

    it('"Corrigir" volta ao formulário com os valores e o foco no CPF', async () => {
      const { user } = open();
      await review(user);

      await user.click(await button(FIX));

      expect(await textbox(CPF)).toHaveValue(TYPED_CPF);
      expect(await textbox(BIRTH_DATE)).toHaveValue(TYPED_DATE);
      expect(await textbox(CPF)).toHaveFocus();
    });

    it('"Salvar" envia só os dígitos do CPF e a data em aaaa-mm-dd', async () => {
      const { user, post } = open();

      await save(user);

      await waitFor(() =>
        expect(post.requests).toEqual([
          { cpf: DIGITS, birthDate: '1990-05-20' },
        ]),
      );
    });

    it('mostra "Salvando…" com os botões desabilitados e envia um POST só', async () => {
      const { user, post, queryClient } = open({
        save: async () => {
          await delay('infinite');
          return SAVED_DATA;
        },
      });
      await review(user);
      const form = screen.getByRole<HTMLFormElement>('form', { name: CARD });

      act(() => {
        form.requestSubmit();
        form.requestSubmit();
      });

      expect(await button(SAVING)).toBeDisabled();
      expect(await button(FIX)).toBeDisabled();
      await waitFor(() => expect(post.requests).toHaveLength(1));
      await act(() => delay(20));
      expect(post.requests).toHaveLength(1);
      await queryClient.cancelQueries();
    });

    it('no sucesso, mostra os dados salvos com o aviso em foco, sem outra busca', async () => {
      const { user, read } = open();

      await save(user);

      const notice = await withRole('status', SAVED);
      await waitFor(() => expect(notice).toHaveFocus());
      await byText('CPF: ***.***.***-25');
      await byText('Nascimento: 20/05/1990');
      await byText(LOCKED);
      expect((await inCard()).queryByRole('button')).toBeNull();
      expect(read.calls()).toBe(1);
    });
  });

  describe('erros do envio', () => {
    it.each([
      ['CPF_ALREADY_REGISTERED', 409, CPF, CPF_TAKEN],
      ['UNDERAGE', 400, BIRTH_DATE, UNDERAGE],
    ])(
      '%s volta ao formulário com o erro no campo e o foco nele',
      async (code, status, field, message) => {
        const { user } = open({ save: () => failure(status, code) });

        await save(user);

        await byText(message);
        await waitFor(async () => expect(await textbox(field)).toHaveFocus());
        expect(await textbox(field)).toHaveAccessibleDescription(message);
        expect(await textbox(CPF)).toHaveValue(TYPED_CPF);
        expect(await textbox(BIRTH_DATE)).toHaveValue(TYPED_DATE);
      },
    );

    it('VALIDATION_FAILED volta ao formulário com o aviso', async () => {
      const { user } = open({
        save: () => failure(400, 'VALIDATION_FAILED'),
      });

      await save(user);

      const notice = await withRole('alert', CHECK_DATA);
      await waitFor(() => expect(notice).toHaveFocus());
      expect(await textbox(CPF)).toHaveValue(TYPED_CPF);
    });

    it('PERSONAL_DATA_ALREADY_SAVED busca os dados e avisa com foco', async () => {
      let saved = false;
      const { user, read } = open({
        load: () => (saved ? SAVED_DATA : { cpfMasked: null, birthDate: null }),
        save: () => {
          saved = true;
          return failure(409, 'PERSONAL_DATA_ALREADY_SAVED');
        },
      });

      await save(user);

      const notice = await withRole('status', ALREADY_SAVED);
      await waitFor(() => expect(notice).toHaveFocus());
      await byText('CPF: ***.***.***-25');
      expect(read.calls()).toBe(2);
    });

    it('PERSONAL_DATA_ALREADY_SAVED com a busca falhando mostra o erro de carregar', async () => {
      let saved = false;
      const { user } = open({
        load: () =>
          saved
            ? failure(500, 'INTERNAL_ERROR')
            : { cpfMasked: null, birthDate: null },
        save: () => {
          saved = true;
          return failure(409, 'PERSONAL_DATA_ALREADY_SAVED');
        },
      });

      await save(user);

      await withRole('alert', LOAD_ERROR);
      await button(RETRY);
    });

    it.each([
      ['sem rede', () => HttpResponse.error(), NETWORK_MESSAGE],
      [
        'no limite por IP',
        () => failure(429, 'TOO_MANY_REQUESTS'),
        TOO_MANY_ATTEMPTS_MESSAGE,
      ],
      ['com 500', () => failure(500, 'INTERNAL_ERROR'), SERVER_MESSAGE],
      ['com code desconhecido', () => failure(409, 'CODE_NOVO'), GENERIC],
    ])(
      '%s, fica na conferência com a mensagem e deixa tentar de novo',
      async (_, respond, message) => {
        const { user, post } = open({ save: respond });

        await save(user);

        await withRole('alert', message);
        await byText(REVIEW);
        expect(await button(SAVE)).toBeEnabled();
        await user.click(await button(SAVE));
        await waitFor(() => expect(post.requests).toHaveLength(2));
      },
    );

    it('offline, falha na hora e não sai de novo quando a rede volta', async () => {
      const { user, post } = open({ save: () => HttpResponse.error() });
      await review(user);
      onTestFinished(() => onlineManager.setOnline(true));
      act(() => onlineManager.setOnline(false));

      await user.click(await button(SAVE));

      await withRole('alert', NETWORK_MESSAGE);
      act(() => onlineManager.setOnline(true));
      await act(() => delay(20));
      expect(post.requests).toHaveLength(1);
    });

    it('a resposta que chega depois de outro login não entra na consulta', async () => {
      let release = () => {};
      const held = new Promise<void>((resolve) => {
        release = resolve;
      });
      const { user, post, queryClient } = open({
        save: async () => {
          await held;
          return SAVED_DATA;
        },
      });
      await save(user);
      await waitFor(() => expect(post.requests).toHaveLength(1));

      openSession(JOAO);
      release();
      await waitFor(() => expect(queryClient.isMutating()).toBe(0));

      expect(queryClient.getQueryData(['account', 'personal-data'])).toEqual({
        cpfMasked: null,
        birthDate: null,
      });
      expect(screen.queryByText(SAVED)).toBeNull();
    });

    it('com a sessão vencida (401), vai para o login com o from', async () => {
      const { user, currentPath } = open({
        save: () => {
          serverSession.end();
          return failure(401, 'UNAUTHENTICATED');
        },
      });

      await save(user);

      await waitFor(() => expect(currentPath()).toBe(loginPathFrom(PATH)));
    });
  });

  describe('aviso de e-mail não confirmado', () => {
    const unverified = { ...MARIA.user, emailVerified: false };
    const noticeTitle = () =>
      screen.queryByRole('heading', { name: NOTICE_TITLE });

    it('com emailVerified false, mostra o aviso sem travar o formulário', async () => {
      open({ user: unverified });

      await present(noticeTitle);
      expect(screen.getByText(NOTICE_TEXT)).toBeInTheDocument();
      expect(await button(CONTINUE)).toBeEnabled();
    });

    it('com emailVerified true, não mostra o aviso', async () => {
      open();

      await textbox(CPF);
      expect(noticeTitle()).toBeNull();
    });

    it('o envio recusado com EMAIL_NOT_VERIFIED traz o aviso e a mensagem', async () => {
      const { user } = open({
        save: () => failure(403, 'EMAIL_NOT_VERIFIED'),
      });

      await save(user);

      await withRole('alert', REFUSED);
      await present(noticeTitle);
      await byText(REVIEW);
    });
  });

  it('o CPF não aparece na URL, no storage, na chave de consulta nem no console', async () => {
    const written = vi.spyOn(Storage.prototype, 'setItem');
    const logs = (['log', 'info', 'warn', 'error', 'debug'] as const).map(
      (method) => vi.spyOn(console, method),
    );
    onTestFinished(() => void vi.restoreAllMocks());
    const { user, queryClient, currentPath, router } = open();

    await save(user);
    await withRole('status', SAVED);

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
    expect(seen).not.toContain(TYPED_CPF);
    expect(currentPath()).toBe(PATH);
  });
});
