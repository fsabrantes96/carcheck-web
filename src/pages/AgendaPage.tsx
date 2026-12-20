import { SiteHeader } from '../components/SiteHeader';
import { TextLink } from '../components/TextLink';
import { AgendaWeek } from '../features/agenda/AgendaWeek';
import { MY_APPOINTMENTS_PATH } from '../features/appointments/appointmentsPaths';
import { useCurrentUser } from '../features/auth/currentUser';

/**
 * Agenda do avaliador (exige login). Sem o papel INSPECTOR, nenhuma consulta
 * de agendamentos é feita.
 */
export function AgendaPage() {
  // O RequireAuth só renderiza a página com o usuário já carregado.
  const { data: currentUser } = useCurrentUser();
  const isInspector = currentUser?.roles.includes('INSPECTOR') ?? false;

  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex max-w-312 flex-col gap-5 px-6 py-6">
        <h1 className="text-title-1 text-ink">Minha agenda</h1>
        {isInspector ? (
          <AgendaWeek />
        ) : (
          <>
            <p className="text-body text-ink-muted">
              Esta página é para avaliadores.
            </p>
            <TextLink to={MY_APPOINTMENTS_PATH}>Meus agendamentos</TextLink>
          </>
        )}
      </main>
    </>
  );
}
