import { hasCode } from '../../api/errors';
import { appointmentsErrorMessage } from '../appointments/appointmentsErrorMessage';

export type AdminAction = 'verify' | 'unverify';

export const SUCCESS_MESSAGES: Record<AdminAction, string> = {
  verify: 'Avaliador verificado.',
  unverify: 'Verificação tirada.',
};

const GENERIC: Record<AdminAction, string> = {
  verify: 'Não foi possível verificar o avaliador. Tente de novo.',
  unverify: 'Não foi possível tirar a verificação. Tente de novo.',
};

const CONFLICT_MESSAGE =
  'Não foi possível concluir agora. Tente de novo em instantes.';

/** No topo, quando o perfil mudou e a lista foi buscada de novo. */
export const PROFILE_CHANGED_MESSAGE =
  'Este perfil mudou. A lista foi atualizada.';

/** No topo, quando a busca depois da mudança também falhou. */
export const PROFILE_CHANGED_NOT_REFRESHED_MESSAGE =
  'Este perfil mudou, e não foi possível atualizar a lista. Tente de novo.';

/** A mensagem do cartão, decidida pelo code, nunca pelo texto do back. */
export function adminActionMessage(
  error: unknown,
  action: AdminAction,
): string {
  if (hasCode(error, 'TRANSACTION_CONFLICT')) return CONFLICT_MESSAGE;
  return appointmentsErrorMessage(error, GENERIC[action]);
}
