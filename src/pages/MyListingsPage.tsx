import { useQuery } from '@tanstack/react-query';
import { useLocation } from 'react-router';
import { Button } from '../components/Button';
import { ButtonLink } from '../components/ButtonLink';
import { LoadingState } from '../components/LoadingState';
import { SiteHeader } from '../components/SiteHeader';
import { appointmentsErrorMessage } from '../features/appointments/appointmentsErrorMessage';
import { focusOnMount } from '../features/appointments/focusOnMount';
import { MyListingCard } from '../features/listings/MyListingCard';
import { useListingActions } from '../features/listings/useListingActions';
import {
  isPublishedState,
  isUpdatedState,
  NEW_LISTING_PATH,
} from '../features/listings/myListingsPaths';
import {
  MY_LISTINGS_LIMIT,
  myListingsQuery,
} from '../features/listings/myListingsQuery';

const ERROR_MESSAGE = 'Não foi possível carregar seus anúncios. Tente de novo.';

function NewListingButton() {
  return <ButtonLink to={NEW_LISTING_PATH}>Novo anúncio</ButtonLink>;
}

/** O aviso de quem chegou do formulário, ou null numa visita direta. */
function arrivalNotice(state: unknown): string | null {
  if (isPublishedState(state)) return 'Anúncio publicado.';
  if (isUpdatedState(state)) return 'Anúncio atualizado.';
  return null;
}

const NOTICE_CLASS =
  'rounded-xl p-4 text-body text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

/** Os anúncios do usuário (exige login). */
export function MyListingsPage() {
  const location = useLocation();
  const { data, error, isError, isPending, isFetching, refetch } =
    useQuery(myListingsQuery());
  const actions = useListingActions();
  // O aviso de quem chegou do formulário some na primeira ação.
  const notice = actions.touched ? null : arrivalNotice(location.state);
  const { outcome } = actions;

  return (
    <>
      <SiteHeader />
      <main className="mx-auto flex max-w-312 flex-col gap-5 px-6 py-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-title-1 text-ink">Meus anúncios</h1>
          <NewListingButton />
        </div>

        {notice !== null && (
          <p
            role="status"
            tabIndex={-1}
            ref={focusOnMount}
            className={`${NOTICE_CLASS} bg-verified-soft`}
          >
            {notice}
          </p>
        )}

        {outcome?.type === 'success' && (
          <p
            role="status"
            tabIndex={-1}
            ref={focusOnMount}
            className={`${NOTICE_CLASS} bg-verified-soft`}
          >
            {outcome.message}
          </p>
        )}

        {outcome?.type === 'gone' && (
          <p
            role="alert"
            tabIndex={-1}
            ref={focusOnMount}
            className="text-body text-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {outcome.message}
          </p>
        )}

        {isError && (
          <div className="flex flex-col items-start gap-3">
            <p role="alert" className="text-body text-danger">
              {appointmentsErrorMessage(error, ERROR_MESSAGE)}
            </p>
            <Button onClick={() => void refetch()} disabled={isFetching}>
              Tentar de novo
            </Button>
          </div>
        )}

        {isPending && <LoadingState />}

        {data && data.total > data.items.length && (
          <p role="status" className="text-body text-ink-muted">
            {`Mostrando os ${MY_LISTINGS_LIMIT} anúncios mais recentes.`}
          </p>
        )}

        {data && data.items.length === 0 && (
          <div className="flex flex-col items-start gap-3">
            <p className="text-body text-ink-muted">
              Você ainda não tem anúncios.
            </p>
            <NewListingButton />
          </div>
        )}

        {data && data.items.length > 0 && (
          <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-6 lg:grid-cols-3">
            {data.items.map((item) => (
              <li key={item.id} className="min-w-0">
                <MyListingCard
                  listing={item}
                  actions={{
                    confirming:
                      actions.confirming?.id === item.id
                        ? actions.confirming.action
                        : null,
                    sending:
                      actions.sending?.id === item.id
                        ? actions.sending.action
                        : null,
                    busy: actions.sending !== null,
                    kept:
                      actions.kept?.id === item.id ? actions.kept.action : null,
                    errorMessage:
                      outcome?.type === 'error' && outcome.id === item.id
                        ? outcome.message
                        : null,
                    onAsk: (action) => actions.ask(item.id, action),
                    onKeep: actions.keep,
                    onRun: (action) => actions.run(item.id, action),
                  }}
                />
              </li>
            ))}
          </ul>
        )}
      </main>
    </>
  );
}
