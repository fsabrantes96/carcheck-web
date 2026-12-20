/** Caminho da tela "Minha agenda", do avaliador. */
export const AGENDA_PATH = '/agenda';

/** A agenda a partir do dia `inicio` (aaaa-mm-dd). */
export function agendaPath(inicio: string): string {
  return `${AGENDA_PATH}?inicio=${inicio}`;
}
