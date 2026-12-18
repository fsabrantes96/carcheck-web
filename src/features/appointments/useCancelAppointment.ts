import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { api, unwrap } from '../../api/client';
import { appointmentsQuery } from './appointmentsQuery';
import { cancelFailure, refreshedCancelMessage } from './cancelErrorMessage';

/** O que a última tentativa deu, até o próximo "Cancelar pedido". */
export type CancelOutcome =
  { type: 'success' } | { type: 'error'; id: string; message: string };

interface CancelState {
  /** Cartão com a confirmação aberta. */
  confirmingId: string | null;
  /** Pedido sendo cancelado, até a lista nova chegar, quando é buscada. */
  sendingId: string | null;
  /** Cartão que recebe o foco de volta depois do "Não, manter pedido". */
  keptId: string | null;
  outcome: CancelOutcome | null;
}

const IDLE: CancelState = {
  confirmingId: null,
  sendingId: null,
  keptId: null,
  outcome: null,
};

/**
 * Cancelamento pelo comprador. Fica na página, e não no cartão, porque o
 * cartão muda de seção (e é remontado) quando a lista chega de novo.
 */
export function useCancelAppointment() {
  const queryClient = useQueryClient();
  const [state, setState] = useState<CancelState>(IDLE);
  // O estado só muda no próximo render: sem esta trava, dois cliques seguidos
  // fariam dois POST.
  const sending = useRef(false);

  const { queryKey } = appointmentsQuery();
  const refreshList = () => queryClient.invalidateQueries({ queryKey });

  function finish(outcome: CancelOutcome) {
    sending.current = false;
    setState({ ...IDLE, outcome });
  }

  const cancellation = useMutation({
    // Offline, o modo padrão deixaria o cancelamento pausado e o enviaria
    // sozinho quando a rede voltasse (risco 15 do audit).
    networkMode: 'always',
    gcTime: 0,
    retry: false,
    mutationFn: (id: string) =>
      unwrap(
        api.POST('/appointments/{id}/cancel', { params: { path: { id } } }),
      ),
    onSuccess: async (cancelled) => {
      // O pedido devolvido já entra na lista: se a busca nova falhar, o cartão
      // não fica como ativo. O updatedAt mantém o "agora" da tela, que é o
      // momento em que a lista chegou.
      queryClient.setQueryData(
        queryKey,
        (list) =>
          list && {
            ...list,
            items: list.items.map((item) =>
              item.id === cancelled.id ? cancelled : item,
            ),
          },
        { updatedAt: queryClient.getQueryState(queryKey)?.dataUpdatedAt },
      );
      await refreshList();
      finish({ type: 'success' });
    },
    onError: async (error, id) => {
      const failure = cancelFailure(error);
      if (!failure.refresh) {
        finish({ type: 'error', id, message: failure.message });
        return;
      }
      // Se a busca nova falhar, fica a lista anterior, e a mensagem é a dela.
      await refreshList();
      const listed = queryClient
        .getQueryData(queryKey)
        ?.items.filter((item) => item.myRole === 'BUYER')
        .find((item) => item.id === id);
      finish({ type: 'error', id, message: refreshedCancelMessage(listed) });
    },
  });

  return {
    ...state,
    /** "Cancelar pedido": abre a confirmação e limpa o aviso anterior. */
    ask: (id: string) => {
      if (sending.current) return;
      setState({ ...IDLE, confirmingId: id });
    },
    /** "Não, manter pedido". */
    keep: () => {
      if (sending.current) return;
      setState((current) => ({
        ...IDLE,
        keptId: current.confirmingId,
      }));
    },
    /** "Sim, cancelar". */
    confirm: (id: string) => {
      if (sending.current) return;
      sending.current = true;
      setState({ ...IDLE, confirmingId: id, sendingId: id });
      cancellation.mutate(id);
    },
  };
}
