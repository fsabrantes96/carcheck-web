import {
  NETWORK_MESSAGE,
  SERVER_MESSAGE,
  TOO_MANY_ATTEMPTS_MESSAGE,
} from '../../api/commonMessages';
import { ApiError, hasCode } from '../../api/errors';

/** Frase de um envio que não deu certo, sem outro motivo conhecido. */
export const REPORT_GENERIC_MESSAGE =
  'Não foi possível enviar o laudo. Confira os campos e tente de novo.';

/** A avaliação mudou e, depois de buscar de novo, ainda aceita o laudo. */
export const REPORT_CHANGED_MESSAGE =
  'Esta avaliação mudou. Confira e tente de novo.';

/** A avaliação mudou e a busca nova falhou. */
export const REPORT_UNCHECKED_MESSAGE =
  'Esta avaliação mudou, e não conseguimos conferir a situação dela. Tente de novo.';

const TOO_EARLY_MESSAGE =
  'O laudo só pode ser enviado a partir do horário da avaliação.';
const CONFLICT_MESSAGE =
  'Não foi possível enviar agora. Tente de novo em instantes.';

export interface ReportFailure {
  message: string;
  /** Busca o agendamento de novo antes de mostrar a mensagem. */
  refresh: boolean;
}

/**
 * O que mostrar quando o envio do laudo falha, decidido pelo code (e, num code
 * desconhecido, pelo status). O que não é ApiError é falta de conexão.
 */
export function reportSendFailure(error: unknown): ReportFailure {
  if (!(error instanceof ApiError)) {
    return { message: NETWORK_MESSAGE, refresh: false };
  }
  // Lido antes: o hasCode é type guard e estreita o error no ramo falso.
  const { status } = error;
  // Um 404 de code desconhecido também busca de novo: o agendamento pode ter
  // deixado de existir para quem envia, como na leitura da tela.
  if (
    hasCode(error, 'INVALID_STATE') ||
    hasCode(error, 'STATE_CHANGED') ||
    hasCode(error, 'APPOINTMENT_NOT_FOUND') ||
    status === 404
  ) {
    return { message: REPORT_CHANGED_MESSAGE, refresh: true };
  }
  if (hasCode(error, 'REPORT_TOO_EARLY')) {
    return { message: TOO_EARLY_MESSAGE, refresh: false };
  }
  if (hasCode(error, 'TRANSACTION_CONFLICT')) {
    return { message: CONFLICT_MESSAGE, refresh: false };
  }
  if (hasCode(error, 'TOO_MANY_REQUESTS') || status === 429) {
    return { message: TOO_MANY_ATTEMPTS_MESSAGE, refresh: false };
  }
  if (hasCode(error, 'INTERNAL_ERROR') || status >= 500) {
    return { message: SERVER_MESSAGE, refresh: false };
  }
  return { message: REPORT_GENERIC_MESSAGE, refresh: false };
}

/** A pessoa participa da avaliação, mas ela não tem laudo. Decide pelo code. */
export function isReportNotFound(error: unknown): boolean {
  return error instanceof ApiError && hasCode(error, 'REPORT_NOT_FOUND');
}

/**
 * O agendamento não existe ou não é de quem pergunta (o back responde 404 nos
 * dois casos), ou o id não é uuid. Decide pelo code; um code desconhecido com
 * status 404 também vale.
 */
export function isAppointmentNotFound(error: unknown): boolean {
  if (!(error instanceof ApiError)) return false;
  const { status } = error;
  return (
    hasCode(error, 'APPOINTMENT_NOT_FOUND') ||
    hasCode(error, 'INVALID_ID') ||
    status === 404
  );
}
