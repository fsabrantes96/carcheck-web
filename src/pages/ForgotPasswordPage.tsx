import { useMutation } from '@tanstack/react-query';
import { useRef, useState, type FormEvent } from 'react';
import { api, unwrap } from '../api/client';
import type { components } from '../api/schema';
import { Button } from '../components/Button';
import { TextField } from '../components/TextField';
import { TextLink } from '../components/TextLink';
import { focusOnMount } from '../features/appointments/focusOnMount';
import { accountErrorMessage } from '../features/auth/accountErrorMessage';
import { emailError } from '../features/auth/registerValidation';
import { LOGIN_PATH } from '../features/auth/safeRedirect';

type RequestPasswordResetDto = components['schemas']['RequestPasswordResetDto'];

const TITLE_ID = 'forgot-password-title';
const GENERIC_MESSAGE = 'Não foi possível enviar o link. Tente de novo.';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [fieldError, setFieldError] = useState<string>();
  // Voltando pelo "Pedir outro link", o botão com o foco saiu da tela: ele vai
  // para o campo.
  const [askedAgain, setAskedAgain] = useState(false);
  // O isPending só muda no próximo render: sem esta trava, dois submits
  // seguidos fariam dois POST.
  const sending = useRef(false);

  const request = useMutation({
    retry: false,
    gcTime: 0,
    // No modo padrão, offline o pedido sairia sozinho quando a rede voltasse.
    networkMode: 'always',
    mutationFn: (body: RequestPasswordResetDto) =>
      unwrap(api.POST('/auth/password-reset/request', { body })),
    onSettled: () => {
      sending.current = false;
    },
  });

  const submitting = request.isPending;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current) return;

    const trimmed = email.trim();
    const error = emailError(trimmed);
    setFieldError(error);
    if (error !== undefined) {
      // O erro do envio anterior não vale para o que foi corrigido.
      request.reset();
      const input = event.currentTarget.elements.namedItem('email');
      if (input instanceof HTMLInputElement) input.focus();
      return;
    }

    sending.current = true;
    request.mutate({ email: trimmed });
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 p-6">
      <h1 id={TITLE_ID} className="text-title-1 text-ink">
        Esqueci minha senha
      </h1>
      {request.isSuccess ? (
        <>
          {/* A mesma resposta com ou sem conta: a tela nunca diz se há. */}
          <div
            ref={focusOnMount}
            tabIndex={-1}
            role="status"
            className="flex flex-col gap-2 rounded-xl bg-verified-soft p-4 text-body text-ink"
          >
            <p>
              Se este e-mail tiver uma conta, o link chega em instantes. Ele
              vale por 1 hora.
            </p>
            <p>
              Não chegou? Veja a caixa de spam ou peça outro depois de um
              minuto.
            </p>
          </div>
          <Button
            variant="secondary"
            onClick={() => {
              setAskedAgain(true);
              request.reset();
            }}
          >
            Pedir outro link
          </Button>
        </>
      ) : (
        <>
          <p className="text-body text-ink">
            Informe o e-mail da sua conta para receber um link e criar uma senha
            nova.
          </p>
          <form
            method="post"
            noValidate
            aria-labelledby={TITLE_ID}
            onSubmit={handleSubmit}
            className="flex flex-col gap-4"
          >
            <TextField
              id="forgot-password-email"
              label="E-mail"
              name="email"
              type="email"
              autoComplete="username"
              required
              autoFocus={askedAgain}
              error={fieldError}
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setFieldError(undefined);
              }}
            />
            {request.isError && (
              <p role="alert" className="text-body text-danger">
                {accountErrorMessage(request.error, GENERIC_MESSAGE)}
              </p>
            )}
            <Button type="submit" disabled={submitting}>
              {submitting ? 'Enviando…' : 'Enviar link'}
            </Button>
          </form>
        </>
      )}
      <TextLink to={LOGIN_PATH}>Voltar para o login</TextLink>
    </main>
  );
}
