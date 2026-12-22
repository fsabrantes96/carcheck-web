import { MY_APPOINTMENTS_PATH } from '../appointments/appointmentsPaths';

/**
 * A tela em que o avaliador envia o laudo de uma avaliação. O caminho
 * `/agendamentos/:id/laudo` fica reservado para a tela Ver laudo.
 */
export function sendReportPath(id: string): string {
  return `${MY_APPOINTMENTS_PATH}/${id}/enviar-laudo`;
}

/** A tela de leitura do laudo, para os três participantes. */
export function reportPath(id: string): string {
  void id;
  return MY_APPOINTMENTS_PATH;
}

/** State da navegação da tela do laudo para a aba, depois de enviar. */
export const REPORT_SENT_STATE = { reportSent: true } as const;

/** A aba foi aberta por um laudo enviado? */
export function isReportSentState(state: unknown): boolean {
  if (typeof state !== 'object' || state === null) return false;
  return (state as { reportSent?: unknown }).reportSent === true;
}
