import { hasCode } from '../../api/errors';
import { accountSendErrorMessage } from './accountSendErrorMessage';

/** Falha ao pedir o código, no formulário ou no "Enviar outro código". */
export function requestCodeErrorMessage(error: unknown): string {
  if (hasCode(error, 'PHONE_CODE_TOO_SOON')) {
    return 'Você acabou de pedir um código. Espere um minuto e tente de novo.';
  }
  if (hasCode(error, 'PHONE_CODE_DAILY_LIMIT')) {
    return 'Você já pediu códigos demais. Tente de novo mais tarde.';
  }
  // Antes das comuns: é um 503, que cairia no erro de servidor.
  if (hasCode(error, 'SMS_SEND_FAILED')) {
    return 'Não foi possível enviar o SMS agora. Tente de novo em instantes.';
  }
  return accountSendErrorMessage(
    error,
    'Não foi possível enviar o código. Tente de novo.',
  );
}

/** Falha ao confirmar que não é do campo do código. */
export function confirmPhoneErrorMessage(error: unknown): string {
  if (hasCode(error, 'TRANSACTION_CONFLICT')) {
    return 'Não foi possível concluir agora. Tente de novo em instantes.';
  }
  return accountSendErrorMessage(
    error,
    'Não foi possível confirmar o celular. Tente de novo.',
  );
}
