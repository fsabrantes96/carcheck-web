import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { api, unwrap } from '../../api/client';
import { inspectorAppointmentsQuery } from './appointmentsQuery';
import {
  inspectorActionFailure,
  inspectorSuccessMessage,
  refreshedInspectorMessage,
  type InspectorAction,
} from './inspectorActionMessage';

/** As ações que pedem confirmação no cartão. */
export type InspectorConfirmation = Exclude<InspectorAction, 'accept'>;

/** O que a última tentativa deu, até o próximo clique numa ação. */
export type InspectorOutcome =
  | { type: 'success'; message: string }
  | { type: 'error'; id: string; message: string };

interface InspectorState {
  /** Cartão com a confirmação aberta: uma por vez na página. */
  confirming: { id: string; action: InspectorConfirmation } | null;
  /** Envio em andamento, até a lista nova chegar, quando é buscada. */
  sending: { id: string; action: InspectorAction } | null;
  /** Cartão e botão que recebem o foco de volta depois do "Não". */
  kept: { id: string; action: InspectorConfirmation } | null;
  outcome: InspectorOutcome | null;
}

const IDLE: InspectorState = {
  confirming: null,
  sending: null,
  kept: null,
  outcome: null,
};

function send(id: string, action: InspectorAction) {
  const init = { params: { path: { id } } };
  switch (action) {
    case 'accept':
      return unwrap(api.POST('/appointments/{id}/accept', init));
    case 'decline':
      return unwrap(api.POST('/appointments/{id}/decline', init));
    case 'cancel':
      return unwrap(api.POST('/appointments/{id}/cancel', init));
  }
}

/**
 * Aceitar, recusar e cancelar pelo avaliador. Fica na lista, e não no cartão,
 * porque o cartão muda de seção (e é remontado) quando ela chega de novo.
 */
export function useInspectorActions() {
  const queryClient = useQueryClient();
  const [state, setState] = useState<InspectorState>(IDLE);
  // O estado só muda no próximo render: sem esta trava, dois cliques seguidos
  // fariam dois POST.
  const sending = useRef(false);
  // Alguma ação já foi tentada nesta tela: o aviso de quem chegou do envio do
  // laudo some.
  const [touched, setTouched] = useState(false);

  const { queryKey } = inspectorAppointmentsQuery();
  const refreshList = () => queryClient.invalidateQueries({ queryKey });

  function finish(outcome: InspectorOutcome) {
    sending.current = false;
    setState({ ...IDLE, outcome });
  }

  const mutation = useMutation({
    // Offline, o modo padrão deixaria a ação pausada e a enviaria sozinha
    // quando a rede voltasse (risco 15 do audit).
    networkMode: 'always',
    gcTime: 0,
    retry: false,
    mutationFn: ({ id, action }: { id: string; action: InspectorAction }) =>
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
      finish({ type: 'success', message: inspectorSuccessMessage(action) });
    },
    onError: async (error, { id, action }) => {
      const failure = inspectorActionFailure(error, action);
      if (!failure.refresh) {
        finish({ type: 'error', id, message: failure.message });
        return;
      }
      // Se a busca nova falhar, fica a lista anterior, e a mensagem é a dela.
      await refreshList();
      const listed = queryClient
        .getQueryData(queryKey)
        ?.items.filter((item) => item.myRole === 'INSPECTOR')
        .find((item) => item.id === id);
      finish({
        type: 'error',
        id,
        message: refreshedInspectorMessage(listed, action),
      });
    },
  });

  function run(id: string, action: InspectorAction) {
    if (sending.current) return;
    sending.current = true;
    setTouched(true);
    setState({
      ...IDLE,
      confirming: action === 'accept' ? null : { id, action },
      sending: { id, action },
    });
    mutation.mutate({ id, action });
  }

  return {
    ...state,
    touched,
    /** "Aceitar" envia direto; "Sim, …" envia o que estava confirmando. */
    run,
    /** "Recusar" ou "Cancelar avaliação": abre a confirmação. */
    ask: (id: string, action: InspectorConfirmation) => {
      if (sending.current) return;
      setTouched(true);
      setState({ ...IDLE, confirming: { id, action } });
    },
    /** "Não, voltar" ou "Não, manter". */
    keep: () => {
      if (sending.current) return;
      setTouched(true);
      setState((current) => ({ ...IDLE, kept: current.confirming }));
    },
  };
}
