import { Button } from '../components/Button';
import { ButtonLink } from '../components/ButtonLink';
import { TextLink } from '../components/TextLink';
import { ACCOUNT_DATA_PATH } from '../features/account/accountDataPaths';
import { ADMIN_INSPECTORS_PATH } from '../features/admin/adminInspectorsPaths';
import { useCurrentUser } from '../features/auth/currentUser';
import { UnverifiedEmailNotice } from '../features/auth/UnverifiedEmailNotice';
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
        <div className="flex flex-wrap gap-4">
          <TextLink to={INSPECTOR_PROFILE_PATH}>
            {currentUser.roles.includes('INSPECTOR')
              ? 'Meu perfil de avaliador'
              : 'Quero ser avaliador'}
          </TextLink>
          <TextLink to={ACCOUNT_DATA_PATH}>Meus dados</TextLink>
          {currentUser.roles.includes('ADMIN') && (
            <TextLink to={ADMIN_INSPECTORS_PATH}>
              Verificar avaliadores
            </TextLink>
          )}
        </div>
      )}
      {failed && (
        <p role="alert" className="text-body text-danger">
          {LOGOUT_FAILED_MESSAGE}
        </p>
      )}
      <UnverifiedEmailNotice user={currentUser} refreshOnAlreadyVerified>
        Sem a confirmação, não dá para publicar anúncio, pedir avaliação nem
        criar perfil de avaliador.
      </UnverifiedEmailNotice>
      <div className="flex gap-3">
        <ButtonLink to="/anuncios">Ver anúncios</ButtonLink>
        <Button variant="secondary" onClick={logout} disabled={pending}>
          {pending ? 'Saindo…' : 'Sair'}
        </Button>
      </div>
    </main>
  );
}
