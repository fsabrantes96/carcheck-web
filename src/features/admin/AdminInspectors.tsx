import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import type { AdminInspectorStatus } from '../../api/enums';
import { hasCode } from '../../api/errors';
import { Button } from '../../components/Button';
import { LoadingState } from '../../components/LoadingState';
import { Pagination } from '../../components/Pagination';
import { appointmentsErrorMessage } from '../appointments/appointmentsErrorMessage';
import { focusOnMount } from '../appointments/focusOnMount';
import { MAX_PAGE } from '../listings/listingsParams';
import { AdminInspectorCard } from './AdminInspectorCard';
import {
  adminInspectorsPath,
  parseAdminInspectorsParams,
} from './adminInspectorsPaths';
import { adminInspectorsQuery } from './adminInspectorsQuery';
import { AdminOnly } from './AdminOnly';
import { useAdminInspectorActions, viewKey } from './useAdminInspectorActions';

const ERROR_MESSAGE =
  'Não foi possível carregar os avaliadores. Tente de novo.';

const TABS: {
  status: AdminInspectorStatus;
  label: string;
  empty: string;
}[] = [
  {
    status: 'PENDING',
    label: 'Aguardando',
    empty: 'Nenhum perfil aguardando verificação.',
  },
  {
    status: 'VERIFIED',
    label: 'Verificados',
    empty: 'Nenhum avaliador verificado.',
  },
];

/** As abas são links, no visual das abas de agendamentos. */
function Tabs({ status }: { status: AdminInspectorStatus }) {
  return (
    <nav
      aria-label="Situação dos avaliadores"
      className="flex flex-wrap gap-x-5 border-b border-line"
    >
      {TABS.map((tab) => (
        <Link
          key={tab.status}
          to={adminInspectorsPath(tab.status)}
          aria-current={tab.status === status ? 'page' : undefined}
          className={`border-b-2 py-2 text-body-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
            tab.status === status
              ? 'border-primary text-primary'
              : 'border-transparent text-ink-muted'
          }`}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}

/** A lista de perfis da aba e da página da URL. Só para quem é ADMIN. */
export function AdminInspectors() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { status, page } = parseAdminInspectorsParams(searchParams);
  const { data, error, isError, isPending, isFetching, refetch } = useQuery(
    adminInspectorsQuery(status, page),
  );
  const actions = useAdminInspectorActions(status, page);
  const { follow, outcome, confirming, sending, kept } = actions;
  // O 403 fica: uma busca seguinte que falhe por outro motivo não traz a
  // lista em cache de volta.
  const [listForbidden, setListForbidden] = useState(false);
  if (!listForbidden && hasCode(error, 'FORBIDDEN')) setListForbidden(true);
  const forbidden = actions.forbidden || listForbidden;

  const totalPages = data
    ? Math.min(MAX_PAGE, Math.ceil(data.total / Math.max(data.limit, 1)))
    : 0;
  // O último item da página saiu: vai para a última que existe.
  const pastTheEnd =
    data !== undefined &&
    data.items.length === 0 &&
    totalPages > 0 &&
    page > totalPages;

  useEffect(() => {
    if (!pastTheEnd) return;
    follow(viewKey(status, totalPages));
    void navigate(adminInspectorsPath(status, totalPages), { replace: true });
  }, [pastTheEnd, status, totalPages, navigate, follow]);

  return (
    <>
      {!forbidden && outcome?.type === 'success' && (
        <p
          role="status"
          tabIndex={-1}
          ref={focusOnMount}
          className="rounded-xl bg-verified-soft p-4 text-body text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {outcome.message}
        </p>
      )}

      {!forbidden && outcome?.type === 'changed' && (
        <p
          role="alert"
          tabIndex={-1}
          ref={focusOnMount}
          className="text-body text-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          {outcome.message}
        </p>
      )}

      <Tabs status={status} />

      {forbidden ? (
        <AdminOnly announce={actions.forbidden} />
      ) : (
        <>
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

          {data && data.total === 0 && (
            <p className="text-body text-ink-muted">
              {TABS.find((tab) => tab.status === status)?.empty}
            </p>
          )}

          {data && data.items.length > 0 && (
            <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-6">
              {data.items.map((item) => (
                <li key={item.id} className="min-w-0">
                  <AdminInspectorCard
                    inspector={item}
                    actions={{
                      confirming: confirming === item.id,
                      sending: sending === item.id,
                      busy: sending !== null,
                      kept: kept === item.id,
                      errorMessage:
                        outcome?.type === 'error' && outcome.id === item.id
                          ? outcome.message
                          : null,
                      onAsk: () => actions.ask(item.id),
                      onKeep: actions.keep,
                      onRun: (action) => actions.run(item.id, action),
                    }}
                  />
                </li>
              ))}
            </ul>
          )}

          {data && totalPages > 1 && !pastTheEnd && (
            <Pagination
              page={page}
              totalPages={totalPages}
              pathFor={(target) => adminInspectorsPath(status, target)}
            />
          )}
        </>
      )}
    </>
  );
}
