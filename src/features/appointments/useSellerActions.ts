import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { api, unwrap } from '../../api/client';
import { sellerAppointmentsQuery } from './appointmentsQuery';
import {
  refreshedSellerMessage,
  sellerActionFailure,
  sellerSuccessMessage,
  type SellerAction,
} from './sellerActionMessage';

/** As ações que pedem confirmação no cartão. */
export type SellerConfirmation = Exclude<SellerAction, 'accept'>;

/** O que a última tentativa deu, até o próximo clique numa ação. */
export type SellerOutcome =
  | { type: 'success'; message: string }
  | { type: 'error'; id: string; message: string };

interface SellerState {
  /** Cartão com a confirmação aberta: uma por vez na página. */
  confirming: { id: string; action: SellerConfirmation } | null;
  /** Envio em andamento, até a lista nova chegar, quando é buscada. */
  sending: { id: string; action: SellerAction } | null;
  /** Cartão e botão que recebem o foco de volta depois do "Não". */
  kept: { id: string; action: SellerConfirmation } | null;
  outcome: SellerOutcome | null;
}

const IDLE: SellerState = {
  confirming: null,
  sending: null,
  kept: null,
  outcome: null,
};

function send(id: string, action: SellerAction) {
  const init = { params: { path: { id } } };
  switch (action) {
    case 'accept':
      return unwrap(api.POST('/appointments/{id}/seller-accept', init));
    case 'decline':
      return unwrap(api.POST('/appointments/{id}/seller-decline', init));
    case 'cancel':
      return unwrap(api.POST('/appointments/{id}/cancel', init));
  }
}

/**
 * Aprovar, recusar e cancelar pelo vendedor. Fica na lista, e não no cartão,
 * porque o cartão muda de seção (e é remontado) quando ela chega de novo.
 */
export function useSellerActions() {
  const queryClient = useQueryClient();
  const [state, setState] = useState<SellerState>(IDLE);
  // O estado só muda no próximo render: sem esta trava, dois cliques seguidos
  // fariam dois POST.
  const sending = useRef(false);

  const { queryKey } = sellerAppointmentsQuery();
  const refreshList = () => queryClient.invalidateQueries({ queryKey });

  function finish(outcome: SellerOutcome) {
    sending.current = false;
    setState({ ...IDLE, outcome });
  }

  const mutation = useMutation({
    // Offline, o modo padrão deixaria a ação pausada e a enviaria sozinha
    // quando a rede voltasse (risco 15 do audit).
    networkMode: 'always',
    gcTime: 0,
    retry: false,
    mutationFn: ({ id, action }: { id: string; action: SellerAction }) =>
      send(id, action),
    onSuccess: async (changed, { action }) => {
      // O pedido devolvido já entra na lista: se a busca nova falhar, o cartão
      // não fica como antes. O updatedAt mantém o "agora" da tela.
      queryClient.setQueryData(
        queryKey,
        (list) =>
          list && {
            ...list,
            items: list.items.map((item) =>
              item.id === changed.id ? changed : item,
            ),
          },
        { updatedAt: queryClient.getQueryState(queryKey)?.dataUpdatedAt },
      );
      await refreshList();
      finish({
        type: 'success',
        message: sellerSuccessMessage(action, changed.expiresAt),
      });
    },
    onError: async (error, { id, action }) => {
      const failure = sellerActionFailure(error, action);
      if (!failure.refresh) {
        finish({ type: 'error', id, message: failure.message });
        return;
      }
      // Se a busca nova falhar, fica a lista anterior, e a mensagem é a dela.
      await refreshList();
      const listed = queryClient
        .getQueryData(queryKey)
        ?.items.filter((item) => item.myRole === 'SELLER')
        .find((item) => item.id === id);
      finish({
        type: 'error',
        id,
        message: refreshedSellerMessage(listed, action),
      });
    },
  });

  function run(id: string, action: SellerAction) {
    if (sending.current) return;
    sending.current = true;
    setState({
      ...IDLE,
      confirming: action === 'accept' ? null : { id, action },
      sending: { id, action },
    });
    mutation.mutate({ id, action });
  }

  return {
    ...state,
    /** "Aprovar" envia direto; "Sim, …" envia o que estava confirmando. */
    run,
    /** "Recusar" ou "Cancelar avaliação": abre a confirmação. */
    ask: (id: string, action: SellerConfirmation) => {
      if (sending.current) return;
      setState({ ...IDLE, confirming: { id, action } });
    },
    /** "Não, voltar" ou "Não, manter". */
    keep: () => {
      if (sending.current) return;
      setState((current) => ({ ...IDLE, kept: current.confirming }));
    },
  };
}
