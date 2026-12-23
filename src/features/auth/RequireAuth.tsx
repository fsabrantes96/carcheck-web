import { Navigate, Outlet, useLocation } from 'react-router';
import { Button } from '../../components/Button';
import { LoadingState } from '../../components/LoadingState';
import { useCurrentUser } from './currentUser';
import { loginPathFrom } from './safeRedirect';

/**
 * Layout das rotas que exigem sessão. Sem sessão, manda para o login com o
 * caminho atual no from. Com sessão, espera o /auth/me; um 401 dele derruba
 * a sessão pelo onUnauthorized (registerSessionHandlers).
 */
export function RequireAuth() {
  const location = useLocation();
  const { hasSession, isPending, isError, refetch, isFetching } =
    useCurrentUser();

  if (!hasSession) {
    const from = `${location.pathname}${location.search}${location.hash}`;
    return <Navigate to={loginPathFrom(from)} replace />;
  }

  if (isPending) return <LoadingState />;

  if (isError) {
    return (
      <main className="mx-auto flex max-w-md flex-col gap-4 p-6">
        <p role="alert" className="text-body text-danger">
          Não foi possível carregar sua sessão. Verifique sua conexão e tente de
          novo.
        </p>
        <div>
          <Button onClick={() => void refetch()} disabled={isFetching}>
            Tentar de novo
          </Button>
        </div>
      </main>
    );
  }

  return <Outlet />;
}
