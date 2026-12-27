import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { api, unwrap } from '../api/client';
import { hasCode } from '../api/errors';
import type { components } from '../api/schema';
import { sessionMarker } from '../api/sessionMarker';
import { Button } from '../components/Button';
import { TextField } from '../components/TextField';
import { TextLink } from '../components/TextLink';
import { accountErrorMessage } from '../features/auth/accountErrorMessage';
import {
  FORGOT_PASSWORD_PATH,
  INVALID_LINK_MESSAGE,
  OPEN_LINK_AGAIN_MESSAGE,
} from '../features/auth/accountLinkPaths';
import {
  forgetLinkCode,
  useForgetLinkCodeOnLeave,
  useLinkCode,
} from '../features/auth/linkCode';
import type { PasswordChangedState } from '../features/auth/passwordChangedState';
import { passwordError } from '../features/auth/registerValidation';
import { LOGIN_PATH } from '../features/auth/safeRedirect';
import { endSessionInThisBrowser } from '../features/auth/useLogout';

type ResetPasswordDto = components['schemas']['ResetPasswordDto'];

const TITLE_ID = 'new-password-title';
const MISMATCH_MESSAGE = 'As senhas não são iguais.';
const VALIDATION_MESSAGE = 'Confira a senha informada.';
const GENERIC_MESSAGE = 'Não foi possível trocar a senha. Tente de novo.';

const FIELDS = [
  { name: 'password', label: 'Nova senha' },
  { name: 'repeated', label: 'Repita a nova senha' },
] as const;

type Values = Record<(typeof FIELDS)[number]['name'], string>;
type Errors = Partial<Values>;

const EMPTY: Values = { password: '', repeated: '' };

function validate({ password, repeated }: Values): Errors {
  return {
    password: passwordError(password),
    repeated:
      password === repeated ? passwordError(repeated) : MISMATCH_MESSAGE,
  };
}

function errorMessage(error: unknown): string {
  if (hasCode(error, 'VALIDATION_FAILED')) return VALIDATION_MESSAGE;
  return accountErrorMessage(error, GENERIC_MESSAGE);
}

export function NewPasswordPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  // O isPending só muda no próximo render: sem esta trava, dois submits
  // seguidos fariam dois POST.
  const sending = useRef(false);

  const reset = useMutation({
    retry: false,
    // As variables têm a senha: a mutation sai do cache quando a tela
    // desmonta.
    gcTime: 0,
    // No modo padrão, offline a senha sairia sozinha quando a rede voltasse.
    networkMode: 'always',
    mutationFn: async (body: ResetPasswordDto) => {
      await unwrap(api.POST('/auth/password-reset/confirm', { body }));
      forgetLinkCode('new-password', body.token);
      // Aqui, e não no mutate: roda mesmo que a pessoa tenha saído da tela.
      if (sessionMarker.get() !== null) {
        await endSessionInThisBrowser(queryClient);
      }
    },
    onError: (error, { token }) => {
      sending.current = false;
      if (hasCode(error, 'LINK_INVALID')) {
        forgetLinkCode('new-password', token);
      }
    },
  });

  useForgetLinkCodeOnLeave('new-password');
  const code = useLinkCode('new-password', () => {
    sending.current = false;
    reset.reset();
    setValues(EMPTY);
    setErrors({});
  });

  const submitting = reset.isPending || reset.isSuccess;

  function handleSubmit(
    event: FormEvent<HTMLFormElement>,
    token: string,
  ): void {
    event.preventDefault();
    if (sending.current) return;

    const invalid = validate(values);
    setErrors(invalid);
    const firstInvalid = FIELDS.find(({ name }) => invalid[name]);
    if (firstInvalid) {
      // O erro do envio anterior não vale para o que foi corrigido.
      reset.reset();
      const input = event.currentTarget.elements.namedItem(firstInvalid.name);
      if (input instanceof HTMLInputElement) input.focus();
      return;
    }

    sending.current = true;
    reset.mutate(
      { token, password: values.password },
      {
        // Aqui, e não no useMutation: quem saiu da tela não é levado para o
        // login.
        onSuccess: () => {
          const state: PasswordChangedState = { passwordChanged: true };
          void navigate(LOGIN_PATH, { replace: true, state });
        },
      },
    );
  }

  function newLink() {
    return <TextLink to={FORGOT_PASSWORD_PATH}>Pedir um link novo</TextLink>;
  }

  function content() {
    if (hasCode(reset.error, 'LINK_INVALID')) {
      return (
        <>
          <p role="alert" className="text-body text-danger">
            {INVALID_LINK_MESSAGE}
          </p>
          {newLink()}
        </>
      );
    }

    // Depois do 204 o código já saiu da memória: o formulário fica até o login
    // abrir.
    const token = code ?? reset.variables?.token;
    if (token === undefined) {
      return (
        <>
          <p className="text-body text-ink">{OPEN_LINK_AGAIN_MESSAGE}</p>
          {newLink()}
        </>
      );
    }

    return (
      // method="post": se o JavaScript falhar, a senha vai no corpo, não na
      // URL. noValidate: as mensagens são as da tela, em pt-BR.
      <form
        method="post"
        noValidate
        aria-labelledby={TITLE_ID}
        onSubmit={(event) => handleSubmit(event, token)}
        className="flex flex-col gap-4"
      >
        {FIELDS.map(({ name, label }) => (
          // Sem maxLength: cortaria em silêncio uma senha colada.
          <TextField
            key={name}
            id={`new-password-${name}`}
            label={label}
            name={name}
            type="password"
            autoComplete="new-password"
            required
            error={errors[name]}
            value={values[name]}
            onChange={(event) => {
              const { value } = event.target;
              setValues((current) => ({ ...current, [name]: value }));
              setErrors((current) => ({ ...current, [name]: undefined }));
            }}
          />
        ))}
        <p className="text-caption text-ink-muted">
          Depois da troca, todos os aparelhos saem da sua conta.
        </p>
        {reset.isError && (
          <p role="alert" className="text-body text-danger">
            {errorMessage(reset.error)}
          </p>
        )}
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Trocando…' : 'Trocar senha'}
        </Button>
      </form>
    );
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 p-6">
      <h1 id={TITLE_ID} className="text-title-1 text-ink">
        Senha nova
      </h1>
      {content()}
    </main>
  );
}
