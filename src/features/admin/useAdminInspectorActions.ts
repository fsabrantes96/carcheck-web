import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback, useRef, useState } from 'react';
import { api, unwrap } from '../../api/client';
import type { AdminInspectorStatus } from '../../api/enums';
import { hasCode } from '../../api/errors';
import {
  adminActionMessage,
  PROFILE_CHANGED_MESSAGE,
  PROFILE_CHANGED_NOT_REFRESHED_MESSAGE,
  SUCCESS_MESSAGES,
  type AdminAction,
} from './adminActionMessage';
import { adminInspectorsQuery } from './adminInspectorsQuery';

/** O que a última tentativa deu, até o próximo clique numa ação. */
export type AdminOutcome =
  | { type: 'success'; message: string }
  // O perfil mudou por fora: aparece no topo, porque o cartão pode ter saído.
  | { type: 'changed'; message: string }
  | { type: 'error'; id: string; message: string };

interface ActionState {
  /** A aba e a página em que a confirmação e o aviso nasceram. */
  view: string;
  /** A aba e a página para onde a tela está indo sozinha. */
  follow: string | null;
  /** Muda a cada troca feita pela pessoa: descarta a resposta atrasada. */
  visit: number;
  confirming: { id: string; action: AdminAction } | null;
  /** O cartão que recebe o foco de volta depois do "Não". */
  kept: string | null;
  outcome: AdminOutcome | null;
}

const IDLE = { follow: null, confirming: null, kept: null, outcome: null };

interface Variables {
  id: string;
  action: AdminAction;
  status: AdminInspectorStatus;
  page: number;
  visit: number;
}

function send({ id, action }: Variables) {
  const init = { params: { path: { id } } };
  switch (action) {
    case 'verify':
      return unwrap(api.POST('/admin/inspectors/{id}/verify', init));
    case 'unverify':
      return unwrap(api.POST('/admin/inspectors/{id}/unverify', init));
  }
}

export function viewKey(status: AdminInspectorStatus, page: number): string {
  return `${status}:${page}`;
}

/**
 * Verificar e tirar a verificação. Fica na lista, e não no cartão, porque o
 * cartão sai dela no sucesso. Trocar de aba ou de página fecha a confirmação e
 * os avisos; a ida avisada por `follow`, não.
 */
export function useAdminInspectorActions(
  status: AdminInspectorStatus,
  page: number,
) {
  const queryClient = useQueryClient();
  const view = viewKey(status, page);
  const [state, setState] = useState<ActionState>({ ...IDLE, view, visit: 0 });
  const [sending, setSending] = useState<{
    id: string;
    action: AdminAction;
  } | null>(null);
  // O back tirou a role: não volta ao trocar de aba.
  const [forbidden, setForbidden] = useState(false);
  // O estado só muda no próximo render: sem esta trava, dois cliques seguidos
  // fariam dois envios.
  const lock = useRef(false);

  if (state.view !== view) {
    setState(
      view === state.follow
        ? { ...state, view, follow: null }
        : { ...IDLE, view, visit: state.visit + 1 },
    );
  }

  function finish(visit: number, outcome: AdminOutcome | null) {
    lock.current = false;
    setSending(null);
    setState((current) =>
      current.visit === visit
        ? { ...current, confirming: null, outcome }
        : current,
    );
  }

  const mutation = useMutation({
    // Offline, o modo padrão deixaria a ação pausada e a enviaria sozinha
    // quando a rede voltasse (risco 15 do audit).
    networkMode: 'always',
    gcTime: 0,
    retry: false,
    mutationFn: send,
    onSuccess: async (_, { id, action, status, page, visit }) => {
      const { queryKey } = adminInspectorsQuery(status, page);
      // Uma busca em andamento traria o perfil de volta.
      await queryClient.cancelQueries({ queryKey: ['admin'] });
      // O cartão sai já: se a busca nova falhar, ele não volta.
      queryClient.setQueryData(queryKey, (list) => {
        if (!list) return list;
        return {
          ...list,
          items: list.items.filter((item) => item.id !== id),
          total: Math.max(0, list.total - 1),
        };
      });
      void queryClient.invalidateQueries({ queryKey: ['inspectors'] });
      void queryClient.invalidateQueries({ queryKey: ['inspector-profile'] });
      await queryClient.invalidateQueries({ queryKey: ['admin'] });
      finish(visit, { type: 'success', message: SUCCESS_MESSAGES[action] });
    },
    onError: async (error, { id, action, visit }) => {
      if (hasCode(error, 'FORBIDDEN')) {
        setForbidden(true);
        finish(visit, null);
        return;
      }
      if (
        !hasCode(error, 'INVALID_STATE') &&
        !hasCode(error, 'INSPECTOR_NOT_FOUND')
      ) {
        const message = adminActionMessage(error, action);
        finish(visit, { type: 'error', id, message });
        return;
      }
      let message = PROFILE_CHANGED_MESSAGE;
      try {
        await queryClient.invalidateQueries(
          { queryKey: ['admin'] },
          { throwOnError: true },
        );
      } catch {
        message = PROFILE_CHANGED_NOT_REFRESHED_MESSAGE;
      }
      finish(visit, { type: 'changed', message });
    },
  });

  return {
    confirming: state.confirming,
    kept: state.kept,
    outcome: state.outcome,
    sending,
    forbidden,
    /** A próxima ida a esta aba e página é da própria tela. */
    follow: useCallback((target: string) => {
      setState((current) => ({ ...current, follow: target }));
    }, []),
    ask: (id: string, action: AdminAction) => {
      if (lock.current) return;
      setState((current) => ({
        ...current,
        ...IDLE,
        confirming: { id, action },
      }));
    },
    /** "Não, voltar" ou "Não, manter". */
    keep: () => {
      if (lock.current) return;
      setState((current) => ({
        ...current,
        ...IDLE,
        kept: current.confirming?.id ?? null,
      }));
    },
    /** "Sim, …": envia o que estava confirmando. */
    run: (id: string, action: AdminAction) => {
      if (lock.current) return;
      lock.current = true;
      setSending({ id, action });
      mutation.mutate({ id, action, status, page, visit: state.visit });
    },
  };
}
