import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import { useNavigate } from 'react-router';
import { api, unwrap } from '../api/client';
import { hasCode } from '../api/errors';
import { sessionMarker } from '../api/sessionMarker';
import { Button } from '../components/Button';
import { ButtonLink } from '../components/ButtonLink';
import { focusOnMount } from '../features/appointments/focusOnMount';
import { accountErrorMessage } from '../features/auth/accountErrorMessage';
import {
  CONFIRM_EMAIL_PATH,
  INVALID_LINK_MESSAGE,
  OPEN_LINK_AGAIN_MESSAGE,
} from '../features/auth/accountLinkPaths';
import { CURRENT_USER_KEY } from '../features/auth/currentUser';
import { forgetLinkCode, useLinkCode } from '../features/auth/linkCode';
import { ResendVerificationLink } from '../features/auth/ResendVerificationLink';
import { loginPathFrom } from '../features/auth/safeRedirect';
import { LOGOUT_FAILED_MESSAGE, useLogout } from '../features/auth/useLogout';

const GENERIC_MESSAGE = 'Não foi possível confirmar o e-mail. Tente de novo.';

/** O envio: o código e a marca da sessão que valia quando ele saiu. */
type Confirmation = { token: string; marker: string | null };

export function ConfirmEmailPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  // Só pela marca: a página é pública e não chama o /auth/me.
  const marker = sessionMarker.get();
  const { logout, pending, failed } = useLogout(
    loginPathFrom(CONFIRM_EMAIL_PATH),
  );
  // O isPending só muda no próximo render: sem esta trava, dois cliques
  // seguidos fariam dois POST.
  const sending = useRef(false);

  const confirm = useMutation({
    retry: false,
    gcTime: 0,
    // No modo padrão, offline o pedido sairia sozinho quando a rede voltasse.
    networkMode: 'always',
    mutationFn: ({ token }: Confirmation) =>
      unwrap(api.POST('/auth/email-verification/confirm', { body: { token } })),
    onSuccess: (_data, { token }) => {
      forgetLinkCode('confirm-email', token);
      void queryClient.invalidateQueries({ queryKey: CURRENT_USER_KEY });
    },
    onError: (error, { token }) => {
      sending.current = false;
      if (hasCode(error, 'LINK_INVALID')) {
        forgetLinkCode('confirm-email', token);
      }
    },
  });

  const code = useLinkCode('confirm-email', () => {
    sending.current = false;
    confirm.reset();
  });

  // O "outra conta" vale para o login em que o envio saiu: se outra aba
  // trocou de conta, o botão de confirmar volta.
  const otherAccount =
    hasCode(confirm.error, 'LINK_FROM_ANOTHER_ACCOUNT') &&
    confirm.variables?.marker === marker;

  function send(token: string) {
    if (sending.current) return;
    sending.current = true;
    confirm.mutate({ token, marker });
  }

  function content() {
    if (confirm.isSuccess) {
      return (
        <>
          <p
            ref={focusOnMount}
            tabIndex={-1}
            role="status"
            className="rounded-xl bg-verified-soft p-4 text-body text-ink"
          >
            E-mail confirmado.
          </p>
          <ButtonLink to="/">Ir para a página inicial</ButtonLink>
        </>
      );
    }

    if (hasCode(confirm.error, 'LINK_INVALID')) {
      return (
        <>
          <p role="alert" className="text-body text-danger">
            {INVALID_LINK_MESSAGE}
          </p>
          {marker !== null && <ResendVerificationLink />}
        </>
      );
    }

    if (otherAccount) {
      return (
        <>
          <p role="alert" className="text-body text-danger">
            Este link é de outra conta. Saia desta e entre com a outra para
            confirmar.
          </p>
          {failed && (
            <p role="alert" className="text-body text-danger">
              {LOGOUT_FAILED_MESSAGE}
            </p>
          )}
          <Button onClick={logout} disabled={pending}>
            {pending ? 'Saindo…' : 'Sair e entrar com a outra conta'}
          </Button>
        </>
      );
    }

    if (code === null) {
      return (
        <>
          <p className="text-body text-ink">{OPEN_LINK_AGAIN_MESSAGE}</p>
          {marker !== null && <ResendVerificationLink />}
        </>
      );
    }

    if (marker === null) {
      return (
        <>
          <p className="text-body text-ink">
            Entre na sua conta para confirmar o e-mail.
          </p>
          <Button
            onClick={() => void navigate(loginPathFrom(CONFIRM_EMAIL_PATH))}
          >
            Entrar
          </Button>
        </>
      );
    }

    return (
      <>
        <p className="text-body text-ink">
          Falta só um passo para confirmar o e-mail da sua conta.
        </p>
        {confirm.isError &&
          !hasCode(confirm.error, 'LINK_FROM_ANOTHER_ACCOUNT') && (
            <p role="alert" className="text-body text-danger">
              {accountErrorMessage(confirm.error, GENERIC_MESSAGE)}
            </p>
          )}
        <Button onClick={() => send(code)} disabled={confirm.isPending}>
          {confirm.isPending ? 'Confirmando…' : 'Confirmar e-mail'}
        </Button>
      </>
    );
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 p-6">
      <h1 className="text-title-1 text-ink">Confirmar e-mail</h1>
      {content()}
    </main>
  );
}
