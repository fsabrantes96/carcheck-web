import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { api, unwrap } from '../../api/client';
import {
  LIST_REFRESH_FAILED_MESSAGE,
  LISTING_GONE_MESSAGE,
  listingActionFailure,
  listingSuccessMessage,
  refreshedListingMessage,
} from './listingActionMessage';
import type { ListingAction } from './listingActions';
import { myListingsQuery } from './myListingsQuery';

/** As ações que pedem confirmação no cartão. */
export type ListingConfirmation = Exclude<ListingAction, 'activate'>;

/** O que a última tentativa deu, até o próximo clique numa ação. */
export type ListingOutcome =
  | { type: 'success'; message: string }
  // Erro de um anúncio: aparece no cartão dele.
  | { type: 'error'; id: string; message: string }
  // O anúncio saiu da lista: aparece no topo, sem cartão.
  | { type: 'gone'; message: string };

interface ListingState {
  /** Cartão com a confirmação aberta: uma por vez na página. */
  confirming: { id: string; action: ListingConfirmation } | null;
  /** Envio em andamento, até a lista nova chegar. */
  sending: { id: string; action: ListingAction } | null;
  /** Cartão e botão que recebem o foco de volta depois do "Não". */
  kept: { id: string; action: ListingConfirmation } | null;
  outcome: ListingOutcome | null;
}

const IDLE: ListingState = {
  confirming: null,
  sending: null,
  kept: null,
  outcome: null,
};

function send(id: string, action: ListingAction) {
  const init = { params: { path: { id } } };
  switch (action) {
    case 'pause':
      return unwrap(api.POST('/listings/{id}/pause', init));
    case 'activate':
      return unwrap(api.POST('/listings/{id}/activate', init));
    case 'markSold':
      return unwrap(api.POST('/listings/{id}/mark-sold', init));
    case 'archive':
      return unwrap(api.DELETE('/listings/{id}', init));
  }
}

/**
 * Pausar, reativar, marcar como vendido e excluir (arquivar) os anúncios do
 * usuário. Fica na página, e não no cartão, porque o cartão sai da lista
 * quando o anúncio é excluído.
 */
export function useListingActions() {
  const queryClient = useQueryClient();
  const [state, setState] = useState<ListingState>(IDLE);
  // Vira true no primeiro clique numa ação e não volta: o aviso de quem chegou
  // do formulário some a partir dali.
  const [touched, setTouched] = useState(false);
  // O estado só muda no próximo render: sem esta trava, dois cliques seguidos
  // fariam dois envios.
  const sending = useRef(false);

  const { queryKey } = myListingsQuery();
  const refreshList = () => queryClient.invalidateQueries({ queryKey });

  function finish(outcome: ListingOutcome) {
    sending.current = false;
    setState({ ...IDLE, outcome });
  }

  const mutation = useMutation({
    // Offline, o modo padrão deixaria a ação pausada e a enviaria sozinha
    // quando a rede voltasse (risco 15 do audit).
    networkMode: 'always',
    gcTime: 0,
    retry: false,
    mutationFn: ({ id, action }: { id: string; action: ListingAction }) =>
      send(id, action),
    onSuccess: async (changed, { id, action }) => {
      // O resultado já entra na lista: se a busca nova falhar, o cartão não
      // fica como antes. O arquivado sai dela; o resto vem na resposta.
      queryClient.setQueryData(queryKey, (list) => {
        if (!list) return list;
        if (action === 'archive') {
          return {
            ...list,
            items: list.items.filter((item) => item.id !== id),
            total: Math.max(0, list.total - 1),
          };
        }
        return {
          ...list,
          items: list.items.map((item) =>
            item.id === id && changed ? changed : item,
          ),
        };
      });
      queryClient.removeQueries({ queryKey: ['listing', id], exact: true });
      queryClient.removeQueries({
        queryKey: ['listings', 'mine', id],
        exact: true,
      });
      // Os pedidos em aberto do anúncio foram cancelados no back.
      void queryClient.invalidateQueries({ queryKey: ['appointments'] });
      await queryClient.invalidateQueries({ queryKey: ['listings'] });
      finish({ type: 'success', message: listingSuccessMessage(action) });
    },
    onError: async (error, { id, action }) => {
      const failure = listingActionFailure(error, action);
      if (!failure.refresh) {
        finish({ type: 'error', id, message: failure.message });
        return;
      }
      await refreshList();
      // Se a busca nova falhou, a lista é a anterior: decidir por ela diria
      // "a lista foi atualizada" sem ser verdade.
      if (queryClient.getQueryState(queryKey)?.status === 'error') {
        finish({ type: 'error', id, message: LIST_REFRESH_FAILED_MESSAGE });
        return;
      }
      const listed = queryClient
        .getQueryData(queryKey)
        ?.items.find((item) => item.id === id);
      finish(
        listed === undefined
          ? { type: 'gone', message: LISTING_GONE_MESSAGE }
          : {
              type: 'error',
              id,
              message: refreshedListingMessage(listed, action),
            },
      );
    },
  });

  function run(id: string, action: ListingAction) {
    if (sending.current) return;
    sending.current = true;
    setTouched(true);
    setState({
      ...IDLE,
      confirming: action === 'activate' ? null : { id, action },
      sending: { id, action },
    });
    mutation.mutate({ id, action });
  }

  return {
    ...state,
    touched,
    /** "Reativar" envia direto; "Sim, …" envia o que estava confirmando. */
    run,
    /** "Pausar", "Marcar como vendido" ou "Excluir": abre a confirmação. */
    ask: (id: string, action: ListingConfirmation) => {
      if (sending.current) return;
      setTouched(true);
      setState({ ...IDLE, confirming: { id, action } });
    },
    /** "Não, manter" ou "Não, voltar". */
    keep: () => {
      if (sending.current) return;
      setTouched(true);
      setState((current) => ({ ...IDLE, kept: current.confirming }));
    },
  };
}
