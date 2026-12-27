import { Button } from '../components/Button';
import { ButtonLink } from '../components/ButtonLink';
import { TextLink } from '../components/TextLink';
import { useCurrentUser } from '../features/auth/currentUser';
import { ResendVerificationLink } from '../features/auth/ResendVerificationLink';
import { LOGOUT_FAILED_MESSAGE, useLogout } from '../features/auth/useLogout';
import { INSPECTOR_PROFILE_PATH } from '../features/inspectors/inspectorProfilePaths';

export function HomePage() {
  // Rota protegida: o RequireAuth só renderiza esta página com o usuário
  // já carregado.
  const { data: currentUser } = useCurrentUser();
  const { logout, pending, failed } = useLogout();
  const displayName = currentUser?.name.trim() || currentUser?.email;

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center gap-4 p-6">
      <h1 className="text-title-1 text-ink">CarCheck</h1>
      {displayName && (
        <p className="text-body text-ink-muted">Olá, {displayName}</p>
      )}
      {currentUser && (
        <div>
          <TextLink to={INSPECTOR_PROFILE_PATH}>
            {currentUser.roles.includes('INSPECTOR')
              ? 'Meu perfil de avaliador'
              : 'Quero ser avaliador'}
          </TextLink>
        </div>
      )}
      {failed && (
        <p role="alert" className="text-body text-danger">
          {LOGOUT_FAILED_MESSAGE}
        </p>
      )}
      {currentUser?.emailVerified === false && (
        <section
          aria-labelledby="verify-email-title"
          className="flex flex-col gap-2 rounded-xl bg-warning-soft p-4"
        >
          <h2 id="verify-email-title" className="text-body-strong text-ink">
            Confirme o seu e-mail
          </h2>
          <p className="text-body wrap-break-word text-ink">
            Enviamos um link para {currentUser.email}. Abra o e-mail e confirme.
          </p>
          <ResendVerificationLink />
        </section>
      )}
      <div className="flex gap-3">
        <ButtonLink to="/anuncios">Ver anúncios</ButtonLink>
        <Button variant="secondary" onClick={logout} disabled={pending}>
          {pending ? 'Saindo…' : 'Sair'}
        </Button>
      </div>
    </main>
  );
}
