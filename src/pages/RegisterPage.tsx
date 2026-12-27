import { useMutation } from '@tanstack/react-query';
import { useRef, useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { api, unwrap } from '../api/client';
import { hasCode } from '../api/errors';
import type { components } from '../api/schema';
import { sessionMarker } from '../api/sessionMarker';
import { Button } from '../components/Button';
import { TextField } from '../components/TextField';
import { TextLink } from '../components/TextLink';
import { FORGOT_PASSWORD_PATH } from '../features/auth/accountLinkPaths';
import type { RegisteredState } from '../features/auth/registeredState';
import { registerErrorMessage } from '../features/auth/registerErrorMessage';
import {
  normalizeRegister,
  validateRegister,
  type RegisterFieldErrors,
} from '../features/auth/registerValidation';
import { LOGIN_PATH } from '../features/auth/safeRedirect';

type RegisterDto = components['schemas']['RegisterDto'];

const TITLE_ID = 'register-title';

const FIELDS = [
  { name: 'name', label: 'Nome', type: 'text', autoComplete: 'name' },
  { name: 'email', label: 'E-mail', type: 'email', autoComplete: 'email' },
  {
    name: 'password',
    label: 'Senha',
    type: 'password',
    autoComplete: 'new-password',
  },
] as const;

export function RegisterPage() {
  const navigate = useNavigate();
  const [values, setValues] = useState<RegisterDto>({
    name: '',
    email: '',
    password: '',
  });
  const [fieldErrors, setFieldErrors] = useState<RegisterFieldErrors>({});
  // O isPending só muda no próximo render: sem esta trava, dois submits
  // seguidos fariam dois POST, e o segundo daria 409 depois do 201.
  const sending = useRef(false);

  const register = useMutation({
    // Sem nova tentativa automática: o back aceita 5 cadastros por minuto
    // por IP, e repetir um POST que criou a conta daria 409.
    retry: false,
    // As variables da mutation têm a senha: sem tempo de cache, a mutation
    // sai do MutationCache quando a tela desmonta ou, se o envio estiver em
    // andamento, quando ele termina.
    gcTime: 0,
    // No modo padrão, offline a mutation fica pausada: a tela travaria em
    // "Criando conta…" e a senha sairia sozinha quando a rede voltasse.
    networkMode: 'always',
    mutationFn: (body: RegisterDto) =>
      unwrap(api.POST('/auth/register', { body })),
    onError: () => {
      sending.current = false;
    },
  });

  const submitting = register.isPending || register.isSuccess;

  // Com sessão aberta não há o que cadastrar. Basta a marca: se a sessão não
  // valer mais, a rota protegida resolve.
  if (sessionMarker.get() !== null) return <Navigate to="/" replace />;

  function handleChange(field: keyof RegisterDto, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || sending.current) return;

    const errors = validateRegister(values);
    setFieldErrors(errors);
    const firstInvalid = FIELDS.find(({ name }) => errors[name]);
    if (firstInvalid) {
      // O erro do envio anterior não vale para o que foi corrigido.
      register.reset();
      const input = event.currentTarget.elements.namedItem(firstInvalid.name);
      if (input instanceof HTMLInputElement) input.focus();
      return;
    }

    sending.current = true;
    register.mutate(normalizeRegister(values), {
      // Aqui, e não no useMutation: este só roda com a tela montada, então
      // quem saiu dela durante o envio não é levado para o login.
      onSuccess: ({ email }) => {
        const state: RegisteredState = { registeredEmail: email };
        void navigate(LOGIN_PATH, { replace: true, state });
      },
    });
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 p-6">
      <h1 id={TITLE_ID} className="text-title-1 text-ink">
        Criar conta
      </h1>
      {/* method="post": se o JavaScript falhar, a senha vai no corpo, não na
          URL. noValidate: as mensagens são as da tela, em pt-BR. */}
      <form
        method="post"
        noValidate
        aria-labelledby={TITLE_ID}
        onSubmit={handleSubmit}
        className="flex flex-col gap-4"
      >
        {FIELDS.map(({ name, label, type, autoComplete }) => {
          const id = `register-${name}`;
          const error = fieldErrors[name];
          // Sem maxLength: cortaria em silêncio uma senha colada.
          return (
            <TextField
              key={name}
              id={id}
              label={label}
              name={name}
              type={type}
              autoComplete={autoComplete}
              required
              error={error}
              value={values[name]}
              onChange={(event) => handleChange(name, event.target.value)}
            />
          );
        })}
        {register.isError && (
          <p role="alert" className="text-body text-danger">
            {registerErrorMessage(register.error)}
          </p>
        )}
        {hasCode(register.error, 'EMAIL_ALREADY_REGISTERED') && (
          <TextLink to={FORGOT_PASSWORD_PATH}>Esqueci minha senha</TextLink>
        )}
        <Button type="submit" disabled={submitting}>
          Criar conta
        </Button>
        {/* Sempre na página, para o leitor de tela anunciar a mudança. */}
        <p role="status" className="min-h-6 text-caption text-ink-muted">
          {submitting ? 'Criando conta…' : ''}
        </p>
      </form>
      <TextLink to={LOGIN_PATH}>Já tenho conta</TextLink>
    </main>
  );
}
