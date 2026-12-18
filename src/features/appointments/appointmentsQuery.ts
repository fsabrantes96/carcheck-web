import { queryOptions } from '@tanstack/react-query';
import { api, unwrap } from '../../api/client';

/** O máximo que o back aceita: a tela pede uma página só. */
export const APPOINTMENTS_LIMIT = 50;

/**
 * Pedidos em que o usuário é o comprador (GET /appointments?as=BUYER). A
 * resposta é no-store e tem dado privado, então nada fica guardado: staleTime
 * 0, gcTime 0 e refetchOnMount 'always'. networkMode 'always' faz falhar na
 * hora sem conexão (risco 16 do audit), refetchOnReconnect true repõe o
 * padrão que o 'always' desliga, e retry false deixa o erro aparecer.
 */
export function appointmentsQuery() {
  return queryOptions({
    queryKey: ['appointments', 'BUYER'] as const,
    queryFn: () =>
      unwrap(
        api.GET('/appointments', {
          params: {
            query: { as: 'BUYER', page: 1, limit: APPOINTMENTS_LIMIT },
          },
        }),
      ),
    staleTime: 0,
    gcTime: 0,
    refetchOnMount: 'always',
    networkMode: 'always',
    refetchOnReconnect: true,
    retry: false,
  });
}
