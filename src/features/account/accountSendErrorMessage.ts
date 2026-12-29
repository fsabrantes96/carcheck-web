import { hasCode } from '../../api/errors';
import { accountErrorMessage } from '../auth/accountErrorMessage';

const REFUSED_MESSAGE =
  'Confirme o seu e-mail para continuar. Veja o aviso no topo da página.';

/**
 * Mensagem de um envio da tela Meus dados sem tratamento próprio: e-mail não
 * confirmado, rede, limite, servidor ou a genérica da ação.
 */
export function accountSendErrorMessage(
  error: unknown,
  generic: string,
): string {
  if (hasCode(error, 'EMAIL_NOT_VERIFIED')) return REFUSED_MESSAGE;
  return accountErrorMessage(error, generic);
}
