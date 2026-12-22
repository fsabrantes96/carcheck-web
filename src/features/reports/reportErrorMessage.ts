/** Frase de um envio que não deu certo, sem outro motivo conhecido. */
export const REPORT_GENERIC_MESSAGE =
  'Não foi possível enviar o laudo. Confira os campos e tente de novo.';

/** A avaliação mudou e, depois de buscar de novo, ainda aceita o laudo. */
export const REPORT_CHANGED_MESSAGE =
  'Esta avaliação mudou. Confira e tente de novo.';

/** A avaliação mudou e a busca nova falhou. */
export const REPORT_UNCHECKED_MESSAGE =
  'Esta avaliação mudou, e não conseguimos conferir a situação dela. Tente de novo.';

export interface ReportFailure {
  message: string;
  /** Busca o agendamento de novo antes de mostrar a mensagem. */
  refresh: boolean;
}

/** O que mostrar quando o envio do laudo falha (provisório). */
export function reportSendFailure(error: unknown): ReportFailure {
  void error;
  return { message: REPORT_GENERIC_MESSAGE, refresh: false };
}
