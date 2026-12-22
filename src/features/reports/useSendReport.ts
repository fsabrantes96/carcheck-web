import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { api, unwrap } from '../../api/client';
import {
  appointmentDetailQuery,
  inspectorAppointmentsQuery,
} from '../appointments/appointmentsQuery';
import { reportAccess } from './reportAccess';
import {
  isAppointmentNotFound,
  REPORT_CHANGED_MESSAGE,
  REPORT_UNCHECKED_MESSAGE,
  reportSendFailure,
} from './reportErrorMessage';
import type { SubmitReportBody } from './reportForm';

/** Onde o envio está: editando, perguntando "Quer mesmo enviar?" ou enviando. */
export type ReportPhase = 'editing' | 'confirming' | 'sending';

/**
 * O envio do laudo: a confirmação, a mutation e o que mostrar quando falha.
 * Vive no formulário, que só monta com o laudo liberado.
 */
export function useSendReport(id: string) {
  const queryClient = useQueryClient();
  const [phase, setPhase] = useState<ReportPhase>('editing');
  // A confirmação acabou de ser desfeita: o botão "Enviar laudo" recebe o foco.
  const [kept, setKept] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  // O estado só muda no próximo render: sem esta trava, dois cliques seguidos
  // fariam dois POST.
  const sending = useRef(false);

  /** Termina a tentativa sem sucesso: libera a trava e os campos. */
  function stop(message: string | null) {
    sending.current = false;
    setPhase('editing');
    setKept(false);
    setErrorMessage(message);
  }

  const mutation = useMutation({
    // Offline, o modo padrão deixaria o envio pausado e o mandaria sozinho
    // quando a rede voltasse (risco 15 do audit).
    networkMode: 'always',
    gcTime: 0,
    retry: false,
    mutationFn: (body: SubmitReportBody) =>
      unwrap(
        api.POST('/appointments/{id}/report', {
          params: { path: { id } },
          body,
        }),
      ),
    // Aqui, e não no mutate: vale mesmo para quem saiu da tela. Só as listas
    // do avaliador; o agendamento desta tela fica como está.
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: inspectorAppointmentsQuery().queryKey,
      }),
    onError: async (error) => {
      const failure = reportSendFailure(error);
      if (!failure.refresh) {
        stop(failure.message);
        return;
      }
      // O agendamento mudou, ou o laudo já foi gravado e a resposta se perdeu:
      // busca de novo antes de falar qualquer coisa.
      const { queryKey } = appointmentDetailQuery(id);
      let notFound = false;
      let failed = false;
      try {
        await queryClient.refetchQueries(
          { queryKey, exact: true },
          { throwOnError: true },
        );
      } catch (refetchError) {
        failed = true;
        notFound = isAppointmentNotFound(refetchError);
      }
      const state = queryClient.getQueryState(queryKey);
      // Quem saiu da tela não tem mais a consulta: nada a dizer.
      if (state === undefined) return stop(null);
      // Um 404 vira a tela "Não encontramos"; a mensagem seria redundante.
      if (failed) return stop(notFound ? null : REPORT_UNCHECKED_MESSAGE);
      const { data, dataUpdatedAt } = state;
      if (data === undefined) return stop(null);
      // Se o dado novo não permite mais o envio, a tela decide (e troca o
      // formulário); só falta mensagem quando ele ainda permite.
      return stop(
        reportAccess(data, dataUpdatedAt).kind === 'form'
          ? REPORT_CHANGED_MESSAGE
          : null,
      );
    },
  });

  return {
    phase,
    kept,
    errorMessage,
    /** "Enviar laudo" com tudo válido: abre a confirmação. */
    ask: () => {
      if (sending.current) return;
      setKept(false);
      setErrorMessage(null);
      setPhase('confirming');
    },
    /** "Não, revisar". */
    keep: () => {
      if (sending.current) return;
      setKept(true);
      setPhase('editing');
    },
    /**
     * "Sim, enviar". `onSent` só roda com a tela montada: quem saiu dela
     * durante o envio não é levado para a aba.
     */
    send: (body: SubmitReportBody, onSent: () => void) => {
      if (sending.current) return;
      sending.current = true;
      setErrorMessage(null);
      setPhase('sending');
      mutation.mutate(body, { onSuccess: onSent });
    },
  };
}
