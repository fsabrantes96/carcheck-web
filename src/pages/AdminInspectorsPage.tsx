import { SiteHeader } from '../components/SiteHeader';
import { AdminInspectors } from '../features/admin/AdminInspectors';
import { AdminOnly } from '../features/admin/AdminOnly';
import { useCurrentUser } from '../features/auth/currentUser';

/**
 * Verificar avaliadores (exige login). Sem a role ADMIN, nenhuma rota de
 * administrador é chamada.
 */
export function AdminInspectorsPage() {
  // O RequireAuth só renderiza a página com o usuário já carregado.
  const { data: currentUser } = useCurrentUser();
  const isAdmin = currentUser?.roles.includes('ADMIN') ?? false;

  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex max-w-312 flex-col gap-5 px-6 py-6">
        <h1 className="text-title-1 text-ink">Verificar avaliadores</h1>
        {isAdmin ? <AdminInspectors /> : <AdminOnly />}
      </main>
    </>
  );
}
