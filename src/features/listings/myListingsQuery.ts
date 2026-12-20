import { queryOptions } from '@tanstack/react-query';
import { api, unwrap } from '../../api/client';

/** O máximo que o back aceita: a tela pede uma página só (risco 22). */
export const MY_LISTINGS_LIMIT = 50;

/**
 * Os anúncios do próprio usuário (GET /listings/mine). É dado privado: nada
 * fica guardado (staleTime 0, gcTime 0, refetchOnMount 'always').
 * networkMode 'always' faz falhar na hora sem conexão (risco 16 do audit),
 * refetchOnReconnect true repõe o padrão que o 'always' desliga, e retry false
 * deixa o erro aparecer.
 */
export function myListingsQuery() {
  return queryOptions({
    queryKey: ['listings', 'mine'] as const,
    queryFn: () =>
      unwrap(
        api.GET('/listings/mine', {
          params: { query: { page: 1, limit: MY_LISTINGS_LIMIT } },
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

/**
 * Um anúncio do próprio usuário, em qualquer status menos arquivado
 * (GET /listings/mine/{id}). As opções são as da lista, pelos mesmos motivos.
 */
export function myListingQuery(id: string) {
  return queryOptions({
    queryKey: ['listings', 'mine', id] as const,
    queryFn: () =>
      unwrap(api.GET('/listings/mine/{id}', { params: { path: { id } } })),
    staleTime: 0,
    gcTime: 0,
    refetchOnMount: 'always',
    networkMode: 'always',
    refetchOnReconnect: true,
    retry: false,
  });
}
