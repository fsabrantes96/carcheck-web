import { onlineManager } from '@tanstack/react-query';
import { act, screen, waitFor, within } from '@testing-library/react';
import { delay, http, HttpResponse } from 'msw';
import { NETWORK_MESSAGE, SERVER_MESSAGE } from '../api/commonMessages';
import { clearSession, openSession } from '../test/session';
import { loginPathFrom } from '../features/auth/safeRedirect';
import {
  API_URL,
  errorBody,
  inspector,
  inspectorsPage,
  JOAO,
  MARIA,
  myInspectorProfile,
  respondCreateInspectorProfile,
  respondMe,
  respondMyInspectorProfile,
  respondRequestVerification,
  respondUpdateInspectorProfile,
  type CurrentUser,
  type MyInspectorProfile,
} from '../test/api';
import { renderApp } from '../test/renderApp';
import { server } from '../test/server';

const PATH = '/perfil-avaliador';
const NEW_TITLE = 'Quero ser avaliador';
const EDIT_TITLE = 'Meu perfil de avaliador';
const CREATE = 'Criar perfil';
const CREATING = 'Criando…';
const SAVE = 'Salvar alterações';
const SAVING = 'Salvando…';
const CREATED = 'Perfil criado.';
const UPDATED = 'Perfil atualizado.';
const PENDING = 'Aguardando verificação';
const VERIFIED = 'Avaliador verificado';
const PENDING_TEXT =
  'Você só aparece na busca e recebe pedidos depois que a equipe do CarCheck verificar seu perfil.';
const FULL_PRICE = 'Você recebe o valor inteiro, direto do comprador.';
const LOAD_ERROR = 'Não foi possível carregar o perfil. Tente de novo.';
const NOT_FOUND = 'Não encontramos seu perfil de avaliador.';
const PREVIEW = 'Como você aparece';
const BACK_MIN_PRICE =
  'O preço base precisa ser de pelo menos 5000 centavos (R$ 50,00)';
const PRICE_TOO_LOW = 'O preço está abaixo do mínimo aceito aqui no site.';
const BIO = 'Mecânico há 15 anos, especialista em câmbio.';
const CITY_GROUP = 'Cidade que você atende';

interface Options {
  role?: boolean;
  profile?: MyInspectorProfile;
  load?: Parameters<typeof respondMyInspectorProfile>[0];
  create?: Parameters<typeof respondCreateInspectorProfile>[0];
  update?: Parameters<typeof respondUpdateInspectorProfile>[0];
}

function open({
  role = true,
  profile = myInspectorProfile(),
  load,
  create,
  update,
}: Options = {}) {
  const account = role ? JOAO : MARIA;
  openSession(account);
  // Cópia: o teste troca as roles para o /auth/me seguinte.
  const current: CurrentUser = { ...account.user };
  const me = respondMe(current);
  const read = respondMyInspectorProfile(load ?? profile);
  const post = respondCreateInspectorProfile(create);
  const patch = respondUpdateInspectorProfile(update);
  server.use(me.handler, read.handler, post.handler, patch.handler);
  return { ...renderApp(PATH), current, me, read, post, patch };
}

/** Espera o elemento aparecer, falhando por asserção quando ele não vem. */
async function present(query: () => HTMLElement | null): Promise<HTMLElement> {
  await waitFor(() => {
    expect(query()).not.toBeNull();
    expect(query()).toBeInTheDocument();
  });
  return query()!;
}

const button = (name: string) =>
  present(() => screen.queryByRole('button', { name }));
const byText = (text: string) => present(() => screen.queryByText(text));
const title = (name: string) =>
  present(() => screen.queryByRole('heading', { level: 1, name }));
const textbox = (name: string) => screen.getByRole('textbox', { name });
const group = (name: string) => screen.getByRole('group', { name });
const chip = (groupName: string, name: string) =>
  within(group(groupName)).getByRole('button', { name });
const region = (name: string) =>
  present(() => screen.queryByRole('region', { name }));

type User = ReturnType<typeof renderApp>['user'];

async function fill(user: User, field: string, text: string) {
  await user.clear(textbox(field));
  await user.click(textbox(field));
  await user.paste(text);
}

async function fillAll(user: User) {
  await button(CREATE);
  await fill(user, 'Preço da avaliação', '150');
  await user.click(chip(CITY_GROUP, 'Boituva'));
  await user.click(chip('Especialidades', 'Motor'));
  await fill(user, 'Sobre você', `  ${BIO}  `);
  await fill(user, 'Rua', ' Rua das Oficinas ');
  await fill(user, 'Número', ' 123 ');
  await fill(user, 'Bairro', ' Centro ');
  await fill(user, 'CEP', '18550-000');
}

function failure(status: number, code: string, message = 'texto do back') {
  return HttpResponse.json(
    { ...errorBody(status, 'INTERNAL_ERROR', message), code },
    { status },
  );
}

/** Promessa que só resolve quando o teste chamar `release`. */
function hold() {
  let release = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { held, release };
}

/** Segura as próximas respostas do /auth/me até o teste chamar `release`. */
function holdMe(user: CurrentUser) {
  const { held, release } = hold();
  server.use(
    http.get(`${API_URL}/auth/me`, async () => {
      await held;
      return HttpResponse.json(user);
    }),
  );
  return release;
}

/** Cai e volta a rede, o que faz as queries ativas buscarem de novo. */
function refetchByReconnect() {
  onTestFinished(() => onlineManager.setOnline(true));
  act(() => onlineManager.setOnline(false));
  act(() => onlineManager.setOnline(true));
}

/** Dois envios no mesmo instante, sem render entre eles. */
function submitTwice(name: string) {
  const form = screen.getByRole<HTMLFormElement>('form', { name });
  act(() => {
    form.requestSubmit();
    form.requestSubmit();
  });
}

async function status(text: string) {
  return present(
    () =>
      screen
        .queryAllByRole('status')
        .find((element) => element.textContent === text) ?? null,
  );
}

async function alertWith(text: string) {
  return present(
    () =>
      screen
        .queryAllByRole('alert')
        .find((element) => element.textContent === text) ?? null,
  );
}

describe('tela do perfil de avaliador', () => {
  beforeEach(() => {
    clearSession();
  });

  afterEach(() => {
    clearSession();
  });

  describe('modo', () => {
    it('sem sessão, vai para o login com o from', async () => {
      const { currentPath } = renderApp(PATH);

      await waitFor(() => expect(currentPath()).toBe(loginPathFrom(PATH)));
    });

    it('sem a role, mostra o formulário vazio sem buscar o perfil', async () => {
      const { read } = open({ role: false });

      await title(NEW_TITLE);
      await button(CREATE);
      expect(textbox('Preço da avaliação')).toHaveValue('');
      expect(textbox('Sobre você')).toHaveValue('');
      expect(
        within(group(CITY_GROUP)).queryByRole('button', { pressed: true }),
      ).not.toBeInTheDocument();
      expect(read.calls()).toBe(0);
    });

    it('com a role, busca o perfil e mostra o formulário de edição', async () => {
      const { read } = open();

      await button(SAVE);
      await title(EDIT_TITLE);
      expect(read.calls()).toBeGreaterThan(0);
    });

    it('com a role e sem perfil (404), mostra o formulário de criação', async () => {
      open({ load: () => failure(404, 'INSPECTOR_PROFILE_NOT_FOUND') });

      await button(CREATE);
      await title(NEW_TITLE);
    });

    it('mostra o carregamento até o perfil chegar', async () => {
      const { held, release } = hold();
      open({
        load: async () => {
          await held;
          return myInspectorProfile();
        },
      });

      await title(EDIT_TITLE);
      await byText('Carregando…');
      release();
      await button(SAVE);
    });

    it('mostra o erro da busca e "Tentar de novo" busca outra vez', async () => {
      let fail = true;
      const { user } = open({
        load: () => (fail ? failure(409, 'CODE_NOVO') : myInspectorProfile()),
      });

      await alertWith(LOAD_ERROR);
      fail = false;
      await user.click(await button('Tentar de novo'));

      await button(SAVE);
    });
  });

  describe('preenchimento', () => {
    it('preenche o formulário com o perfil', async () => {
      open();

      await button(SAVE);
      expect(textbox('Preço da avaliação')).toHaveValue('150');
      expect(chip(CITY_GROUP, 'Tatuí')).toHaveAttribute('aria-pressed', 'true');
      expect(chip('Especialidades', 'Motor')).toHaveAttribute(
        'aria-pressed',
        'true',
      );
      expect(chip('Especialidades', 'Freios')).toHaveAttribute(
        'aria-pressed',
        'true',
      );
      expect(chip('Especialidades', 'Câmbio')).toHaveAttribute(
        'aria-pressed',
        'false',
      );
      expect(textbox('Sobre você')).toHaveValue(BIO);
      expect(textbox('Rua')).toHaveValue('Rua das Oficinas');
      expect(textbox('Número')).toHaveValue('123');
      expect(textbox('Complemento (opcional)')).toHaveValue('Galpão 2');
      expect(textbox('Bairro')).toHaveValue('Centro');
      expect(textbox('CEP')).toHaveValue('18270000');
    });

    it('cidade fora das quatro vira um chip extra marcado', async () => {
      open({ profile: myInspectorProfile({ city: 'Sorocaba' }) });

      await button(SAVE);
      expect(chip(CITY_GROUP, 'Sorocaba')).toHaveAttribute(
        'aria-pressed',
        'true',
      );
      expect(within(group(CITY_GROUP)).getAllByRole('button')).toHaveLength(5);
    });

    it('ignora a especialidade desconhecida e não a envia de volta', async () => {
      const { user, patch } = open({
        profile: myInspectorProfile({
          specialties: ['ENGINE', 'GLASS' as never],
        }),
      });

      await user.click(await button(SAVE));

      await waitFor(() => expect(patch.requests).toHaveLength(1));
      expect(patch.requests[0]?.specialties).toEqual(['ENGINE']);
      expect(screen.queryByText('GLASS')).not.toBeInTheDocument();
    });

    it('perfil sem endereço abre os campos de endereço vazios', async () => {
      open({
        profile: myInspectorProfile({ address: null, neighborhood: null }),
      });

      await button(SAVE);
      for (const name of [
        'Rua',
        'Número',
        'Complemento (opcional)',
        'Bairro',
        'CEP',
      ]) {
        expect(textbox(name)).toHaveValue('');
      }
    });

    it('uma busca nova não sobrescreve o que foi digitado', async () => {
      let changed = false;
      const { user } = open({
        load: () =>
          changed
            ? myInspectorProfile({
                bio: 'Texto que veio do servidor depois.',
                verified: true,
              })
            : myInspectorProfile(),
      });
      await button(SAVE);
      await fill(user, 'Sobre você', 'Texto que estou escrevendo agora.');
      changed = true;

      refetchByReconnect();

      // O selo prova que a resposta nova já está na tela.
      const card = within(await region('Verificação'));
      await waitFor(() =>
        expect(card.queryByText(VERIFIED)).toBeInTheDocument(),
      );
      expect(textbox('Sobre você')).toHaveValue(
        'Texto que estou escrevendo agora.',
      );
    });
  });

  describe('validação', () => {
    it('envio vazio mostra as mensagens', async () => {
      const { user } = open({ role: false });

      await user.click(await button(CREATE));

      await byText('Informe um preço de até R$ 5.000,00 (ex.: 150 ou 150,50).');
      await byText('Escolha a cidade.');
      await byText('Escolha pelo menos uma especialidade.');
      await byText('O texto sobre você precisa ter de 20 a 2000 caracteres.');
      await byText('A rua precisa ter de 3 a 120 caracteres.');
      await byText('Informe um CEP com 8 dígitos (ex.: 18550-000).');
    });

    it('envio vazio não envia', async () => {
      const { user, post } = open({ role: false });

      await user.click(await button(CREATE));

      await byText('Escolha a cidade.');
      expect(post.requests).toHaveLength(0);
    });

    it('envio vazio foca o primeiro campo com erro', async () => {
      const { user } = open({ role: false });

      await user.click(await button(CREATE));

      await byText('Escolha a cidade.');
      expect(textbox('Preço da avaliação')).toHaveFocus();
    });
  });

  describe('criação', () => {
    it('envia o POST com os textos aparados, UF SP, raio 30 e sem null', async () => {
      const { user, post } = open({ role: false });
      await fillAll(user);

      await user.click(await button(CREATE));

      await waitFor(() => expect(post.requests).toHaveLength(1));
      expect(post.requests[0]).toStrictEqual({
        bio: BIO,
        specialties: ['ENGINE'],
        city: 'Boituva',
        state: 'SP',
        address: {
          street: 'Rua das Oficinas',
          number: '123',
          neighborhood: 'Centro',
          zipCode: '18550-000',
        },
        basePriceCents: 15000,
        serviceRadiusKm: 30,
      });
    });

    it('mostra "Criando…" desabilitado e envia um POST só', async () => {
      const { held, release } = hold();
      const { user, post } = open({
        role: false,
        create: async () => {
          await held;
          return inspector();
        },
      });
      await fillAll(user);

      submitTwice(NEW_TITLE);

      expect(await button(CREATING)).toBeDisabled();
      release();
      await status(CREATED);
      expect(post.requests).toHaveLength(1);
    });

    it('avisa "Perfil criado." com foco e passa ao modo de edição', async () => {
      const { user, current } = open({ role: false });
      await fillAll(user);
      current.roles = JOAO.user.roles;

      await user.click(await button(CREATE));

      const notice = await status(CREATED);
      await button(SAVE);
      await title(EDIT_TITLE);
      expect(notice).toHaveFocus();
    });

    it('busca o /auth/me de novo depois de criar', async () => {
      const { user, me } = open({ role: false });
      await fillAll(user);
      const before = me.calls();

      await user.click(await button(CREATE));

      await waitFor(() => expect(me.calls()).toBeGreaterThan(before));
    });

    it('continua em edição mesmo que o /auth/me ainda venha sem a role', async () => {
      const { user, me } = open({ role: false });
      await fillAll(user);

      await user.click(await button(CREATE));

      await button(SAVE);
      await waitFor(() => expect(me.calls()).toBeGreaterThan(1));
      await title(EDIT_TITLE);
    });

    it('depois do 201, o formulário de criação não volta enquanto o perfil não chega', async () => {
      // Com a role e um 404 em cache: é o caso em que há um "não existe"
      // guardado para descartar.
      let created = false;
      const { user, queryClient } = open({
        load: async () => {
          if (!created) return failure(404, 'INSPECTOR_PROFILE_NOT_FOUND');
          await delay('infinite');
          return myInspectorProfile();
        },
        create: () => {
          created = true;
          return inspector();
        },
      });
      await fillAll(user);

      await user.click(await button(CREATE));

      await byText('Carregando…');
      expect(
        screen.queryByRole('button', { name: CREATE }),
      ).not.toBeInTheDocument();
      await queryClient.cancelQueries();
    });

    it('depois de criar, dá para salvar sem esperar o /auth/me', async () => {
      const { user, current, patch } = open({ role: false });
      await fillAll(user);
      const release = holdMe(current);
      try {
        await user.click(await button(CREATE));

        await user.click(await button(SAVE));

        await waitFor(() => expect(patch.requests).toHaveLength(1));
      } finally {
        release();
      }
    });
  });

  describe('edição', () => {
    it('envia o PATCH sem raio, com cidade, UF e o endereço inteiro', async () => {
      const { user, patch } = open();
      await button(SAVE);
      await fill(user, 'Complemento (opcional)', '   ');

      await user.click(await button(SAVE));

      await waitFor(() => expect(patch.requests).toHaveLength(1));
      expect(patch.requests[0]).toStrictEqual({
        bio: BIO,
        specialties: ['ENGINE', 'BRAKES'],
        city: 'Tatuí',
        state: 'SP',
        address: {
          street: 'Rua das Oficinas',
          number: '123',
          neighborhood: 'Centro',
          zipCode: '18270000',
        },
        basePriceCents: 15000,
      });
    });

    it('cidade extra sem troca vai com a UF original', async () => {
      const { user, patch } = open({
        profile: myInspectorProfile({ city: 'Uberaba', state: 'MG' }),
      });

      await user.click(await button(SAVE));

      await waitFor(() => expect(patch.requests).toHaveLength(1));
      expect(patch.requests[0]).toMatchObject({
        city: 'Uberaba',
        state: 'MG',
      });
    });

    it('trocar para uma das quatro cidades envia SP', async () => {
      const { user, patch } = open({
        profile: myInspectorProfile({ city: 'Uberaba', state: 'MG' }),
      });
      await button(SAVE);
      await user.click(chip(CITY_GROUP, 'Cerquilho'));

      await user.click(await button(SAVE));

      await waitFor(() => expect(patch.requests).toHaveLength(1));
      expect(patch.requests[0]).toMatchObject({
        city: 'Cerquilho',
        state: 'SP',
      });
    });

    it('envia a cidade e a UF de quando o formulário abriu', async () => {
      let changed = false;
      const { user, patch } = open({
        load: () =>
          changed
            ? myInspectorProfile({
                city: 'Uberaba',
                state: 'GO',
                verified: true,
              })
            : myInspectorProfile({ city: 'Uberaba', state: 'MG' }),
      });
      await button(SAVE);
      changed = true;
      refetchByReconnect();
      const card = within(await region('Verificação'));
      await waitFor(() =>
        expect(card.queryByText(VERIFIED)).toBeInTheDocument(),
      );

      await user.click(await button(SAVE));

      await waitFor(() => expect(patch.requests).toHaveLength(1));
      expect(patch.requests[0]).toMatchObject({
        city: 'Uberaba',
        state: 'MG',
      });
    });

    it('mostra "Salvando…" desabilitado e envia um PATCH só', async () => {
      const { held, release } = hold();
      const { patch } = open({
        update: async () => {
          await held;
          return inspector();
        },
      });
      await button(SAVE);

      submitTwice(EDIT_TITLE);

      expect(await button(SAVING)).toBeDisabled();
      release();
      await status(UPDATED);
      expect(patch.requests).toHaveLength(1);
    });

    it('avisa "Perfil atualizado." com foco e fica na tela', async () => {
      const { user, currentPath } = open();

      await user.click(await button(SAVE));

      const notice = await status(UPDATED);
      await waitFor(() => expect(notice).toHaveFocus());
      expect(currentPath()).toBe(PATH);
      await button(SAVE);
    });

    it('depois de salvar, busca o perfil de novo', async () => {
      const { user, read } = open();
      await button(SAVE);
      const before = read.calls();

      await user.click(await button(SAVE));

      await status(UPDATED);
      await waitFor(() => expect(read.calls()).toBeGreaterThan(before));
    });

    it('depois de salvar, invalida as listas de avaliadores', async () => {
      const { user, queryClient } = open();
      await button(SAVE);
      const key = ['inspectors', 'SP', 'Boituva'];
      queryClient.setQueryData(key, inspectorsPage([inspector()]));

      await user.click(await button(SAVE));

      await status(UPDATED);
      await waitFor(() =>
        expect(queryClient.getQueryState(key)?.isInvalidated).toBe(true),
      );
    });
  });

  describe('erros', () => {
    it('mostra no campo do preço a mensagem do preço abaixo do mínimo', async () => {
      const { user } = open({
        update: () => failure(400, 'PRICE_BELOW_MINIMUM', BACK_MIN_PRICE),
      });

      await user.click(await button(SAVE));

      await byText(PRICE_TOO_LOW);
      expect(textbox('Preço da avaliação')).toHaveAccessibleDescription(
        PRICE_TOO_LOW,
      );
      expect(textbox('Preço da avaliação')).toBeInvalid();
      expect(screen.queryByText(BACK_MIN_PRICE)).not.toBeInTheDocument();
    });

    it('foca o campo do preço quando o servidor recusa o preço', async () => {
      const { user } = open({
        update: () => failure(400, 'PRICE_BELOW_MINIMUM', BACK_MIN_PRICE),
      });

      await user.click(await button(SAVE));

      await waitFor(() => expect(textbox('Preço da avaliação')).toBeInvalid());
      await waitFor(() => expect(textbox('Preço da avaliação')).toHaveFocus());
    });

    it('depois do 409 de perfil existente, dá para salvar sem esperar o /auth/me', async () => {
      const { user, current, patch } = open({
        role: false,
        create: () => failure(409, 'INSPECTOR_PROFILE_EXISTS'),
      });
      await fillAll(user);
      const release = holdMe(current);
      try {
        await user.click(await button(CREATE));

        await user.click(await button(SAVE));

        await waitFor(() => expect(patch.requests).toHaveLength(1));
      } finally {
        release();
      }
    });

    it('depois de um 404 no PATCH, dá para salvar sem esperar o /auth/me', async () => {
      let fail = true;
      const { user, current, patch } = open({
        update: () =>
          fail ? failure(404, 'INSPECTOR_PROFILE_NOT_FOUND') : inspector(),
      });
      await button(SAVE);
      const release = holdMe(current);
      try {
        await user.click(await button(SAVE));
        await alertWith(NOT_FOUND);
        fail = false;

        await user.click(await button(SAVE));

        await waitFor(() => expect(patch.requests).toHaveLength(2));
      } finally {
        release();
      }
    });

    it('mostra no campo do preço o preço abaixo do mínimo na criação', async () => {
      const { user } = open({
        role: false,
        create: () => failure(400, 'PRICE_BELOW_MINIMUM', BACK_MIN_PRICE),
      });
      await fillAll(user);

      await user.click(await button(CREATE));

      await byText(PRICE_TOO_LOW);
      expect(textbox('Preço da avaliação')).toHaveAccessibleDescription(
        PRICE_TOO_LOW,
      );
    });

    it('digitar o preço apaga a mensagem do servidor', async () => {
      const { user } = open({
        update: () => failure(400, 'PRICE_BELOW_MINIMUM', BACK_MIN_PRICE),
      });
      await user.click(await button(SAVE));
      await byText(PRICE_TOO_LOW);

      await fill(user, 'Preço da avaliação', '200');

      expect(screen.queryByText(PRICE_TOO_LOW)).not.toBeInTheDocument();
    });

    it.each([
      ['POST', false, CREATE],
      ['PATCH', true, SAVE],
    ])(
      'offline, o %s falha na hora e não sai de novo quando a rede volta',
      async (_method, role, submit) => {
        const { user, post, patch } = open({
          role,
          create: () => HttpResponse.error(),
          update: () => HttpResponse.error(),
        });
        if (role) await button(submit);
        else await fillAll(user);
        onTestFinished(() => onlineManager.setOnline(true));
        act(() => onlineManager.setOnline(false));

        await user.click(await button(submit));

        await alertWith(NETWORK_MESSAGE);
        act(() => onlineManager.setOnline(true));
        expect([...post.requests, ...patch.requests]).toHaveLength(1);
      },
    );

    it('com a role e sem perfil, o 409 na criação leva à edição', async () => {
      let exists = false;
      const { user } = open({
        load: () =>
          exists
            ? myInspectorProfile()
            : failure(404, 'INSPECTOR_PROFILE_NOT_FOUND'),
        create: () => {
          exists = true;
          return failure(409, 'INSPECTOR_PROFILE_EXISTS');
        },
      });
      await fillAll(user);

      await user.click(await button(CREATE));

      await alertWith('Você já tem perfil de avaliador.');
      await button(SAVE);
      await title(EDIT_TITLE);
    });

    it('com perfil já existente, busca o /auth/me, passa à edição e avisa', async () => {
      const { user, me } = open({
        role: false,
        create: () => failure(409, 'INSPECTOR_PROFILE_EXISTS'),
      });
      await fillAll(user);
      const before = me.calls();

      await user.click(await button(CREATE));

      await alertWith('Você já tem perfil de avaliador.');
      await button(SAVE);
      expect(me.calls()).toBeGreaterThan(before);
    });

    it.each([
      [404, 'INSPECTOR_PROFILE_NOT_FOUND'],
      [403, 'FORBIDDEN'],
    ])('%i no PATCH avisa e busca de novo', async (httpStatus, code) => {
      const { user, me, read } = open({
        update: () => failure(httpStatus, code),
      });
      await button(SAVE);
      const meBefore = me.calls();
      const readBefore = read.calls();

      await user.click(await button(SAVE));

      await alertWith(NOT_FOUND);
      await waitFor(() => expect(me.calls()).toBeGreaterThan(meBefore));
      await waitFor(() => expect(read.calls()).toBeGreaterThan(readBefore));
    });

    it('outro erro aparece no formulário sem apagar o digitado', async () => {
      const { user } = open({
        update: () => failure(409, 'TRANSACTION_CONFLICT'),
      });
      await button(SAVE);
      await fill(user, 'Rua', 'Rua Nova');

      await user.click(await button(SAVE));

      await alertWith(
        'Não foi possível salvar agora. Tente de novo em instantes.',
      );
      expect(textbox('Rua')).toHaveValue('Rua Nova');
    });

    it('um envio novo inválido apaga a mensagem anterior', async () => {
      const { user } = open({ update: () => failure(409, 'CODE_NOVO') });
      await user.click(await button(SAVE));
      await alertWith('Não foi possível salvar o perfil. Tente de novo.');
      await fill(user, 'Rua', 'a');

      await user.click(await button(SAVE));

      await byText('A rua precisa ter de 3 a 120 caracteres.');
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
  });

  describe('aviso de e-mail não confirmado', () => {
    const NOTICE_TITLE = 'Confirme o seu e-mail';
    const NOTICE_LINK = `Enviamos um link para ${MARIA.user.email}. Abra o e-mail e confirme.`;
    const NOTICE_TEXT =
      'Só dá para criar o perfil depois da confirmação. Se você já confirmou, pode continuar.';
    const REFUSED =
      'Confirme o seu e-mail para criar o perfil. Veja o aviso no topo da página.';
    const RESEND = 'Enviar o link de novo';

    const noticeTitle = () =>
      screen.queryByRole('heading', { name: NOTICE_TITLE });
    const refusal = () => failure(403, 'EMAIL_NOT_VERIFIED');

    function openAs(emailVerified: boolean, options: Options = {}) {
      const app = open({ role: false, ...options });
      app.current.emailVerified = emailVerified;
      return app;
    }

    it('com emailVerified false, mostra o aviso abaixo da frase de apoio, fora do formulário, sem travar o botão', async () => {
      openAs(false);

      const heading = await present(noticeTitle);

      expect(screen.queryByText(NOTICE_LINK)).toBeInTheDocument();
      expect(screen.queryByText(NOTICE_TEXT)).toBeInTheDocument();
      await button(RESEND);
      expect(
        screen.getByText(/Defina seu preço/).compareDocumentPosition(heading),
      ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
      const form = screen.getByRole('form', { name: NEW_TITLE });
      expect(form).not.toContainElement(heading);
      expect(heading.compareDocumentPosition(form)).toBe(
        Node.DOCUMENT_POSITION_FOLLOWING,
      );
      expect(await button(CREATE)).toBeEnabled();
    });

    it('com emailVerified true, não mostra o aviso', async () => {
      openAs(true);

      await button(CREATE);

      expect(noticeTitle()).not.toBeInTheDocument();
    });

    it('na edição, não mostra o aviso', async () => {
      openAs(false, { role: true });

      await button(SAVE);

      expect(noticeTitle()).not.toBeInTheDocument();
    });

    it('no 403, mostra a mensagem, mantém o preenchido e não busca o usuário de novo', async () => {
      const { user, me, queryClient } = openAs(false, { create: refusal });
      await fillAll(user);
      const before = me.calls();

      await user.click(await button(CREATE));

      await alertWith(REFUSED);
      await waitFor(() => expect(queryClient.isFetching()).toBe(0));
      expect(me.calls()).toBe(before);
      expect(textbox('Preço da avaliação')).toHaveValue('150');
      expect(textbox('Rua')).toHaveValue(' Rua das Oficinas ');
      expect(textbox('Sobre você')).toHaveValue(`  ${BIO}  `);
      expect(chip(CITY_GROUP, 'Boituva')).toHaveAttribute(
        'aria-pressed',
        'true',
      );
      expect(chip('Especialidades', 'Motor')).toHaveAttribute(
        'aria-pressed',
        'true',
      );
    });

    it('com o usuário em cache confirmado, o 403 traz o aviso', async () => {
      const { user } = openAs(true, { create: refusal });
      await fillAll(user);
      expect(noticeTitle()).not.toBeInTheDocument();

      await user.click(await button(CREATE));

      await present(noticeTitle);
    });

    it('o aviso do 403 continua quando a mensagem do envio sai', async () => {
      const { user } = openAs(true, { create: refusal });
      await fillAll(user);
      await user.click(await button(CREATE));
      await present(noticeTitle);

      await fill(user, 'Preço da avaliação', '200');

      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      expect(noticeTitle()).toBeInTheDocument();
    });

    it('o aviso do 403 sai quando o envio seguinte falha por outro motivo', async () => {
      let calls = 0;
      const { user } = openAs(true, {
        create: () =>
          calls++ === 0 ? refusal() : failure(500, 'INTERNAL_ERROR'),
      });
      await fillAll(user);
      await user.click(await button(CREATE));
      await present(noticeTitle);

      await user.click(await button(CREATE));

      await alertWith(SERVER_MESSAGE);
      expect(noticeTitle()).not.toBeInTheDocument();
    });

    it('com o aviso na tela e o back aceitando, cria o perfil e o aviso sai', async () => {
      const { user } = openAs(false);
      await present(noticeTitle);
      await fillAll(user);

      await user.click(await button(CREATE));

      await status(CREATED);
      await button(SAVE);
      expect(noticeTitle()).not.toBeInTheDocument();
    });

    it('com o e-mail já confirmado no pedido do link, avisa sem buscar o usuário de novo', async () => {
      const { user, me, queryClient } = openAs(false);
      const link = respondRequestVerification(() =>
        failure(409, 'EMAIL_ALREADY_VERIFIED'),
      );
      server.use(link.handler);
      const resend = await button(RESEND);
      const before = me.calls();

      await user.click(resend);

      await byText('O seu e-mail já está confirmado.');
      await waitFor(() => expect(queryClient.isFetching()).toBe(0));
      expect(me.calls()).toBe(before);
      expect(noticeTitle()).toBeInTheDocument();
    });
  });

  describe('verificação e comissão', () => {
    it('perfil não verificado mostra o selo de aviso e a frase', async () => {
      open();

      const card = within(await region('Verificação'));
      expect(card.getByText(PENDING)).toBeInTheDocument();
      expect(card.getByText(PENDING_TEXT)).toBeInTheDocument();
    });

    it('perfil verificado mostra o selo, sem o aviso', async () => {
      open({ profile: myInspectorProfile({ verified: true }) });

      const card = within(await region('Verificação'));
      expect(card.getByText(VERIFIED)).toBeInTheDocument();
      expect(screen.queryByText(PENDING)).not.toBeInTheDocument();
      expect(screen.queryByText(PENDING_TEXT)).not.toBeInTheDocument();
    });

    it('na criação, a frase aparece antes do botão', async () => {
      open({ role: false });

      const submit = await button(CREATE);
      const sentence = await byText(PENDING_TEXT);
      expect(
        sentence.compareDocumentPosition(submit) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });

    it('explica, no preço, que o valor é recebido inteiro', async () => {
      open({ role: false });

      await button(CREATE);
      expect(textbox('Preço da avaliação')).toHaveAccessibleDescription(
        FULL_PRICE,
      );
    });

    it('não mostra comissão nem repasse', async () => {
      open({
        profile: myInspectorProfile({
          basePriceCents: 15000,
          platformFeeBps: 1000,
          estimatedPayoutCents: 13500,
        }),
      });

      await button(SAVE);
      expect(document.body).not.toHaveTextContent('R$ 135');
      expect(document.body).not.toHaveTextContent(/comissão|repasse/i);
      expect(document.body).not.toHaveTextContent('135');
      expect(document.body).not.toHaveTextContent('10%');
    });
  });

  describe('prévia', () => {
    it('mostra o nome, o bairro e o preço digitados', async () => {
      const { user } = open({ role: false });
      await button(CREATE);
      await fill(user, 'Bairro', 'Vila Nova');
      await fill(user, 'Preço da avaliação', '180');

      const preview = await region(PREVIEW);
      expect(preview).toHaveTextContent(MARIA.user.name);
      expect(preview).toHaveTextContent('Vila Nova');
      expect(preview).toHaveTextContent('R$ 180');
    });

    it('omite o preço e o bairro inválidos', async () => {
      const { user } = open({ role: false });
      await button(CREATE);
      await fill(user, 'Bairro', 'Q');
      await fill(user, 'Preço da avaliação', '9.999');

      const preview = await region(PREVIEW);
      expect(preview).toHaveTextContent(MARIA.user.name);
      expect(preview).not.toHaveTextContent('Q');
      expect(preview).not.toHaveTextContent('R$');
    });

    it('com o nome só de espaços, mostra "Seu nome" e não o e-mail', async () => {
      const { current } = open({ role: false });
      current.name = '   ';
      await button(CREATE);

      const preview = await region(PREVIEW);
      expect(preview).toHaveTextContent('Seu nome');
      expect(preview).not.toHaveTextContent(MARIA.user.email);
    });

    it('o cartão da prévia não é um botão', async () => {
      open();

      const preview = await region(PREVIEW);
      expect(preview).toHaveTextContent('João Lima');
      expect(within(preview).queryByRole('button')).not.toBeInTheDocument();
    });
  });
});
