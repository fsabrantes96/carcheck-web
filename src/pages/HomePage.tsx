import { Button } from '../components/Button';
import { ButtonLink } from '../components/ButtonLink';
import { TextLink } from '../components/TextLink';
import { useCurrentUser } from '../features/auth/currentUser';
import { useLogout } from '../features/auth/useLogout';
import { INSPECTOR_PROFILE_PATH } from '../features/inspectors/inspectorProfilePaths';

export function HomePage() {
  // Rota protegida: o RequireAuth só renderiza esta página com o usuário
  // já carregado.
  const { data: currentUser } = useCurrentUser();
  const logout = useLogout();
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
      <div className="flex gap-3">
        <ButtonLink to="/anuncios">Ver anúncios</ButtonLink>
        <Button variant="secondary" onClick={() => void logout()}>
          Sair
        </Button>
      </div>
    </main>
  );
}
