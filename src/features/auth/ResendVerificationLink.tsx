import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import { api, unwrap } from '../../api/client';
import { hasCode } from '../../api/errors';
import { Button } from '../../components/Button';
import { accountErrorMessage } from './accountErrorMessage';
import { CURRENT_USER_KEY } from './currentUser';

const SENT_MESSAGE = 'Enviamos um link novo. Ele chega em instantes.';
const ALREADY_VERIFIED_MESSAGE = 'O seu e-mail já está confirmado.';
const TOO_SOON_MESSAGE =
  'Você acabou de pedir um link. Espere um minuto e tente de novo.';
const DAILY_LIMIT_MESSAGE =
  'Você já pediu links demais. Tente de novo mais tarde.';
const GENERIC_MESSAGE = 'Não foi possível enviar o link. Tente de novo.';

function errorMessage(error: unknown): string {
  if (hasCode(error, 'LINK_REQUEST_TOO_SOON')) return TOO_SOON_MESSAGE;
  if (hasCode(error, 'LINK_REQUEST_DAILY_LIMIT')) return DAILY_LIMIT_MESSAGE;
  return accountErrorMessage(error, GENERIC_MESSAGE);
}

/**
 * Pede outro link de confirmação do e-mail da conta logada. Com a conta já
 * confirmada, busca o usuário de novo, menos onde `refreshOnAlreadyVerified`
 * é false: só a frase aparece.
 */
export function ResendVerificationLink({
  refreshOnAlreadyVerified = true,
}: {
  refreshOnAlreadyVerified?: boolean;
}) {
  const queryClient = useQueryClient();
  // O isPending só muda no próximo render: sem esta trava, dois cliques
  // seguidos fariam dois POST.
  const sending = useRef(false);

  function refreshCurrentUser() {
    void queryClient.invalidateQueries({ queryKey: CURRENT_USER_KEY });
  }

  const resend = useMutation({
    retry: false,
    gcTime: 0,
    // No modo padrão, offline o pedido sairia sozinho quando a rede voltasse.
    networkMode: 'always',
    mutationFn: () => unwrap(api.POST('/auth/email-verification/request')),
    onError: (error) => {
      if (
        refreshOnAlreadyVerified &&
        hasCode(error, 'EMAIL_ALREADY_VERIFIED')
      ) {
        refreshCurrentUser();
      }
    },
    onSettled: () => {
      sending.current = false;
    },
  });

  const alreadyVerified = hasCode(resend.error, 'EMAIL_ALREADY_VERIFIED');
  let status = '';
  if (resend.isSuccess) status = SENT_MESSAGE;
  else if (alreadyVerified) status = ALREADY_VERIFIED_MESSAGE;

  function send() {
    if (sending.current) return;
    sending.current = true;
    resend.mutate();
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <Button variant="secondary" onClick={send} disabled={resend.isPending}>
        {resend.isPending ? 'Enviando…' : 'Enviar o link de novo'}
      </Button>
      {resend.isError && !alreadyVerified && (
        <p role="alert" className="text-body text-danger">
          {errorMessage(resend.error)}
        </p>
      )}
      {/* Sempre na página, para o leitor de tela anunciar a mudança. */}
      <p role="status" className="text-body text-ink">
        {status}
      </p>
    </div>
  );
}
