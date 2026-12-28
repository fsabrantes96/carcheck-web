import { act, screen, waitFor } from '@testing-library/react';
import { HttpResponse } from 'msw';
import {
  ADMINA,
  errorBody,
  JOAO,
  MARIA,
  meBySession,
  respondConfirmEmail,
  respondMe,
  respondRequestVerification,
} from '../test/api';
import { renderApp } from '../test/renderApp';
import { server } from '../test/server';
import { serverSession } from '../test/serverSession';
import { clearSession, openSession } from '../test/session';

describe('HomePage', () => {
  beforeEach(() => {
    clearSession();
  });

  it('tem o link "Ver anúncios" para a lista pública', async () => {
    openSession(MARIA);
    server.use(respondMe(MARIA.user).handler);

    renderApp('/');

    expect(
      await screen.findByRole('link', { name: 'Ver anúncios' }),
    ).toHaveAttribute('href', '/anuncios');
  });

  it.each([
    ['sem a role', MARIA, 'Quero ser avaliador'],
    ['com a role', JOAO, 'Meu perfil de avaliador'],
  ])('%s, tem o link para o perfil de avaliador', async (_, account, name) => {
    openSession(account);
    server.use(respondMe(account.user).handler);

    renderApp('/');

    await waitFor(() =>
      expect(screen.queryByRole('link', { name })).not.toBeNull(),
    );
    expect(screen.getByRole('link', { name })).toHaveAttribute(
      'href',
      '/perfil-avaliador',
    );
  });

  it('com a role ADMIN, tem o link "Verificar avaliadores"', async () => {
    openSession(ADMINA);
    server.use(respondMe(ADMINA.user).handler);

    renderApp('/');

    expect(
      await screen.findByRole('link', { name: 'Verificar avaliadores' }),
    ).toHaveAttribute('href', '/admin/avaliadores');
  });

  it.each([
    ['um usuário comum', MARIA, 'Quero ser avaliador'],
    ['um avaliador', JOAO, 'Meu perfil de avaliador'],
  ])(
    'para %s, não tem o link "Verificar avaliadores"',
    async (_, account, profile) => {
      openSession(account);
      server.use(respondMe(account.user).handler);

      renderApp('/');

      await screen.findByRole('link', { name: profile });
      expect(
        screen.queryByRole('link', { name: 'Verificar avaliadores' }),
      ).toBeNull();
    },
  );

  describe('aviso de e-mail não confirmado', () => {
    const UNVERIFIED = { user: { ...MARIA.user, emailVerified: false } };
    const TITLE = 'Confirme o seu e-mail';

    it('com emailVerified false, mostra o aviso com o e-mail da conta acima dos botões', async () => {
      openSession(UNVERIFIED);
      server.use(meBySession());

      renderApp('/');

      const title = await screen.findByRole('heading', { name: TITLE });
      expect(
        screen.getByText(
          `Enviamos um link para ${MARIA.user.email}. Abra o e-mail e confirme.`,
        ),
      ).toBeInTheDocument();
      expect(
        title.compareDocumentPosition(
          screen.getByRole('button', { name: 'Sair' }),
        ) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });

    it('diz o que não dá para fazer sem a confirmação', async () => {
      openSession(UNVERIFIED);
      server.use(meBySession());

      renderApp('/');

      await screen.findByRole('heading', { name: TITLE });
      expect(
        screen.queryByText(
          'Sem a confirmação, não dá para publicar anúncio, pedir avaliação nem criar perfil de avaliador.',
        ),
      ).toBeInTheDocument();
    });

    it('com emailVerified true, não mostra nada', async () => {
      openSession(MARIA);
      server.use(meBySession());

      renderApp('/');

      await screen.findByText(/Maria Souza/);
      expect(screen.queryByRole('heading', { name: TITLE })).toBeNull();
      expect(
        screen.queryByRole('button', { name: 'Enviar o link de novo' }),
      ).toBeNull();
    });

    it('envia o link de novo pelo aviso', async () => {
      openSession(UNVERIFIED);
      const resend = respondRequestVerification();
      server.use(meBySession(), resend.handler);
      const { user } = renderApp('/');

      await user.click(
        await screen.findByRole('button', { name: 'Enviar o link de novo' }),
      );

      expect(
        await screen.findByText(
          'Enviamos um link novo. Ele chega em instantes.',
        ),
      ).toBeInTheDocument();
      expect(resend.requests).toHaveLength(1);
    });

    it('com o e-mail já confirmado no pedido do link, busca o usuário e o aviso sai', async () => {
      openSession(UNVERIFIED);
      const resend = respondRequestVerification(() => {
        serverSession.start({ ...UNVERIFIED.user, emailVerified: true });
        return HttpResponse.json(
          errorBody(409, 'EMAIL_ALREADY_VERIFIED', 'E-mail já confirmado'),
          { status: 409 },
        );
      });
      server.use(meBySession(), resend.handler);
      const { user } = renderApp('/');

      await user.click(
        await screen.findByRole('button', { name: 'Enviar o link de novo' }),
      );

      await waitFor(() =>
        expect(screen.queryByRole('heading', { name: TITLE })).toBeNull(),
      );
    });

    it('com a sessão vencida (401) no envio do link, vai para o login com o from', async () => {
      openSession(UNVERIFIED);
      const resend = respondRequestVerification(() => {
        serverSession.end();
        return HttpResponse.json(
          errorBody(401, 'UNAUTHENTICATED', 'Token inválido'),
          { status: 401 },
        );
      });
      server.use(meBySession(), resend.handler);
      const { user, currentPath } = renderApp('/');

      await user.click(
        await screen.findByRole('button', { name: 'Enviar o link de novo' }),
      );

      await waitFor(() => expect(currentPath()).toBe('/login?from=%2F'));
    });

    it('o aviso some depois de confirmar o e-mail', async () => {
      openSession(UNVERIFIED);
      const confirm = respondConfirmEmail(() => {
        serverSession.start({ ...UNVERIFIED.user, emailVerified: true });
        return undefined;
      });
      server.use(meBySession(), confirm.handler);
      const { user, router } = renderApp('/');
      await screen.findByRole('heading', { name: TITLE });
      await act(() =>
        router.navigate('/confirmar-email#codigo=codigo-ficticio'),
      );
      await user.click(
        await screen.findByRole('button', { name: 'Confirmar e-mail' }),
      );

      await user.click(
        await screen.findByRole('link', { name: 'Ir para a página inicial' }),
      );

      await screen.findByText(/Maria Souza/);
      await waitFor(() =>
        expect(screen.queryByRole('heading', { name: TITLE })).toBeNull(),
      );
    });
  });
});
